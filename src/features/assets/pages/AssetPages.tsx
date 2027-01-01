import { Fragment, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyMessage } from '@/components/ui/empty';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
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
import { useOrganizationSettings } from '@/src/features/organization/api/settings';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { formatCurrencyAmount } from '@/src/lib/format-currency';
import {
  assetStatuses,
  useAsset,
  useAssetCategories,
  useAssetCategory,
  useAssets,
  type AssetStatus,
} from '../api/assets';
import { AssetCategoryForm } from '../components/AssetCategoryForm';
import { AssetCategoryCreateDialog } from '../components/AssetCategoryCreateDialog';
import { AssetSelect } from '../components/AssetFields';
import { FixedAssetEditSheet } from '../components/FixedAssetEditSheet';
import { FixedAssetCreateSheet } from '../components/FixedAssetCreateSheet';

type Permissions = readonly string[];

const assetStatusLabels: Readonly<Record<AssetStatus, string>> = {
  ACTIVE: 'Active',
  FULLY_DEPRECIATED: 'Fully depreciated',
  DISPOSED: 'Disposed',
};

export const useAssetAmount = () => {
  const { organization } = useOrganizationSettings();
  const currency = organization?.baseCurrency;
  return (amount: number) =>
    currency
      ? formatCurrencyAmount(amount, currency)
      : new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 }).format(amount);
};

export const AssetAccess = ({
  title,
  children,
}: Readonly<{
  title: string;
  children: (permissions: Permissions) => ReactNode;
}>) => {
  const access = usePermissions();
  const permissions = access.data?.permissions ?? [];
  const organizationId = access.data?.organizationId;
  if (organizationId && permissions.includes('assets:read')) {
    return <Fragment key={organizationId}>{children(permissions)}</Fragment>;
  }
  return (
    <DashboardShell pageHeader={{ title }}>
      <Card>
        {access.isPending && <EmptyMessage>Checking asset access…</EmptyMessage>}
        {access.isError && (
          <EmptyMessage action={{ label: 'Retry', onClick: () => void access.refetch() }}>
            {getApiErrorMessage(access.error, 'Asset access could not be checked.')}
          </EmptyMessage>
        )}
        {access.isSuccess && (
          <EmptyMessage>You do not have permission to access this asset screen.</EmptyMessage>
        )}
      </Card>
    </DashboardShell>
  );
};

const AssetQueryError = ({
  error,
  retry,
  entity,
}: Readonly<{ error: unknown; retry: () => void; entity: string }>) => (
  <EmptyMessage action={{ label: 'Retry', onClick: retry }}>
    {getApiErrorMessage(error, `${entity} could not be loaded.`, {
      403: 'You do not have permission to view this information.',
      404: `${entity} not found.`,
    })}
  </EmptyMessage>
);

const AssetRegister = ({ permissions }: Readonly<{ permissions: Permissions }>) => {
  const [status, setStatus] = useState<AssetStatus>();
  const [selected, setSelected] = useState<{ id: string; name: string }>();
  const detailTrigger = useRef<HTMLButtonElement>(null);
  const assets = useAssets(status);
  const categories = useAssetCategories();
  const amount = useAssetAmount();
  const categoryNames = new Map(categories.data?.map((category) => [category.id, category.name]));
  return (
    <DashboardShell
      pageHeader={{
        title: 'Fixed asset register',
        description: 'Track asset acquisitions, depreciation, and net book value.',
        actions: permissions.includes('assets:write') && (
          <FixedAssetCreateSheet permissions={permissions} />
        ),
      }}
    >
      <Card className="gap-4 p-5">
        <div className="sm:max-w-60">
          <AssetSelect
            label="Status"
            value={status ?? 'none'}
            emptyLabel="All statuses"
            onValueChange={(value) => setStatus(assetStatuses.find((item) => item === value))}
            options={assetStatuses.map((value) => ({ value, label: assetStatusLabels[value] }))}
          />
        </div>
        {assets.isPending && <p role="status">Loading fixed assets…</p>}
        {assets.isError && (
          <AssetQueryError
            entity="Fixed assets"
            error={assets.error}
            retry={() => void assets.refetch()}
          />
        )}
        {assets.isSuccess && !assets.data.length && (
          <EmptyMessage>No fixed assets match this filter.</EmptyMessage>
        )}
        {Boolean(assets.data?.length) && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Acquisition date</TableHead>
                <TableHead>Acquisition cost</TableHead>
                <TableHead>Net book value</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assets.data?.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell>
                    <Button
                      type="button"
                      variant="link"
                      aria-haspopup="dialog"
                      className="h-auto justify-start p-0 text-left whitespace-normal underline underline-offset-4"
                      onClick={(event) => {
                        detailTrigger.current = event.currentTarget;
                        setSelected({ id: asset.id, name: asset.name });
                      }}
                    >
                      {asset.name}
                    </Button>
                    <div className="text-xs text-(--muted)">{asset.assetNumber}</div>
                  </TableCell>
                  <TableCell>
                    {categoryNames.get(asset.categoryId ?? '') ?? (asset.categoryId || '—')}
                  </TableCell>
                  <TableCell>{asset.acquisitionDate}</TableCell>
                  <TableCell>{amount(asset.acquisitionCost)}</TableCell>
                  <TableCell>{amount(asset.netBookValue)}</TableCell>
                  <TableCell>{assetStatusLabels[asset.status]}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      {selected && (
        <AssetDetailSheet
          key={selected.id}
          id={selected.id}
          name={selected.name}
          permissions={permissions}
          onClose={() => setSelected(undefined)}
          onCloseAutoFocus={(event) => {
            if (!detailTrigger.current?.isConnected) return;
            event.preventDefault();
            detailTrigger.current.focus();
          }}
        />
      )}
    </DashboardShell>
  );
};

export const AssetsPage = () => (
  <AssetAccess title="Fixed asset register">
    {(permissions) => <AssetRegister permissions={permissions} />}
  </AssetAccess>
);

const AssetDetail = ({ id, permissions }: Readonly<{ id: string; permissions: Permissions }>) => {
  const query = useAsset(id);
  const asset = query.data;
  return (
    <DashboardShell
      pageHeader={{
        title: asset?.name ?? 'Fixed asset',
        description: asset
          ? `${asset.assetNumber} · ${assetStatusLabels[asset.status]}`
          : undefined,
        actions: (
          <>
            <Button asChild variant="outline">
              <Link to="/assets">Back to assets</Link>
            </Button>
            {asset && permissions.includes('assets:write') && (
              <FixedAssetEditSheet asset={asset} permissions={permissions} />
            )}
          </>
        ),
      }}
    >
      <AssetDetailContent query={query} />
    </DashboardShell>
  );
};

const AssetDetailSheet = ({
  id,
  name,
  permissions,
  onClose,
  onCloseAutoFocus,
}: Readonly<{
  id: string;
  name: string;
  permissions: Permissions;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}>) => {
  const query = useAsset(id);
  const asset = query.data;
  const [editing, setEditing] = useState(false);
  const closingDetails = useRef(false);
  const canEdit = permissions.includes('assets:write');
  if (editing && asset && canEdit) {
    return (
      <FixedAssetEditSheet
        asset={asset}
        permissions={permissions}
        onClose={() => setEditing(false)}
      />
    );
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) {
          closingDetails.current = true;
          onClose();
        }
      }}
    >
      <SheetContent
        className="gap-0 overflow-hidden sm:max-w-3xl"
        onCloseAutoFocus={(event) => {
          if (closingDetails.current) onCloseAutoFocus(event);
          else event.preventDefault();
        }}
      >
        <SheetHeader className="pr-12">
          <SheetTitle>{asset?.name ?? name}</SheetTitle>
          <SheetDescription>
            {asset
              ? `${asset.assetNumber} · ${assetStatusLabels[asset.status]}`
              : 'Fixed asset details'}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <AssetDetailContent query={query} />
        </div>
        {asset && canEdit && (
          <SheetFooter className="shrink-0">
            <Button onClick={() => setEditing(true)}>Edit asset</Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
};

const AssetDetailContent = ({ query }: Readonly<{ query: ReturnType<typeof useAsset> }>) => {
  const categories = useAssetCategories();
  const amount = useAssetAmount();
  const asset = query.data;
  return (
    <>
      {query.isPending && <p role="status">Loading asset…</p>}
      {query.isError && (
        <Card>
          <AssetQueryError entity="Asset" error={query.error} retry={() => void query.refetch()} />
        </Card>
      )}
      {asset && (
        <div className="grid gap-4">
          <Card className="gap-4 p-5">
            <h2 className="font-display text-xl">Acquisition and depreciation</h2>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div>
                <dt>Acquisition cost</dt>
                <dd>{amount(asset.acquisitionCost)}</dd>
              </div>
              <div>
                <dt>Accumulated depreciation</dt>
                <dd>{amount(asset.accumulatedDepreciation)}</dd>
              </div>
              <div>
                <dt>Net book value</dt>
                <dd>{amount(asset.netBookValue)}</dd>
              </div>
              <div>
                <dt>Acquisition date</dt>
                <dd>{asset.acquisitionDate}</dd>
              </div>
              <div>
                <dt>Salvage value</dt>
                <dd>{amount(asset.salvageValue)}</dd>
              </div>
              <div>
                <dt>Useful life</dt>
                <dd>{asset.usefulLifeMonths} months</dd>
              </div>
              <div>
                <dt>Depreciation method</dt>
                <dd>Straight line</dd>
              </div>
            </dl>
          </Card>
          <Card className="gap-4 p-5">
            <h2 className="font-display text-xl">Asset details</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt>Category</dt>
                <dd>
                  {categories.data?.find((item) => item.id === asset.categoryId)?.name ??
                    asset.categoryId ??
                    '—'}
                </dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{asset.location ?? '—'}</dd>
              </div>
              <div>
                <dt>Serial number</dt>
                <dd>{asset.serialNumber ?? '—'}</dd>
              </div>
              <div>
                <dt>Description</dt>
                <dd className="whitespace-pre-wrap">{asset.description ?? '—'}</dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </>
  );
};

export const AssetDetailPage = () => {
  const { assetId } = useParams({ from: '/protected/assets/$assetId' });
  return (
    <AssetAccess title="Fixed asset">
      {(permissions) => <AssetDetail key={assetId} id={assetId} permissions={permissions} />}
    </AssetAccess>
  );
};

const CategoryList = ({ permissions }: Readonly<{ permissions: Permissions }>) => {
  const categories = useAssetCategories();
  const amount = useAssetAmount();
  return (
    <DashboardShell
      pageHeader={{
        title: 'Asset categories',
        description: 'Group fixed assets and manage their depreciation defaults.',
        actions: permissions.includes('assets:write') && <AssetCategoryCreateDialog />,
      }}
    >
      <Card>
        {categories.isPending && <EmptyMessage>Loading asset categories…</EmptyMessage>}
        {categories.isError && (
          <AssetQueryError
            entity="Asset categories"
            error={categories.error}
            retry={() => void categories.refetch()}
          />
        )}
        {categories.isSuccess && !categories.data.length && (
          <EmptyMessage>No asset categories yet.</EmptyMessage>
        )}
        {Boolean(categories.data?.length) && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Default useful life</TableHead>
                <TableHead>Default salvage value</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.data?.map((category) => (
                <TableRow key={category.id}>
                  <TableCell>{category.code}</TableCell>
                  <TableCell>
                    <Link
                      className="underline underline-offset-4"
                      to="/assets/categories/$categoryId"
                      params={{ categoryId: category.id }}
                    >
                      {category.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {category.defaultUsefulLifeMonths
                      ? `${category.defaultUsefulLifeMonths} months`
                      : '—'}
                  </TableCell>
                  <TableCell>{amount(category.defaultSalvageValue)}</TableCell>
                  <TableCell>{category.isActive ? 'Active' : 'Inactive'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </DashboardShell>
  );
};

export const AssetCategoriesPage = () => (
  <AssetAccess title="Asset categories">
    {(permissions) => <CategoryList permissions={permissions} />}
  </AssetAccess>
);

const CategoryDetail = ({
  id,
  permissions,
}: Readonly<{ id: string; permissions: Permissions }>) => {
  const query = useAssetCategory(id);
  const amount = useAssetAmount();
  const [editing, setEditing] = useState(false);
  const category = query.data;
  return (
    <DashboardShell
      pageHeader={{
        title: category?.name ?? 'Asset category',
        description: category
          ? `${category.code} · ${category.isActive ? 'Active' : 'Inactive'}`
          : undefined,
        actions: (
          <>
            <Button asChild variant="outline">
              <Link to="/assets/categories">Back to categories</Link>
            </Button>
            {category && !editing && permissions.includes('assets:write') && (
              <Button onClick={() => setEditing(true)}>Edit category</Button>
            )}
          </>
        ),
      }}
    >
      {query.isPending && <p role="status">Loading asset category…</p>}
      {query.isError && (
        <Card>
          <AssetQueryError
            entity="Asset category"
            error={query.error}
            retry={() => void query.refetch()}
          />
        </Card>
      )}
      {category &&
        (editing && permissions.includes('assets:write') ? (
          <AssetCategoryForm
            category={category}
            onCancel={() => setEditing(false)}
            onSaved={() => setEditing(false)}
          />
        ) : (
          <Card className="p-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt>Description</dt>
                <dd className="whitespace-pre-wrap">{category.description ?? '—'}</dd>
              </div>
              <div>
                <dt>Default depreciation method</dt>
                <dd>Straight line</dd>
              </div>
              <div>
                <dt>Default useful life</dt>
                <dd>
                  {category.defaultUsefulLifeMonths
                    ? `${category.defaultUsefulLifeMonths} months`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt>Default salvage value</dt>
                <dd>{amount(category.defaultSalvageValue)}</dd>
              </div>
            </dl>
          </Card>
        ))}
    </DashboardShell>
  );
};

export const AssetCategoryDetailPage = () => {
  const { categoryId } = useParams({ from: '/protected/assets/categories/$categoryId' });
  return (
    <AssetAccess title="Asset category">
      {(permissions) => (
        <CategoryDetail key={categoryId} id={categoryId} permissions={permissions} />
      )}
    </AssetAccess>
  );
};
