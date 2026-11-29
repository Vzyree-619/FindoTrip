export function percentage(numerator: number, denominator: number) {
  return denominator > 0 ? ((100 * numerator) / denominator).toFixed(1) : null;
}
