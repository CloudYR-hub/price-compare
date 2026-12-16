// Lithuanian formatting: 1,09 € (comma as the decimal separator).
const euro = new Intl.NumberFormat('lt-LT', {
  style: 'currency',
  currency: 'EUR',
});

export function formatEuro(value: number): string {
  return euro.format(value);
}

export function formatUnitPrice(value: number | null, unit: string): string {
  if (value === null) {
    return '—';
  }

  return `${euro.format(value)}/${unit}`;
}

export function formatSize(size: string, unit: string): string {
  const asNumber = Number(size);
  return `${asNumber.toLocaleString('lt-LT')} ${unit}`;
}
