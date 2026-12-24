export class MatchImpossibleError extends Error {
  constructor() {
    super('No valid matching exists with the current exclusions.');
  }
}

export type Rng = () => number;

/** Fisher–Yates shuffle (in place). */
function shuffle<T>(arr: T[], rng: Rng): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * Secret Santa matching. Shuffles participants into a random ring and makes each person
 * gift to the next one. That guarantees:
 *   - everyone gives exactly one gift and receives exactly one
 *   - nobody is matched with themselves
 *   - for 3+ people, nobody is matched in a mutual A↔B swap
 * Exclusions ("don't match these two", either direction) are honoured by retrying;
 * throws MatchImpossibleError if none is found.
 *
 * Returns a map giverId → recipientId.
 */
export function matchParticipants(
  ids: string[],
  exclusions: [string, string][] = [],
  rng: Rng = Math.random,
  maxAttempts = 500,
): Map<string, string> {
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate participant ids');
  if (ids.length < 3) throw new Error('Secret Santa needs at least 3 participants');
  const banned = new Set(exclusions.map(([a, b]) => key(a, b)));

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const ring = shuffle([...ids], rng);
    let ok = true;
    for (let i = 0; i < ring.length; i++) {
      if (banned.has(key(ring[i], ring[(i + 1) % ring.length]))) {
        ok = false;
        break;
      }
    }
    if (ok) return new Map(ring.map((g, i) => [g, ring[(i + 1) % ring.length]]));
  }
  throw new MatchImpossibleError();
}
