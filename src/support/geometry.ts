export interface Point {
  x: number;
  y: number;
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// How similar two image patches are (normalised cross-correlation).
// 1 = same pattern, around 0 = unrelated. Brightness and contrast don't matter.
export function similarity(a: number[], b: number[]): number {
  const avg = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
  const avgA = avg(a);
  const avgB = avg(b);

  let top = 0;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < a.length; i++) {
    top += (a[i] - avgA) * (b[i] - avgB);
    sumA += (a[i] - avgA) ** 2;
    sumB += (b[i] - avgB) ** 2;
  }
  return top / Math.sqrt(sumA * sumB);
}
