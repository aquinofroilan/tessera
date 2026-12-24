import type { ProductResponse } from '@/src/features/inventory/types/products';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

export function formatPrice(product: ProductResponse) {
  return formatCurrencyAmount(Number(product.listPrice), product.priceCurrency);
}
