
export function unitPrice(price: number, size: number): number | null {
  if (!Number.isFinite(price) || !Number.isFinite(size) || size <= 0) {
    return null;
  }

  return Math.round((price / size) * 100) / 100;
}
