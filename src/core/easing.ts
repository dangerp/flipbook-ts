export const easeIn = (x: number): number => Math.pow(x, 2);
export const easeOut = (x: number): number => 1 - easeIn(1 - x);
export const easeInOut = (x: number): number =>
  x < 0.5 ? easeIn(x * 2) / 2 : 0.5 + easeOut((x - 0.5) * 2) / 2;
