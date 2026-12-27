export const purchaseOrderStatuses = [
  'DRAFT',
  'APPROVED',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'CLOSED',
  'CANCELLED',
] as const;

export type PurchaseOrderStatus = (typeof purchaseOrderStatuses)[number];

export type PurchaseOrderLineResponse = Readonly<{
  id: string;
  lineNumber: number;
  productId: string;
  productSku: string;
  productName: string;
  isLotTracked: boolean;
  isSerialized: boolean;
  hasExpiry: boolean;
  accountId: string | null;
  costCenterId: string | null;
  quantity: number;
  unitCost: number;
  lineTotal: number;
  receivedQuantity: number;
  billedQuantity: number;
  description: string | null;
}>;

export type PurchaseOrderResponse = Readonly<{
  id: string;
  poNumber: string;
  vendorId: string;
  vendorName: string;
  currencyCode: string;
  warehouseId: string;
  orderDate: string;
  expectedDate: string | null;
  referenceNumber: string | null;
  organizationId: string;
  status: PurchaseOrderStatus;
  billingStatus?: 'UNBILLED' | 'PARTIALLY_BILLED' | 'FULLY_BILLED';
  lines: PurchaseOrderLineResponse[];
  totalAmount: number;
  createdBy: string;
  approvedAt: string | null;
  receivedAt: string | null;
  cancelledAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}>;

export type CreatePurchaseOrderLineRequest = Readonly<{
  productId: string;
  accountId?: string;
  quantity: number;
  unitCost: number;
  description?: string;
}>;

export type CreatePurchaseOrderRequest = Readonly<{
  vendorId: string;
  warehouseId: string;
  orderDate: string;
  expectedDate?: string;
  referenceNumber?: string;
  lines: CreatePurchaseOrderLineRequest[];
}>;

export type UpdatePurchaseOrderLineRequest = Readonly<{
  id?: string;
  productId: string;
  accountId?: string;
  costCenterId?: string;
  quantity: number;
  unitCost: number;
  description?: string;
}>;

export type UpdatePurchaseOrderRequest = Readonly<{
  vendorId: string;
  warehouseId: string;
  orderDate: string;
  expectedDate?: string;
  referenceNumber?: string;
  currencyCode?: string;
  lines: UpdatePurchaseOrderLineRequest[];
}>;

export type PurchaseRequestLineResponse = Readonly<{
  id: string;
  lineNumber: number;
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  estimatedUnitCost: number | null;
  description: string | null;
}>;

export type PurchaseRequestResponse = Readonly<{
  id: string;
  prNumber: string;
  organizationId: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'CONVERTED' | 'CANCELLED';
  suggestedVendorId: string | null;
  warehouseId: string | null;
  justification: string | null;
  lines: PurchaseRequestLineResponse[];
  requestedBy: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  convertedPurchaseOrderId: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}>;

export type ConvertPurchaseRequestRequest = Readonly<{
  vendorId?: string;
  warehouseId?: string;
  orderDate?: string;
  expectedDate?: string;
  lineCosts?: ReadonlyArray<{
    lineId: string;
    unitCost: number;
  }>;
}>;

export type ReceivePurchaseOrderRequest = Readonly<{
  lines: {
    lineId: string;
    quantity: number;
    lotNumber?: string;
    serialNumbers?: string[];
    expiryDate?: string;
  }[];
}>;

export type BillMatchStatus = 'MATCHED' | 'PRICE_VARIANCE' | 'OVER_BILLED';

export type BillMatchLineRequest = Readonly<{
  lineId: string;
  quantity: number;
  unitCost: number;
}>;

export type BillMatchResponse = Readonly<{
  purchaseOrderId: string;
  poNumber: string;
  matched: boolean;
  lines: ReadonlyArray<{
    lineId: string;
    productSku: string;
    orderedQuantity: number;
    receivedQuantity: number;
    billedQuantity: number;
    billableQuantity: number;
    poUnitCost: number;
    vendorUnitCost: number;
    vendorQuantity: number;
    status: BillMatchStatus;
  }>;
}>;

export type GeneratePurchaseOrderBillRequest = Readonly<{
  lines: ReadonlyArray<{
    lineId: string;
    quantity: number;
    unitCost?: number;
  }>;
}>;

export type GeneratePurchaseOrderBillResponse = Readonly<{
  billId: string;
  billNumber: string;
}>;
