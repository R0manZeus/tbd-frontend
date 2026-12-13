export function formatNumber(
  value: number | null | undefined,
  maxDecimals = 2
): string {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return '—';
  }

  const num = Number(value);
  const factor = 10 ** maxDecimals;

  // Truncate, don't round:
  // 2.579 -> 2.57
  // 2.570 -> 2.57
  // 5.000 -> 5
  const truncated =
    Math.trunc((num + Number.EPSILON) * factor) / factor;

  return truncated.toLocaleString('en-GB', {
    maximumFractionDigits: maxDecimals,
    minimumFractionDigits: 0,
  });
}