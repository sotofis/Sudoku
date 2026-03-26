/**
 * Seeded PRNG using mulberry32 algorithm.
 * Given the same seed, produces the same sequence of random numbers.
 */
export function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Convert a string to a numeric seed via simple hash.
 */
export function stringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return hash;
}

/**
 * Create a seeded random function from a string.
 */
export function seededRandom(seedStr: string): () => number {
  return mulberry32(stringToSeed(seedStr));
}

/**
 * Shuffle an array in-place using Fisher-Yates with a given random function.
 */
export function shuffleArray<T>(arr: T[], random: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Get today's date string in YYYY-MM-DD format.
 */
export function getTodayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Create a daily puzzle seed from date and difficulty.
 */
export function dailySeed(date: string, difficulty: string): string {
  return `daily-${date}-${difficulty}`;
}
