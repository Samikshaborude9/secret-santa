import { matchParticipants, MatchImpossibleError } from './matching';

// Small deterministic RNG so failures are reproducible.
function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

describe('matchParticipants', () => {
  it.each([3, 4, 5, 8, 20, 100, 500])('is a valid derangement with no mutual swaps for n=%i', (n) => {
    for (let seed = 1; seed <= 25; seed++) {
      const ids = people(n);
      const m = matchParticipants(ids, [], mulberry(seed * 7919 + n));
      expect(m.size).toBe(n);
      expect(new Set(m.values()).size).toBe(n); // everyone receives exactly one
      for (const [g, r] of m) {
        expect(g).not.toBe(r); // nobody gifts themselves
        expect(m.get(r)).not.toBe(g); // no A<->B swap
      }
    }
  });

  it('forms a single cycle covering everyone', () => {
    const ids = people(12);
    const m = matchParticipants(ids, [], mulberry(42));
    let cur = ids[0], steps = 0;
    do { cur = m.get(cur)!; steps++; } while (cur !== ids[0] && steps <= ids.length);
    expect(steps).toBe(ids.length);
  });

  it('honours exclusions in both directions', () => {
    const ids = people(6);
    const ex: [string, string][] = [['p0', 'p1'], ['p2', 'p3']];
    for (let seed = 1; seed <= 100; seed++) {
      const m = matchParticipants(ids, ex, mulberry(seed));
      expect(m.get('p0')).not.toBe('p1');
      expect(m.get('p1')).not.toBe('p0');
      expect(m.get('p2')).not.toBe('p3');
      expect(m.get('p3')).not.toBe('p2');
    }
  });

  it('throws MatchImpossibleError when exclusions make a ring impossible', () => {
    const ids = people(3);
    // Every pair excluded: no ring can exist.
    expect(() => matchParticipants(ids, [['p0', 'p1'], ['p1', 'p2'], ['p0', 'p2']], mulberry(1))).toThrow(MatchImpossibleError);
  });

  it('rejects fewer than 3 participants and duplicate ids', () => {
    expect(() => matchParticipants(people(2))).toThrow();
    expect(() => matchParticipants(['a', 'a', 'b'])).toThrow();
  });

  it('is not biased to always produce the same recipient for a person', () => {
    const counts = new Map<string, number>();
    for (let seed = 1; seed <= 400; seed++) {
      const r = matchParticipants(people(5), [], mulberry(seed)).get('p0')!;
      counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual(['p1', 'p2', 'p3', 'p4']); // all four possible recipients appear
  });
});
