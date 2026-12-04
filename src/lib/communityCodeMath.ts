export interface CodeSelectionOdds {
  odds: number | string;
}

const roundTo = (value: number, precision: number) => {
  const scale = 10 ** precision;
  return Math.round((value + Number.EPSILON) * scale) / scale;
};

export function calculateCombinedOdds(selections: CodeSelectionOdds[]) {
  if (selections.length === 0) return 0;

  const combined = selections.reduce((product, selection) => {
    const odds = Number(selection.odds);
    if (!Number.isFinite(odds) || odds <= 0) return Number.NaN;
    return product * odds;
  }, 1);

  return Number.isFinite(combined) ? roundTo(combined, 4) : 0;
}

export function calculatePotentialReturn(stake: number | string, odds: number | string) {
  const normalizedStake = Number(stake);
  const normalizedOdds = Number(odds);
  if (!Number.isFinite(normalizedStake) || !Number.isFinite(normalizedOdds) || normalizedStake <= 0 || normalizedOdds <= 0) {
    return 0;
  }
  return roundTo(normalizedStake * normalizedOdds, 2);
}

export function splitCommunityPurchase(price: number | string) {
  const amountCents = Math.round(Number(price) * 100);
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    return { platformCommission: 0, publisherEarnings: 0 };
  }

  const platformCents = Math.round(amountCents * 0.2);
  return {
    platformCommission: platformCents / 100,
    publisherEarnings: (amountCents - platformCents) / 100,
  };
}

export function calculatePotentialProfit(stake: number | string, odds: number | string) {
  return Math.max(0, roundTo(calculatePotentialReturn(stake, odds) - Number(stake), 2));
}