// End-to-end + privacy test against a RUNNING api (npm run start:dev). Run: node test/e2e.mjs
// Creates throwaway users/circle (e2e-*@example.test) and removes them at the end.
import { PrismaClient } from '@prisma/client';
import { rmSync } from 'fs';
import { join } from 'path';

const API = process.env.API ?? 'http://localhost:4000/api/v1';
const prisma = new PrismaClient();
let passed = 0, failed = 0;
const ok = (cond, msg) => { cond ? passed++ : failed++; console.log(`${cond ? '  ✓' : '  ✗ FAIL'} ${msg}`); };

class Client {
  jar = {};
  constructor(name) { this.name = name; }
  async raw(method, path, body, headers = {}) {
    const cookie = Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; ');
    const res = await fetch(API + path, { method, headers: { ...(cookie && { cookie }), ...headers }, body });
    for (const c of res.headers.getSetCookie?.() ?? []) { const [kv] = c.split(';'); const i = kv.indexOf('='); this.jar[kv.slice(0, i)] = kv.slice(i + 1); }
    return res;
  }
  async req(method, path, json) {
    const res = await this.raw(method, path, json === undefined ? undefined : JSON.stringify(json), json === undefined ? {} : { 'content-type': 'application/json' });
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, text };
  }
}

const stamp = Date.now();
const names = ['Priya', 'Karan', 'Neha', 'Sam'];
const users = names.map((n) => new Client(n));
const outsider = new Client('Outsider');
const emails = [];
let circleId;

try {
  console.log('\n● Auth');
  for (const [i, c] of [...users, outsider].entries()) {
    const email = `e2e-${stamp}-${i}@example.test`;
    emails.push(email);
    const r = await c.req('POST', '/auth/dev-login', { email, name: c.name });
    c.id = r.data.id;
    ok(r.status === 200 && !!c.jar.sc_at && !!c.jar.sc_rt, `${c.name} signs in (session cookies set)`);
  }
  ok((await users[0].req('GET', '/me')).data.name === 'Priya', 'GET /me returns the signed-in user');
  ok((await new Client('anon').req('GET', '/me')).status === 401, 'unauthenticated request → 401');
  ok((await users[0].req('POST', '/auth/refresh')).status === 200, 'refresh token rotates');
  ok((await users[0].req('GET', '/me')).status === 200, 'still signed in after rotation');

  console.log('\n● Circles, invitations, teams');
  const circle = await users[0].req('POST', '/circles', { name: 'ABC Technologies', type: 'COMPANY' });
  circleId = circle.data.id;
  ok(circle.status === 201 && circle.data.myRole === 'OWNER', 'creator becomes OWNER');
  const inv = await users[0].req('POST', `/circles/${circleId}/invitations`, { link: true });
  const token = inv.data.invitations[0].url.split('/join/')[1];
  ok(inv.status === 201 && token.length > 20, 'invite link created');
  ok((await outsider.req('GET', `/circles/${circleId}`)).status === 404, 'non-member cannot see the circle (404, not 403)');
  ok((await users[1].req('GET', `/invitations/${token}`)).status === 200, 'invite preview works');
  for (const c of users.slice(1)) ok((await c.req('POST', `/invitations/${token}/accept`)).status === 200, `${c.name} joins via the link`);
  ok((await users[1].req('POST', `/circles/${circleId}/invitations`, { link: true })).status === 403, 'plain member cannot create invites');
  ok((await users[0].req('GET', `/circles/${circleId}/members`)).data.length === 4, 'circle has 4 members');
  const grp = await users[0].req('POST', `/circles/${circleId}/groups`, { name: 'Dev Team' });
  ok(grp.status === 201, 'admin creates an elf team');
  ok((await users[0].req('POST', `/circles/${circleId}/groups`, { name: 'Dev Team' })).status === 409, 'duplicate team name → 409');
  ok((await users[1].req('POST', `/groups/${grp.data.id}/members`, {})).status === 200, 'member joins elf team');

  console.log('\n● Gift exchange lifecycle');
  const deadline = new Date(Date.now() + 864e5).toISOString();
  const ev = await users[0].req('POST', `/circles/${circleId}/events`, { title: 'Office Secret Santa', joinDeadline: deadline, budgetMin: 300, budgetMax: 500, allowEarlyReveal: true });
  const eid = ev.data.id;
  ok(ev.status === 201 && ev.data.status === 'DRAFT', 'event created as DRAFT');
  const rv = new Date(ev.data.revealAt);
  ok(rv > new Date() && (rv.getUTCDate() === 24 || rv.getUTCDate() === 25) && rv.getUTCMonth() === 11, `default reveal is 25 Dec (IST midnight): ${ev.data.revealAt}`);
  ok((await users[1].req('POST', `/circles/${circleId}/events`, { title: 'x', joinDeadline: deadline })).status === 403, 'plain member cannot create events');
  ok((await users[1].req('GET', `/events/${eid}`)).status === 404, 'draft is hidden from non-admins');
  ok((await users[0].req('POST', `/events/${eid}/match`)).status === 409, 'cannot match before opening');
  ok((await users[0].req('POST', `/events/${eid}/open`)).status === 200, 'organiser opens the exchange');
  ok((await outsider.req('POST', `/events/${eid}/join`)).status === 404, 'outsider cannot join');
  for (const c of users.slice(0, 2)) await c.req('POST', `/events/${eid}/join`);
  ok((await users[0].req('POST', `/events/${eid}/match`)).status === 400, 'cannot match with only 2 helpers (needs 3)');
  for (const c of users.slice(2)) ok((await c.req('POST', `/events/${eid}/join`)).status === 200, `${c.name} joins the exchange`);
  const parts = await users[0].req('GET', `/events/${eid}/participants`);
  ok(parts.data.length === 4, '4 participants listed');

  // Wishlists before matching so we can verify the giver sees them
  for (const c of users) await c.req('POST', '/me/wishlist', { text: `${c.name}'s wish: hot chocolate`, kind: 'GIFT_IDEA' });
  ok((await users[1].req('POST', '/me/wishlist', { text: 'bad link', url: 'javascript:alert(1)' })).status === 400, 'wishlist rejects javascript: URLs');

  console.log('\n● Matching (organiser must never learn who got whom)');
  const m = await users[0].req('POST', `/events/${eid}/match`);
  ok(m.status === 200 && m.data.matchedCount === 4, 'draw complete');
  ok(Object.keys(m.data).join() === 'matchedCount', 'match response contains ONLY the count (no pairs)');
  ok((await users[0].req('POST', `/events/${eid}/match`)).status === 409, 'second draw is refused');
  const dbPairs = await prisma.assignment.findMany({ where: { eventId: eid } });
  ok(dbPairs.length === 4 && new Set(dbPairs.map((a) => a.recipientId)).size === 4 && dbPairs.every((a) => a.giverId !== a.recipientId), 'database: 4 pairs, everyone receives once, nobody self-matched');

  console.log('\n● PRIVACY — before the reveal, nobody can see any pair or giver');
  const FORBIDDEN_KEYS = /"(giverId|recipientId|giver|recipient|assignment)"/;
  const reads = ['', '/participants', '/my-assignment/status', '/exclusions'];
  for (const c of [...users, outsider]) {
    for (const p of reads) {
      const r = await c.req('GET', `/events/${eid}${p}`);
      ok(!FORBIDDEN_KEYS.test(r.text), `${c.name} GET /events/:id${p} (${r.status}) leaks no pair/giver keys`);
    }
  }
  const circleEvents = await users[0].req('GET', `/circles/${circleId}/events`);
  const myEvents = await users[0].req('GET', '/me/events');
  ok(!FORBIDDEN_KEYS.test(circleEvents.text + myEvents.text), 'event lists leak no pair/giver keys');
  ok((await users[0].req('GET', `/events/${eid}/my-assignment`)).status === 403, 'organiser cannot read an assignment without unwrapping');
  for (const c of users) {
    const r = await c.req('GET', `/events/${eid}/reveal`);
    ok(r.status === 403 && r.data.error.code === 'REVEAL_LOCKED' && !('giver' in r.data) && !FORBIDDEN_KEYS.test(r.text), `${c.name}: reveal is LOCKED with no giver data (unlocks ${r.data.revealAt?.slice(0, 10)})`);
  }
  ok((await outsider.req('GET', `/events/${eid}/reveal`)).status === 404, 'outsider cannot even probe the reveal');
  ok((await users[0].req('GET', `/events/${eid}/my-recipient/wishlist`)).status === 403, 'wishlist of recipient hidden until unwrap');

  console.log('\n● Unwrap (magic moment 1)');
  const recipientOf = {}; // name -> recipient name
  for (const c of users) {
    const st = await c.req('GET', `/events/${eid}/my-assignment/status`);
    ok(st.data.matched && !st.data.opened, `${c.name}: matched, not yet opened`);
    const u = await c.req('POST', `/events/${eid}/my-assignment/unwrap`);
    ok(u.status === 200 && !!u.data.recipient.name, `${c.name} unwraps → gifts ${u.data.recipient?.name}`);
    ok(u.data.recipient.name !== c.name, `${c.name} did not draw themselves`);
    ok(!('giver' in u.data), `${c.name}'s unwrap response contains no giver`);
    ok(u.data.wishlist.length >= 1, `${c.name} sees the recipient's wishlist`);
    recipientOf[c.name] = u.data.recipient.name;
  }
  ok(new Set(Object.values(recipientOf)).size === 4, 'every person is gifted by exactly one Santa');
  ok(Object.entries(recipientOf).every(([g, r]) => recipientOf[r] !== g), 'no mutual A↔B swaps');
  ok((await users[0].req('POST', `/events/${eid}/rematch`)).status === 409, 'rematch refused once someone has unwrapped');
  ok((await users[0].req('GET', `/events/${eid}/participants`)).data.every((p) => p.opened === true), 'organiser sees opened flags (but still no pairs)');

  console.log('\n● Guess + anonymous note');
  const byName = Object.fromEntries(parts.data.map((p) => [p.name, p.participantId]));
  const santaOf = Object.fromEntries(Object.entries(recipientOf).map(([g, r]) => [r, g])); // recipient -> giver
  // Priya guesses correctly, Karan guesses wrongly
  const wrongFor = (n) => names.find((x) => x !== n && x !== santaOf[n]);
  ok((await users[0].req('PUT', `/events/${eid}/my-guess`, { guessedParticipantId: byName[santaOf.Priya] })).status === 200, 'Priya locks in a (correct) guess');
  ok((await users[1].req('PUT', `/events/${eid}/my-guess`, { guessedParticipantId: byName[wrongFor('Karan')] })).status === 200, 'Karan locks in a (wrong) guess');
  ok((await users[1].req('PUT', `/events/${eid}/my-guess`, { guessedParticipantId: byName.Karan })).status === 400, 'cannot guess yourself');
  for (const c of users) ok((await c.req('PUT', `/events/${eid}/my-gift-note`, { body: `From ${c.name}'s heart 🎅` })).status === 200, `${c.name} leaves an anonymous note`);
  ok((await users[0].req('GET', `/events/${eid}/my-guess`)).data.guessedParticipantId === byName[santaOf.Priya], 'a guess is readable by its author');

  console.log('\n● THE REVEAL (25 Dec)');
  ok((await users[1].req('POST', `/events/${eid}/admin/reveal-now`)).status === 403, 'non-admin cannot trigger early reveal');
  ok((await users[0].req('POST', `/events/${eid}/admin/reveal-now`)).status === 200, 'organiser moves the reveal to "now" (early-reveal was enabled for this test event)');
  for (const c of users) {
    const r = await c.req('GET', `/events/${eid}/reveal`);
    ok(r.status === 200 && r.data.giver.name === santaOf[c.name], `${c.name}'s Santa is ${r.data.giver?.name} (consistent with the draw)`);
    ok(r.data.note === `From ${santaOf[c.name]}'s heart 🎅`, `${c.name} receives the right anonymous note`);
    if (c.name === 'Priya') ok(r.data.guess?.correct === true, 'Priya: "You guessed right!"');
    if (c.name === 'Karan') ok(r.data.guess?.correct === false, 'Karan: wrong guess is reported kindly (correct=false)');
    if (c.name === 'Neha') ok(r.data.guess === null, 'Neha: no guess → null');
  }
  ok((await users[0].req('POST', `/events/${eid}/reveal/thank`, { message: 'Loved it!' })).status === 200, 'thank-you sent to the giver');
  ok((await users[0].req('PUT', `/events/${eid}/my-guess`, { guessedParticipantId: byName.Sam })).status === 409, 'guessing closes after the reveal');
  ok((await outsider.req('GET', `/events/${eid}/reveal`)).status === 404, 'outsider still cannot see the reveal');
  const ev2 = await users[0].req('GET', `/events/${eid}`);
  ok(ev2.data.status === 'REVEALED', 'event status becomes REVEALED');

  console.log('\n● Memories (local uploads/ folder)');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
  const form = (buf, type, name, extra = {}) => { const f = new FormData(); f.append('file', new Blob([buf], { type }), name); for (const [k, v] of Object.entries(extra)) f.append(k, v); return f; };
  const up = await users[1].raw('POST', `/circles/${circleId}/memories`, form(png, 'image/png', 'xmas.png', { kind: 'GIFT_RECEIVED', caption: 'My gift!', eventId: eid }));
  const mem = await up.json();
  ok(up.status === 201 && mem.url.includes('/memories/'), `photo uploaded → ${mem.url}`);
  const fake = await users[1].raw('POST', `/circles/${circleId}/memories`, form(Buffer.from('<script>alert(1)</script>'), 'image/png', 'evil.png'));
  ok(fake.status === 400, 'a text file pretending to be a PNG is rejected (magic-byte check)');
  const bad = await users[1].raw('POST', `/circles/${circleId}/memories`, form(Buffer.from('hi'), 'text/plain', 'a.txt'));
  ok(bad.status === 400, 'non-image content type rejected');
  const out = await outsider.raw('POST', `/circles/${circleId}/memories`, form(png, 'image/png', 'x.png'));
  ok(out.status === 404, 'non-member cannot upload');
  const file = await users[2].raw('GET', mem.url.replace('/api/v1', ''));
  ok(file.status === 200 && file.headers.get('content-type') === 'image/png', 'a circle member can view the photo');
  ok((await outsider.raw('GET', mem.url.replace('/api/v1', ''))).status === 404, 'a non-member cannot view the photo');
  const list = await users[0].req('GET', `/circles/${circleId}/memories?year=${new Date().getFullYear()}`);
  ok(list.data.items.length === 1 && list.data.items[0].canDelete === true && list.data.years.length >= 1, 'gallery lists the photo; admin sees it as deletable');
  ok((await users[2].req('DELETE', `/memories/${mem.id}`)).status === 403, "another member cannot delete someone's photo");
  ok((await users[0].req('DELETE', `/memories/${mem.id}`)).status === 200, 'an admin can delete it');
  const col = await users[1].raw('POST', `/circles/${circleId}/collages`, form(png, 'image/png', 'collage.png', { title: 'Xmas 2026', layout: 'grid-2x2', stateJson: '{"cells":[]}' }));
  ok(col.status === 201, 'collage PNG saved');

  console.log('\n● Misc');
  ok((await users[0].req('PUT', `/events/${eid}/exclusions`, { pairs: [] })).status === 409, 'exclusions locked after the draw');
  ok((await users[1].req('DELETE', `/circles/${circleId}`)).status === 403, 'only the owner can delete the circle');
  await users[0].req('POST', '/auth/logout');
  ok((await users[0].req('POST', '/auth/refresh')).status === 401, 'after logout the refresh token is dead');
} catch (e) {
  failed++;
  console.log('  ✗ FAIL (exception)', e);
} finally {
  // ---- cleanup everything this run created ----
  try {
    if (circleId) {
      await prisma.circle.delete({ where: { id: circleId } }).catch(() => undefined);
      for (const sub of ['circles', 'collages']) rmSync(join(process.cwd(), 'uploads', sub, circleId), { recursive: true, force: true });
    }
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  } catch (e) { console.log('cleanup problem:', e.message); }
  await prisma.$disconnect();
}
console.log(`\n${failed ? '✗' : '✓'} ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
