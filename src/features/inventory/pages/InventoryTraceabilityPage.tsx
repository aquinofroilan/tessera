import { useId, useState, type SubmitEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EmptyMessage } from '@/components/ui/empty';
import { Field, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { useProducts } from '../api/products';
import { useWarehouses } from '../api/warehouses';
import type { ProductResponse } from '../types/products';
import { useHolds, useSaveHold, useSerial, useSerials, type Hold } from '../api/traceability';

type Option = Readonly<{ id: string; name: string }>;

const InventorySelect = ({
  label,
  name,
  value,
  onChange,
  options,
  placeholder,
  required,
  allowAll,
}: Readonly<{
  label: string;
  name?: string;
  value?: string;
  onChange?: (value: string) => void;
  options: Option[];
  placeholder: string;
  required?: boolean;
  allowAll?: boolean;
}>) => {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        name={name}
        value={allowAll && !value ? 'all' : value}
        onValueChange={(selection) => onChange?.(selection === 'all' ? '' : selection)}
        required={required}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {allowAll && <SelectItem value="all">{placeholder}</SelectItem>}
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
};

const inventoryError = (error: unknown, fallback: string) =>
  getApiErrorMessage(error, fallback, {
    403: 'You do not have permission for this inventory action.',
  });

const SerialBrowser = ({
  products,
  warehouses,
}: Readonly<{ products: Option[]; warehouses: Option[] }>) => {
  const [product, setProduct] = useState('');
  const [warehouse, setWarehouse] = useState('');
  const [serial, setSerial] = useState('');
  const [lookup, setLookup] = useState('');
  const serialId = useId();
  const list = useSerials(product, warehouse);
  const detail = useSerial(product, lookup);

  return (
    <Card className="gap-4 p-5">
      <h2 className="font-display text-xl">Serial numbers</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <InventorySelect
          label="Product"
          options={products}
          placeholder="Select a product"
          value={product}
          onChange={(value) => {
            setProduct(value);
            setLookup('');
          }}
        />
        <InventorySelect
          label="Warehouse"
          options={warehouses}
          placeholder="Select a warehouse"
          value={warehouse}
          onChange={setWarehouse}
        />
      </div>
      {product && warehouse && list.isPending && <p role="status">Loading in-stock serials…</p>}
      {list.isError && (
        <p role="alert">{inventoryError(list.error, 'Serial numbers could not be loaded.')}</p>
      )}
      {list.data?.length === 0 && (
        <EmptyMessage>No in-stock serial numbers for this product and warehouse.</EmptyMessage>
      )}
      {Boolean(list.data?.length) && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>In-stock serial number</TableHead>
              <TableHead>Lot</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.data?.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Button type="button" variant="link" onClick={() => setLookup(item.serialNumber)}>
                    {item.serialNumber}
                  </Button>
                </TableCell>
                <TableCell>{item.lotNumber ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!product || !serial.trim()) return;
          setLookup(serial.trim());
        }}
      >
        <Field className="w-auto">
          <FieldLabel htmlFor={serialId}>Exact serial number</FieldLabel>
          <Input id={serialId} value={serial} onChange={(event) => setSerial(event.target.value)} />
        </Field>
        <Button type="submit" variant="outline" disabled={!product || !serial.trim()}>
          Look up serial
        </Button>
      </form>
      <Dialog
        open={Boolean(lookup)}
        onOpenChange={(open) => {
          if (!open) setLookup('');
        }}
      >
        <DialogContent>
          <DialogTitle>Serial details</DialogTitle>
          <DialogDescription>{lookup}</DialogDescription>
          {detail.isPending && <p role="status">Looking up serial…</p>}
          {detail.isError && (
            <p role="alert">
              {getApiErrorMessage(detail.error, 'Serial details could not be loaded.', {
                404: 'No serial with that number was found for the selected product.',
                403: 'You do not have permission to look up serial numbers.',
              })}
            </p>
          )}
          {detail.data && !detail.isError && (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt>Status</dt>
                <dd>{detail.data.status}</dd>
              </div>
              <div>
                <dt>Lot</dt>
                <dd>{detail.data.lotNumber ?? '—'}</dd>
              </div>
              <div>
                <dt>Current warehouse</dt>
                <dd>
                  {warehouses.find((item) => item.id === detail.data.currentWarehouseId)?.name ??
                    detail.data.currentWarehouseId ??
                    '—'}
                </dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatTime(detail.data.createdAt)}</dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd>{formatTime(detail.data.updatedAt)}</dd>
              </div>
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
};

const formatTime = (value: string | null) => (value ? new Date(value).toLocaleString() : '—');

const HoldDialog = ({
  hold,
  products,
  warehouses,
  onClose,
  onSaved,
}: Readonly<{
  hold: Hold | 'new';
  products: ProductResponse[];
  warehouses: Option[];
  onClose: () => void;
  onSaved: (hold: Hold) => void;
}>) => {
  const save = useSaveHold();
  const fieldId = useId();
  const [productId, setProductId] = useState('');
  const [serials, setSerials] = useState('');
  const [validation, setValidation] = useState('');
  const product = products.find((item) => item.id === productId);
  const serialNumbers = serials
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    if (hold !== 'new') {
      save.mutate(hold.id, { onSuccess: onSaved });
      return;
    }
    const form = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === 'string' ? value.trim() : '';
    };
    const quantity = Number(field('quantity'));
    const warehouseId = field('warehouseId');
    if (!productId || !warehouseId) {
      setValidation('Select a product and warehouse.');
      return;
    }
    if (product?.isSerialized && !serialNumbers.length) {
      setValidation('Enter at least one serial number.');
      return;
    }
    if (product?.isSerialized && new Set(serialNumbers).size !== serialNumbers.length) {
      setValidation('Enter each serial number only once.');
      return;
    }
    if (!product?.isSerialized && (!Number.isFinite(quantity) || quantity <= 0)) {
      setValidation('Enter a positive quantity.');
      return;
    }
    setValidation('');
    save.mutate(
      {
        productId,
        warehouseId,
        lotNumber: field('lotNumber') || undefined,
        serialNumbers: product?.isSerialized ? serialNumbers : undefined,
        quantity: product?.isSerialized ? undefined : quantity,
        reference: field('reference') || undefined,
        notes: field('notes') || undefined,
      },
      { onSuccess: onSaved },
    );
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogTitle>
          {hold === 'new' ? 'Place inventory hold' : 'Release inventory hold'}
        </DialogTitle>
        <DialogDescription>
          {hold === 'new'
            ? 'Reserve stock in a warehouse.'
            : 'Return the reserved stock to available inventory.'}
        </DialogDescription>
        <form className="grid gap-4" onSubmit={submit}>
          {hold === 'new' && (
            <FieldSet className="grid gap-4 sm:grid-cols-2" disabled={save.isPending}>
              <InventorySelect
                label="Product"
                value={productId}
                onChange={(value) => {
                  setProductId(value);
                  setSerials('');
                  setValidation('');
                }}
                options={products}
                placeholder="Select a product"
                required
              />
              <InventorySelect
                label="Warehouse"
                name="warehouseId"
                options={warehouses}
                placeholder="Select a warehouse"
                required
              />
              <Field>
                <FieldLabel htmlFor={`${fieldId}-lot`}>Lot number</FieldLabel>
                <Input
                  id={`${fieldId}-lot`}
                  name="lotNumber"
                  maxLength={128}
                  required={product?.isLotTracked}
                />
              </Field>
              {product?.isSerialized ? (
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor={`${fieldId}-serials`}>Serial numbers</FieldLabel>
                  <Textarea
                    id={`${fieldId}-serials`}
                    value={serials}
                    onChange={(event) => setSerials(event.target.value)}
                    placeholder="Separate serial numbers with commas or new lines"
                    required
                  />
                </Field>
              ) : (
                <Field>
                  <FieldLabel htmlFor={`${fieldId}-quantity`}>Quantity</FieldLabel>
                  <Input
                    id={`${fieldId}-quantity`}
                    name="quantity"
                    type="number"
                    min="0"
                    step="any"
                    required
                  />
                </Field>
              )}
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor={`${fieldId}-reference`}>Reference</FieldLabel>
                <Input id={`${fieldId}-reference`} name="reference" />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor={`${fieldId}-notes`}>Notes</FieldLabel>
                <Textarea id={`${fieldId}-notes`} name="notes" />
              </Field>
            </FieldSet>
          )}
          {validation && <FieldError>{validation}</FieldError>}
          {save.isError && (
            <FieldError>
              {inventoryError(save.error, 'The inventory hold could not be saved.')}
            </FieldError>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : hold === 'new' ? 'Place hold' : 'Release hold'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const InventoryHolds = ({
  products,
  warehouses,
  canWrite,
}: Readonly<{ products: ProductResponse[]; warehouses: Option[]; canWrite: boolean }>) => {
  const [product, setProduct] = useState('');
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<Hold | 'new' | null>(null);
  const [saved, setSaved] = useState<Hold>();
  const holds = useHolds(product, page);

  return (
    <Card className="gap-4 p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-3">
          <h2 className="font-display text-xl">Inventory holds</h2>
          <InventorySelect
            label="Filter by product"
            options={products}
            placeholder="All products"
            allowAll
            value={product}
            onChange={(value) => {
              setProduct(value);
              setPage(0);
            }}
          />
        </div>
        {canWrite && (
          <Button
            onClick={() => {
              setSaved(undefined);
              setDialog('new');
            }}
          >
            Place hold
          </Button>
        )}
      </div>
      {saved && (
        <p role="status">
          {saved.status === 'RELEASED'
            ? `Released ${formatTime(saved.releasedAt)} by ${saved.releasedBy ?? '—'}.`
            : `Hold placed for ${saved.quantity} units.`}
        </p>
      )}
      {holds.isPending && <p role="status">Loading inventory holds…</p>}
      {holds.isError && (
        <EmptyMessage action={{ label: 'Retry', onClick: () => void holds.refetch() }}>
          {inventoryError(holds.error, 'Inventory holds could not be loaded.')}
        </EmptyMessage>
      )}
      {holds.data?.content.length === 0 && (
        <EmptyMessage>No inventory holds match this filter.</EmptyMessage>
      )}
      {Boolean(holds.data?.content.length) && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Warehouse</TableHead>
              <TableHead>Stock held</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Timeline</TableHead>
              {canWrite && <TableHead>Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {holds.data?.content.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  {products.find((option) => option.id === item.productId)?.name ?? item.productId}
                </TableCell>
                <TableCell>
                  {warehouses.find((option) => option.id === item.warehouseId)?.name ??
                    item.warehouseId}
                </TableCell>
                <TableCell>
                  {item.quantity}
                  {item.lotNumber && <div>Lot {item.lotNumber}</div>}
                  {item.serialNumbers?.join(', ')}
                </TableCell>
                <TableCell>
                  {item.reference ?? '—'}
                  {item.notes && <div>{item.notes}</div>}
                </TableCell>
                <TableCell>{item.status === 'ACTIVE' ? 'Active' : 'Released'}</TableCell>
                <TableCell>
                  <div>Placed {formatTime(item.createdAt)}</div>
                  {item.releasedAt && (
                    <div>
                      Released {formatTime(item.releasedAt)} by {item.releasedBy ?? '—'}
                    </div>
                  )}
                </TableCell>
                {canWrite && (
                  <TableCell>
                    {item.status === 'ACTIVE' && (
                      <Button variant="outline" size="sm" onClick={() => setDialog(item)}>
                        Release
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {(page > 0 || (holds.data?.totalPages ?? 0) > 1) && (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span>Page {page + 1}</span>
          <Button
            variant="outline"
            disabled={page + 1 >= (holds.data?.totalPages ?? 0)}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
      {dialog && canWrite && (
        <HoldDialog
          hold={dialog}
          products={products}
          warehouses={warehouses}
          onClose={() => setDialog(null)}
          onSaved={(item) => {
            setSaved(item);
            setDialog(null);
          }}
        />
      )}
    </Card>
  );
};

const TraceabilityContent = ({ canWrite }: Readonly<{ canWrite: boolean }>) => {
  const products = useProducts();
  const warehouses = useWarehouses();
  const options = { products: products.data ?? [], warehouses: warehouses.data ?? [] };
  return (
    <div className="grid gap-5">
      {(products.isPending || warehouses.isPending) && (
        <p role="status">Loading products and warehouses…</p>
      )}
      {products.isError && (
        <p role="alert">{inventoryError(products.error, 'Products could not be loaded.')}</p>
      )}
      {warehouses.isError && (
        <p role="alert">{inventoryError(warehouses.error, 'Warehouses could not be loaded.')}</p>
      )}
      <SerialBrowser {...options} />
      <InventoryHolds {...options} canWrite={canWrite} />
    </div>
  );
};

export const InventoryTraceabilityPage = () => {
  const access = usePermissions();
  const permissions = access.data?.permissions ?? [];
  return (
    <DashboardShell
      pageHeader={{
        title: 'Serials and holds',
        description: 'Trace serial numbers and reserve or release warehouse stock.',
      }}
    >
      {access.isPending && <p role="status">Checking inventory access…</p>}
      {access.isError && (
        <p role="alert">{inventoryError(access.error, 'Inventory access could not be checked.')}</p>
      )}
      {access.isSuccess &&
        (!access.data.organizationId || !permissions.includes('inventory:read')) && (
          <EmptyMessage>You need inventory read access in this workspace.</EmptyMessage>
        )}
      {access.data?.organizationId && permissions.includes('inventory:read') && (
        <TraceabilityContent
          key={access.data.organizationId}
          canWrite={permissions.includes('inventory:write')}
        />
      )}
    </DashboardShell>
  );
};
