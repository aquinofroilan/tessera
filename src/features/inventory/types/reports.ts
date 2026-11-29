export type InventoryValuationLine = Readonly<{
  productId: string;
  warehouseId: string;
  quantity: number;
  totalValue: number;
}>;

export type InventoryValuationReport = Readonly<{
  costingMethod: string;
  lines: readonly InventoryValuationLine[];
  totalValue: number;
}>;

export type StockOnHandReportLine = Readonly<{
  productId: string;
  warehouseId: string;
  quantity: number;
}>;

export type StockOnHandReport = Readonly<{
  asOfDate: string;
  lines: readonly StockOnHandReportLine[];
}>;

export type InventoryMovementReportLine = Readonly<{
  id: string;
  type: string;
  productId: string;
  warehouseId: string;
  transferToWarehouseId: string | null;
  quantity: number;
  unitCost: number | null;
  occurredAt: string;
  runningBalance: number;
}>;

export type InventoryMovementReport = Readonly<{
  productId: string | null;
  warehouseId: string | null;
  from: string | null;
  to: string | null;
  lines: readonly InventoryMovementReportLine[];
}>;

export type LowStockReportLine = Readonly<{
  productId: string;
  warehouseId: string;
  onHand: number;
  reorderPoint: number;
  safetyStock: number;
  shortfall: number;
}>;

export type LowStockReport = Readonly<{
  lines: readonly LowStockReportLine[];
}>;

export type ExpiryReportLine = Readonly<{
  productId: string;
  warehouseId: string;
  lotNumber: string;
  quantity: number;
  expiryDate: string;
}>;

export type ExpiryReport = Readonly<{
  lines: readonly ExpiryReportLine[];
}>;

export type StockOnHandReportParams = Readonly<{
  productId?: string;
  warehouseId?: string;
  asOfDate?: string;
}>;

export type MovementReportParams = Readonly<{
  productId?: string;
  warehouseId?: string;
  from?: string;
  to?: string;
}>;
