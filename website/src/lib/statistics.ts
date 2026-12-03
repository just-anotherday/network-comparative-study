/** All inputs are rounded published means. Keep full precision until display. */
export function compareMeans(
  mean: number,
  baseline: number,
  forward: number,
  reverse: number,
) {
  if (
    ![mean, baseline, forward, reverse].every(
      (value) => Number.isFinite(value) && value > 0,
    )
  ) {
    throw new Error("Throughput means must be finite and positive");
  }
  return {
    retained: (100 * mean) / baseline,
    reduction: (100 * (baseline - mean)) / baseline,
    asymmetry: (100 * (reverse - forward)) / forward,
  };
}
