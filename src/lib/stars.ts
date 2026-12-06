export function starsFor(wrong: number, timeouts: number): number {
  const misses = wrong + timeouts;
  if (misses <= 1) return 3;
  if (misses <= 3) return 2;
  return 1;
}
