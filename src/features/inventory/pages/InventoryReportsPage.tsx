import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import {
  useExpiryReport,
  useInventoryValuation,
  useLowStockReport,
  useMovementReport,
  useStockOnHandReport,
} from '@/src/features/inventory/api/reports';
import { useProducts } from '@/src/features/inventory/api/products';
import { useWarehouses } from '@/src/features/inventory/api/warehouses';
import { toastApiError } from '@/src/lib/api-error';

type ReportType = 'valuation' | 'stock' | 'movements' | 'low-stock' | 'expiry';

const reportLabels: readonly { value: ReportType; label: string }[] = [
  { value: 'valuation', label: 'Inventory valuation' },
  { value: 'stock', label: 'Stock on hand' },
  { value: 'movements', label: 'Movement history' },
  { value: 'low-stock', label: 'Low stock' },
  { value: 'expiry', label: 'Expiring lots' },
];

const inputClass = 'h-10 rounded-[10px] border-(--rule) bg-(--card) text-sm';

const formatValue = (value: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(value);

export function InventoryReportsPage() {
  const [report, setReport] = useState<ReportType>('valuation');
  const [productId, setProductId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [asOfDate, setAsOfDate] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [daysUntilExpiry, setDaysUntilExpiry] = useState(30);

  const productsQuery = useProducts();
  const warehousesQuery = useWarehouses();
  const valuationQuery = useInventoryValuation();
  const stockQuery = useStockOnHandReport({
    productId: productId || undefined,
    warehouseId: warehouseId || undefined,
    asOfDate: asOfDate || undefined,
  });
  const movementQuery = useMovementReport({
    productId: productId || undefined,
    warehouseId: warehouseId || undefined,
    from: from || undefined,
    to: to || undefined,
  });
  const lowStockQuery = useLowStockReport();
  const expiryQuery = useExpiryReport(daysUntilExpiry);

  const productsById = useMemo(
    () => new Map((productsQuery.data ?? []).map((product) => [product.id, product])),
    [productsQuery.data],
  );
  const warehousesById = useMemo(
    () => new Map((warehousesQuery.data ?? []).map((warehouse) => [warehouse.id, warehouse])),
    [warehousesQuery.data],
  );

  const activeQuery =
    report === 'valuation'
      ? valuationQuery
      : report === 'stock'
        ? stockQuery
        : report === 'movements'
          ? movementQuery
          : report === 'low-stock'
            ? lowStockQuery
            : expiryQuery;
  useEffect(() => {
    if (activeQuery.isError) {
      toastApiError(
        activeQuery.error,
        'Inventory report data could not be loaded. Check your connection and try again.',
        {
          403: 'You do not have permission to view inventory reports. Ask an administrator for inventory:read access.',
        },
      );
    }
  }, [activeQuery.error, activeQuery.isError]);

  const retryActiveReport = () => {
    if (report === 'valuation') void valuationQuery.refetch();
    if (report === 'stock') void stockQuery.refetch();
    if (report === 'movements') void movementQuery.refetch();
    if (report === 'low-stock') void lowStockQuery.refetch();
    if (report === 'expiry') void expiryQuery.refetch();
  };

  return (
    <DashboardShell>
      <div className="w-full">
        <header className="mb-7 border-b border-(--rule) pb-6">
          <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-(--muted) uppercase">
            Inventory / Reports
          </p>
          <h1 className="font-display text-[clamp(36px,4vw,48px)] leading-none font-light tracking-[-0.03em]">
            Inventory reports
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] text-(--ink-soft)">
            Review valuation, balances, movement history, low stock, and lot expiry.
          </p>
        </header>

        <Card className="mb-5">
          <CardHeader>
            <CardTitle>Report controls</CardTitle>
            <CardDescription>Choose a report and optional filters.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-(--ink-soft)">Report</label>
              <Select value={report} onValueChange={(value) => setReport(value as ReportType)}>
                <SelectTrigger className={inputClass}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {reportLabels.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {report === 'stock' || report === 'movements' ? (
              <>
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-(--ink-soft)">Product</label>
                  <Select
                    value={productId || 'ALL'}
                    onValueChange={(value) => setProductId(value === 'ALL' ? '' : value)}
                  >
                    <SelectTrigger className={inputClass}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All products</SelectItem>
                      {(productsQuery.data ?? []).map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-(--ink-soft)">Warehouse</label>
                  <Select
                    value={warehouseId || 'ALL'}
                    onValueChange={(value) => setWarehouseId(value === 'ALL' ? '' : value)}
                  >
                    <SelectTrigger className={inputClass}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All warehouses</SelectItem>
                      {(warehousesQuery.data ?? []).map((warehouse) => (
                        <SelectItem key={warehouse.id} value={warehouse.id}>
                          {warehouse.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : null}

            {report === 'stock' ? (
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-(--ink-soft)">As of date-time</label>
                <Input
                  type="datetime-local"
                  value={asOfDate}
                  onChange={(event) => setAsOfDate(event.target.value)}
                  className={inputClass}
                />
              </div>
            ) : null}

            {report === 'movements' ? (
              <>
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-(--ink-soft)">From</label>
                  <Input
                    type="datetime-local"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-(--ink-soft)">To</label>
                  <Input
                    type="datetime-local"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                    className={inputClass}
                  />
                </div>
              </>
            ) : null}

            {report === 'expiry' ? (
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-(--ink-soft)">Days until expiry</label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={daysUntilExpiry}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    if (Number.isFinite(next) && next >= 0) setDaysUntilExpiry(Math.trunc(next));
                  }}
                  className={inputClass}
                />
              </div>
            ) : null}
          </CardContent>
        </Card>

        {activeQuery.isPending ? (
          <Card>
            <CardContent className="flex items-center justify-center gap-2 p-8 text-sm text-(--muted)">
              <Spinner className="size-4 text-(--accent)" aria-label="Loading report" />
              Loading report…
            </CardContent>
          </Card>
        ) : activeQuery.isError ? (
          <Card>
            <CardContent className="flex items-start justify-between gap-4 p-6">
              <p className="text-sm text-(--accent-deep)">Report data could not be loaded.</p>
              <Button
                type="button"
                variant="pill-ghost"
                className="border border-(--rule)"
                onClick={retryActiveReport}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : report === 'valuation' ? (
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-(--rule)">
              <CardTitle>Inventory valuation</CardTitle>
              <CardDescription>
                Costing method: {valuationQuery.data?.costingMethod ?? '—'}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {valuationQuery.data?.lines.length ? (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Product</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead className="text-right">Total value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {valuationQuery.data.lines.map((line, index) => (
                      <TableRow key={`${line.productId}-${line.warehouseId}-${index}`}>
                        <TableCell>
                          {productsById.get(line.productId)?.name ?? line.productId}
                        </TableCell>
                        <TableCell>
                          {warehousesById.get(line.warehouseId)?.name ?? line.warehouseId}
                        </TableCell>
                        <TableCell className="text-right">{formatValue(line.quantity)}</TableCell>
                        <TableCell className="text-right font-medium">
                          {formatValue(line.totalValue)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="px-5 py-12 text-center text-sm text-(--muted)">No valuation lines.</p>
              )}
            </CardContent>
            <div className="border-t border-(--rule) px-5 py-4 text-right text-sm">
              <span className="text-(--muted)">Total value</span>{' '}
              <span className="font-medium">
                {formatValue(valuationQuery.data?.totalValue ?? 0)}
              </span>
            </div>
          </Card>
        ) : report === 'stock' ? (
          <ReportTable
            title="Stock on hand"
            description={
              stockQuery.data?.asOfDate
                ? `As of ${stockQuery.data.asOfDate}`
                : 'Current stock totals'
            }
            headers={['Product', 'Warehouse', 'Quantity']}
            rows={(stockQuery.data?.lines ?? []).map((line) => [
              productsById.get(line.productId)?.name ?? line.productId,
              warehousesById.get(line.warehouseId)?.name ?? line.warehouseId,
              formatValue(line.quantity),
            ])}
            emptyText="No stock balances."
          />
        ) : report === 'movements' ? (
          <ReportTable
            title="Movement history"
            description="Stock movements with a running balance."
            headers={['Occurred', 'Type', 'Product', 'Quantity', 'Unit cost', 'Balance']}
            rows={(movementQuery.data?.lines ?? []).map((line) => [
              line.occurredAt,
              line.type,
              productsById.get(line.productId)?.name ?? line.productId,
              formatValue(line.quantity),
              line.unitCost === null ? '—' : formatValue(line.unitCost),
              formatValue(line.runningBalance),
            ])}
            emptyText="No movements for this filter."
            numericColumns={[3, 4, 5]}
          />
        ) : report === 'low-stock' ? (
          <ReportTable
            title="Low stock"
            description="Products at or below their reorder point."
            headers={[
              'Product',
              'Warehouse',
              'On hand',
              'Reorder point',
              'Safety stock',
              'Shortfall',
            ]}
            rows={(lowStockQuery.data?.lines ?? []).map((line) => [
              productsById.get(line.productId)?.name ?? line.productId,
              warehousesById.get(line.warehouseId)?.name ?? line.warehouseId,
              formatValue(line.onHand),
              formatValue(line.reorderPoint),
              formatValue(line.safetyStock),
              formatValue(line.shortfall),
            ])}
            emptyText="No low-stock items."
            numericColumns={[2, 3, 4, 5]}
          />
        ) : (
          <ReportTable
            title="Expiring lots"
            description={`Lots expiring within ${daysUntilExpiry} days.`}
            headers={['Product', 'Warehouse', 'Lot', 'Quantity', 'Expiry date']}
            rows={(expiryQuery.data?.lines ?? []).map((line) => [
              productsById.get(line.productId)?.name ?? line.productId,
              warehousesById.get(line.warehouseId)?.name ?? line.warehouseId,
              line.lotNumber,
              formatValue(line.quantity),
              line.expiryDate,
            ])}
            emptyText="No lots expire in this window."
            numericColumns={[3]}
          />
        )}
      </div>
    </DashboardShell>
  );
}

type ReportTableProps = Readonly<{
  title: string;
  description: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
  emptyText: string;
  numericColumns?: readonly number[];
}>;

function ReportTable({
  title,
  description,
  headers,
  rows,
  emptyText,
  numericColumns = [],
}: ReportTableProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-(--rule)">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-(--muted)">{emptyText}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {headers.map((header) => (
                  <TableHead key={header}>{header}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, rowIndex) => (
                <TableRow key={rowIndex}>
                  {row.map((cell, columnIndex) => (
                    <TableCell
                      key={columnIndex}
                      className={numericColumns.includes(columnIndex) ? 'text-right' : undefined}
                    >
                      {cell}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
