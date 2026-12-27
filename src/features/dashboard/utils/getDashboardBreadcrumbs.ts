type StaticBreadcrumbRoute =
  | '/dashboard'
  | '/organization/settings'
  | '/inventory'
  | '/inventory/products'
  | '/inventory/variants'
  | '/inventory/stock-movements'
  | '/inventory/reports'
  | '/inventory/reorder-rules'
  | '/inventory/counts'
  | '/inventory/settings/uoms'
  | '/inventory/warehouses'
  | '/finance'
  | '/finance/accounts'
  | '/finance/ap/bills'
  | '/finance/tax/groups'
  | '/finance/tax/rates'
  | '/procurement/vendors'
  | '/procurement/purchase-orders';

type BreadcrumbTarget =
  | Readonly<{ to: StaticBreadcrumbRoute }>
  | Readonly<{ to: '/inventory/item/$uuid'; params: { uuid: string } }>;

export type DashboardBreadcrumb = Readonly<{
  label: string;
  target?: BreadcrumbTarget;
}>;

const workspaceBreadcrumb: DashboardBreadcrumb = {
  label: 'Workspace',
  target: { to: '/dashboard' },
};

const inventoryBreadcrumb: DashboardBreadcrumb = {
  label: 'Inventory',
  target: { to: '/inventory' },
};

const productsBreadcrumb: DashboardBreadcrumb = {
  label: 'Products',
  target: { to: '/inventory/products' },
};

const variantsBreadcrumb: DashboardBreadcrumb = {
  label: 'Product variants',
  target: { to: '/inventory/variants' },
};

const unitsOfMeasureBreadcrumb: DashboardBreadcrumb = {
  label: 'Units of measure',
  target: { to: '/inventory/settings/uoms' },
};

const warehousesBreadcrumb: DashboardBreadcrumb = {
  label: 'Warehouses',
  target: { to: '/inventory/warehouses' },
};

const stockMovementsBreadcrumb: DashboardBreadcrumb = {
  label: 'Stock movements',
  target: { to: '/inventory/stock-movements' },
};

const reportsBreadcrumb: DashboardBreadcrumb = {
  label: 'Reports',
  target: { to: '/inventory/reports' },
};

const reorderRulesBreadcrumb: DashboardBreadcrumb = {
  label: 'Reorder rules',
  target: { to: '/inventory/reorder-rules' },
};

const countsBreadcrumb: DashboardBreadcrumb = {
  label: 'Inventory counts',
  target: { to: '/inventory/counts' },
};

const financeBreadcrumb: DashboardBreadcrumb = {
  label: 'Finance & Accounting',
  target: { to: '/finance' },
};

const accountsBreadcrumb: DashboardBreadcrumb = {
  label: 'Accounts',
  target: { to: '/finance/accounts' },
};

const taxGroupsBreadcrumb: DashboardBreadcrumb = {
  label: 'Tax groups',
  target: { to: '/finance/tax/groups' },
};

const taxRatesBreadcrumb: DashboardBreadcrumb = {
  label: 'Tax rates',
  target: { to: '/finance/tax/rates' },
};

const procurementBreadcrumb: DashboardBreadcrumb = {
  label: 'Procurement',
  target: { to: '/procurement/vendors' },
};

const vendorsBreadcrumb: DashboardBreadcrumb = {
  label: 'Vendors',
  target: { to: '/procurement/vendors' },
};

const purchaseOrdersBreadcrumb: DashboardBreadcrumb = {
  label: 'Purchase orders',
  target: { to: '/procurement/purchase-orders' },
};

function formatRouteLabel(segment: string) {
  return segment.replace(/[-_]/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

export function getDashboardBreadcrumbs(pathname: string): DashboardBreadcrumb[] {
  if (pathname === '/dashboard') {
    return [{ label: 'Workspace' }, { label: 'Overview' }];
  }

  if (pathname === '/organization/settings') {
    return [workspaceBreadcrumb, { label: 'Organization' }, { label: 'Settings' }];
  }

  if (pathname === '/organization/users') {
    return [
      workspaceBreadcrumb,
      { label: 'Organization', target: { to: '/organization/settings' } },
      { label: 'Users' },
    ];
  }

  if (pathname === '/inventory') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, { label: 'Overview' }];
  }

  if (pathname === '/inventory/products') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, { label: 'Products' }];
  }

  if (pathname === '/inventory/variants') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, { label: 'Product variants' }];
  }

  if (pathname === '/inventory/stock-movements') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, stockMovementsBreadcrumb];
  }

  if (pathname === '/inventory/reports') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, reportsBreadcrumb];
  }

  if (pathname === '/inventory/reorder-rules') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, reorderRulesBreadcrumb];
  }

  if (pathname === '/inventory/reorder-rules/new') {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      reorderRulesBreadcrumb,
      { label: 'New reorder rule' },
    ];
  }

  if (/^\/inventory\/reorder-rules\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      reorderRulesBreadcrumb,
      { label: 'Reorder rule details' },
    ];
  }

  if (pathname === '/inventory/counts') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, countsBreadcrumb];
  }

  if (pathname === '/inventory/counts/new') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, countsBreadcrumb, { label: 'New count' }];
  }

  if (/^\/inventory\/counts\/[^/]+$/.test(pathname)) {
    return [workspaceBreadcrumb, inventoryBreadcrumb, countsBreadcrumb, { label: 'Count details' }];
  }

  if (pathname === '/inventory/products/new') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, productsBreadcrumb, { label: 'New product' }];
  }

  if (pathname === '/inventory/settings/product-categories') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, { label: 'Product categories' }];
  }

  if (pathname === '/inventory/settings/uoms') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, { label: 'Units of measure' }];
  }

  if (pathname === '/inventory/warehouses') {
    return [workspaceBreadcrumb, inventoryBreadcrumb, { label: 'Warehouses' }];
  }

  if (pathname === '/inventory/warehouses/new') {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      warehousesBreadcrumb,
      { label: 'New warehouse' },
    ];
  }

  if (/^\/inventory\/warehouses\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      warehousesBreadcrumb,
      { label: 'Warehouse details' },
    ];
  }

  if (pathname === '/inventory/settings/uoms/new') {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      unitsOfMeasureBreadcrumb,
      { label: 'New unit' },
    ];
  }

  if (/^\/inventory\/settings\/uoms\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      unitsOfMeasureBreadcrumb,
      { label: 'Unit details' },
    ];
  }

  if (pathname === '/finance') {
    return [workspaceBreadcrumb, financeBreadcrumb, { label: 'Overview' }];
  }

  if (pathname === '/procurement/vendors') {
    return [workspaceBreadcrumb, procurementBreadcrumb, { label: 'Vendors' }];
  }

  if (pathname === '/procurement/vendors/new') {
    return [workspaceBreadcrumb, procurementBreadcrumb, vendorsBreadcrumb, { label: 'New vendor' }];
  }

  if (/^\/procurement\/vendors\/[^/]+\/edit$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      procurementBreadcrumb,
      vendorsBreadcrumb,
      { label: 'Edit vendor' },
    ];
  }

  if (/^\/procurement\/vendors\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      procurementBreadcrumb,
      vendorsBreadcrumb,
      { label: 'Vendor details' },
    ];
  }

  if (pathname === '/procurement/purchase-orders') {
    return [workspaceBreadcrumb, procurementBreadcrumb, purchaseOrdersBreadcrumb];
  }

  if (pathname === '/procurement/purchase-orders/new') {
    return [
      workspaceBreadcrumb,
      procurementBreadcrumb,
      purchaseOrdersBreadcrumb,
      { label: 'New purchase order' },
    ];
  }

  if (pathname === '/procurement/purchase-orders/convert') {
    return [
      workspaceBreadcrumb,
      procurementBreadcrumb,
      purchaseOrdersBreadcrumb,
      { label: 'Convert request' },
    ];
  }

  if (/^\/procurement\/purchase-orders\/[^/]+\/edit$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      procurementBreadcrumb,
      purchaseOrdersBreadcrumb,
      { label: 'Edit purchase order' },
    ];
  }

  if (/^\/procurement\/purchase-orders\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      procurementBreadcrumb,
      purchaseOrdersBreadcrumb,
      { label: 'Purchase order details' },
    ];
  }

  if (pathname === '/finance/ap/bills') {
    return [workspaceBreadcrumb, financeBreadcrumb, { label: 'Vendor bills' }];
  }

  if (/^\/finance\/ap\/bills\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      financeBreadcrumb,
      { label: 'Vendor bills', target: { to: '/finance/ap/bills' } },
      { label: 'Bill details' },
    ];
  }

  if (pathname === '/finance/accounts') {
    return [workspaceBreadcrumb, financeBreadcrumb, { label: 'Accounts' }];
  }

  if (pathname === '/finance/accounts/new') {
    return [workspaceBreadcrumb, financeBreadcrumb, accountsBreadcrumb, { label: 'New account' }];
  }

  if (/^\/finance\/accounts\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      financeBreadcrumb,
      accountsBreadcrumb,
      { label: 'Account details' },
    ];
  }

  const variantMatch = pathname.match(/^\/inventory\/item\/([^/]+)\/variant\/[^/]+$/);
  if (variantMatch) {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      variantsBreadcrumb,
      {
        label: 'Product',
        target: {
          to: '/inventory/item/$uuid',
          params: { uuid: decodeURIComponent(variantMatch[1]) },
        },
      },
      { label: 'Variant' },
    ];
  }

  if (/^\/inventory\/item\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      inventoryBreadcrumb,
      productsBreadcrumb,
      { label: 'Product details' },
    ];
  }

  if (pathname === '/finance/tax/groups') {
    return [workspaceBreadcrumb, financeBreadcrumb, { label: 'Tax groups' }];
  }

  if (pathname === '/finance/tax/groups/new') {
    return [
      workspaceBreadcrumb,
      financeBreadcrumb,
      taxGroupsBreadcrumb,
      { label: 'New tax group' },
    ];
  }

  if (/^\/finance\/tax\/groups\/[^/]+$/.test(pathname)) {
    return [
      workspaceBreadcrumb,
      financeBreadcrumb,
      taxGroupsBreadcrumb,
      { label: 'Tax group details' },
    ];
  }

  if (pathname === '/finance/tax/rates') {
    return [workspaceBreadcrumb, financeBreadcrumb, { label: 'Tax rates' }];
  }

  if (pathname === '/finance/tax/rates/new') {
    return [workspaceBreadcrumb, financeBreadcrumb, taxRatesBreadcrumb, { label: 'New tax rate' }];
  }

  const lastSegment = pathname.split('/').filter(Boolean).at(-1);
  return [workspaceBreadcrumb, { label: lastSegment ? formatRouteLabel(lastSegment) : 'Overview' }];
}
