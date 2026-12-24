const formatNumber = (amount: number) =>
  amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatCurrencyAmount(amount: number, currencyCode?: string | null) {
  const currency = currencyCode?.trim();

  if (!currency) return formatNumber(amount);

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      currencyDisplay: 'symbol',
    }).format(amount);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return `${currency} ${formatNumber(amount)}`;
  }
}
