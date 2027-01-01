import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  redirect,
} from '@tanstack/react-router';
import { z } from 'zod';
import { ProtectedRoute } from '@/src/components/router/ProtectedRoute';
import { Spinner } from '@/components/ui/spinner';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { loginRoute } from '@/src/features/auth/routes/login';
import { signupRoute } from '@/src/features/auth/routes/signup';
import { forgotPasswordRoute } from '@/src/features/auth/routes/forgotPassword';
import { resetPasswordRoute } from '@/src/features/auth/routes/resetPassword';
import { magicLinkRoute } from '@/src/features/auth/routes/magicLink';
import { invitationRoute } from '@/src/features/auth/routes/invitation';
import type { WarehouseSearchParams } from '@/src/features/inventory/types/warehouses';
import { clearPendingRequestToasts } from '@/src/lib/axios';

const DashboardPage = lazyRouteComponent(
  () => import('@/src/features/dashboard/pages/DashboardPage'),
  'DashboardPage',
);
const LandingPage = lazyRouteComponent(
  () => import('@/src/features/landing/pages/LandingPage'),
  'LandingPage',
);
const InventoryPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/InventoryPage'),
  'InventoryPage',
);
const InventoryVariantsPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/InventoryVariantsPage'),
  'InventoryVariantsPage',
);
const StockMovementsPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/StockMovementsPage'),
  'StockMovementsPage',
);
const ProductsPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/ProductsPage'),
  'ProductsPage',
);
const ProductDetailPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/ProductDetailPage'),
  'ProductDetailPage',
);
const ProductVariantDetailPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/ProductVariantDetailPage'),
  'ProductVariantDetailPage',
);
const ProductCategorySettingsPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/ProductCategorySettingsPage'),
  'ProductCategorySettingsPage',
);
const UnitOfMeasureDetailPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/UnitOfMeasureDetailPage'),
  'UnitOfMeasureDetailPage',
);
const UnitOfMeasureSettingsPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/UnitOfMeasureSettingsPage'),
  'UnitOfMeasureSettingsPage',
);
const WarehousesPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/WarehousesPage'),
  'WarehousesPage',
);
const WarehouseDetailPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/WarehouseDetailPage'),
  'WarehouseDetailPage',
);
const ReorderRulesPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/ReorderRulesPage'),
  'ReorderRulesPage',
);
const ReorderRuleDetailPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/ReorderRuleDetailPage'),
  'ReorderRuleDetailPage',
);
const CountSessionsPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/CountSessionsPage'),
  'CountSessionsPage',
);
const CountSessionDetailPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/CountSessionDetailPage'),
  'CountSessionDetailPage',
);
const InventoryReportsPage = lazyRouteComponent(
  () => import('@/src/features/inventory/pages/InventoryReportsPage'),
  'InventoryReportsPage',
);
const FinanceHomePage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/FinanceHomePage'),
  'FinanceHomePage',
);
const AccountsSettingsPage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/AccountsSettingsPage'),
  'AccountsSettingsPage',
);
const VendorBillsPage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/VendorBillsPage'),
  'VendorBillsPage',
);
const VendorBillDetailPage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/VendorBillDetailPage'),
  'VendorBillDetailPage',
);
const AccountDetailPage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/AccountDetailPage'),
  'AccountDetailPage',
);
const TaxGroupSettingsPage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/TaxGroupSettingsPage'),
  'TaxGroupSettingsPage',
);
const TaxGroupDetailPage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/TaxGroupDetailPage'),
  'TaxGroupDetailPage',
);
const TaxRatesSettingsPage = lazyRouteComponent(
  () => import('@/src/features/finance/pages/TaxRatesSettingsPage'),
  'TaxRatesSettingsPage',
);
const VendorsPage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/VendorsPage'),
  'VendorsPage',
);
const VendorDetailPage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/VendorDetailPage'),
  'VendorDetailPage',
);
const VendorEditPage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/VendorEditPage'),
  'VendorEditPage',
);
const PurchaseOrdersPage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/PurchaseOrdersPage'),
  'PurchaseOrdersPage',
);
const PurchaseOrderConvertPage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/PurchaseOrderConvertPage'),
  'PurchaseOrderConvertPage',
);
const PurchaseOrderDetailPage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/PurchaseOrderDetailPage'),
  'PurchaseOrderDetailPage',
);
const PurchaseOrderEditPage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/PurchaseOrderEditPage'),
  'PurchaseOrderEditPage',
);

// Root route acts as the main layout wrapper
export const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

// A protected layout route
export const protectedLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'protected',
  component: () => <ProtectedRoute />,
  pendingComponent: ProtectedRoutePending,
});

function ProtectedRoutePending() {
  return (
    <DashboardShell>
      <div
        className="flex items-center justify-center gap-2 p-12 text-sm text-(--muted)"
        aria-live="polite"
      >
        <Spinner className="size-4 text-(--accent)" aria-label="Loading..." />
        <span>Loading...</span>
      </div>
    </DashboardShell>
  );
}

// The dashboard/index route, which is protected
export const dashboardRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/dashboard',
  component: DashboardPage,
});

const accountSettingsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/account/settings',
  component: lazyRouteComponent(
    () => import('@/src/features/auth/pages/AccountSettingsPage'),
    'AccountSettingsPage',
  ),
});

const notificationPreferencesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/settings/notifications',
  component: lazyRouteComponent(
    () => import('@/src/features/notifications/pages/NotificationPreferencesPage'),
    'NotificationPreferencesPage',
  ),
});

const organizationSettingsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/organization/settings',
  component: lazyRouteComponent(
    () => import('@/src/features/organization/pages/OrganizationSettingsPage'),
    'OrganizationSettingsPage',
  ),
});

const activeSessionsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/account/settings/sessions',
  component: lazyRouteComponent(
    () => import('@/src/features/auth/pages/ActiveSessionsPage'),
    'ActiveSessionsPage',
  ),
});

const organizationMembersRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/organization/users',
  component: lazyRouteComponent(
    () => import('@/src/features/organization/pages/OrganizationMembersPage'),
    'OrganizationMembersPage',
  ),
});

const organizationInvitationsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/organization/invitations',
  component: lazyRouteComponent(
    () => import('@/src/features/organization/pages/OrganizationInvitationsPage'),
    'OrganizationInvitationsPage',
  ),
});

const organizationAcceptedInvitationsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/organization/invitations/accepted',
  component: lazyRouteComponent(
    () => import('@/src/features/organization/pages/OrganizationInvitationsPage'),
    'OrganizationAcceptedInvitationsPage',
  ),
});

const financeHomeRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance',
  component: FinanceHomePage,
});

const hrMeRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/hr/me',
  component: lazyRouteComponent(() => import('@/src/features/hr/pages/HrMePage'), 'HrMePage'),
});

const hrHomeRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/hr',
  component: lazyRouteComponent(() => import('@/src/features/hr/pages/HrHomePage'), 'HrHomePage'),
});

const departmentsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/hr/departments',
  component: lazyRouteComponent(
    () => import('@/src/features/hr/pages/DepartmentPages'),
    'DepartmentsPage',
  ),
});

const departmentChartRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/hr/departments/org-chart',
  component: lazyRouteComponent(
    () => import('@/src/features/hr/pages/DepartmentPages'),
    'DepartmentChartPage',
  ),
});

const attendanceRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/hr/attendance',
  component: lazyRouteComponent(
    () => import('@/src/features/hr/pages/AttendancePage'),
    'AttendancePage',
  ),
});

const AttendanceDetailPage = lazyRouteComponent(
  () => import('@/src/features/hr/pages/AttendanceDetailPage'),
  'AttendanceDetailPage',
);
const attendanceDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/hr/attendance/$attendanceId',
  component: () => {
    const { attendanceId } = attendanceDetailRoute.useParams();
    return <AttendanceDetailPage attendanceId={attendanceId} />;
  },
});

const employeesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/hr/employees',
  component: lazyRouteComponent(
    () => import('@/src/features/hr/pages/EmployeesPage'),
    'EmployeesPage',
  ),
});

const crmHomeRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm',
  component: lazyRouteComponent(
    () => import('@/src/features/crm/pages/CrmHomePage'),
    'CrmHomePage',
  ),
});

const CrmRecordsPage = lazyRouteComponent(
  () => import('@/src/features/crm/pages/CrmRecordsPage'),
  'CrmRecordsPage',
);

const crmLeadsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/leads',
  component: () => <CrmRecordsPage kind="leads" />,
});

const crmOpportunitiesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/opportunities',
  validateSearch: (search: Record<string, unknown>): { opportunityId?: string } => ({
    opportunityId: typeof search.opportunityId === 'string' ? search.opportunityId : undefined,
  }),
  component: () => {
    const { opportunityId } = crmOpportunitiesRoute.useSearch();
    return (
      <CrmRecordsPage key={opportunityId} kind="opportunities" initialRecordId={opportunityId} />
    );
  },
});

const crmPipelineRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/pipeline',
  component: lazyRouteComponent(
    () => import('@/src/features/crm/pages/SalesPipelinePage'),
    'SalesPipelinePage',
  ),
});

const crmCustomersRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/customers',
  component: lazyRouteComponent(
    () => import('@/src/features/crm/pages/CustomersPage'),
    'CustomersPage',
  ),
});

const crmContactsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/contacts',
  component: lazyRouteComponent(
    () => import('@/src/features/crm/pages/ContactsPage'),
    'ContactsPage',
  ),
});

const crmSalesRepsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/sales-reps',
  component: lazyRouteComponent(
    () => import('@/src/features/crm/pages/SalesRepsPage'),
    'SalesRepsPage',
  ),
});

const crmLeadSourcesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/lead-sources',
  component: lazyRouteComponent(
    () => import('@/src/features/crm/pages/LeadSourcesPage'),
    'LeadSourcesPage',
  ),
});

const PipelineStagesPage = lazyRouteComponent(
  () => import('@/src/features/crm/pages/PipelineStagesPage'),
  'PipelineStagesPage',
);

const crmPipelineStagesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/crm/pipeline-stages',
  validateSearch: (search: Record<string, unknown>): { pipelineId?: string } => ({
    pipelineId: typeof search.pipelineId === 'string' ? search.pipelineId : undefined,
  }),
  component: () => {
    const { pipelineId } = crmPipelineStagesRoute.useSearch();
    return <PipelineStagesPage key={pipelineId} initialPipelineId={pipelineId} />;
  },
});

const bankReconciliationRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/banking/reconciliation',
  component: lazyRouteComponent(
    () => import('@/src/features/finance/pages/BankReconciliationPage'),
    'BankReconciliationPage',
  ),
});

const vendorBillsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/ap/bills',
  component: VendorBillsPage,
});

const vendorBillDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/ap/bills/$billId',
  component: VendorBillDetailRouteComponent,
});

function VendorBillDetailRouteComponent() {
  const { billId } = vendorBillDetailRoute.useParams();
  return <VendorBillDetailPage billId={billId} />;
}

const accountsSettingsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/accounts',
  component: AccountsSettingsPage,
});

const accountDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/accounts/$accountId',
  component: AccountDetailRouteComponent,
});

function AccountDetailRouteComponent() {
  const { accountId } = accountDetailRoute.useParams();
  return <AccountDetailPage accountId={accountId} />;
}

const VendorPerformancePage = lazyRouteComponent(
  () => import('@/src/features/procurement/pages/VendorPerformancePage'),
  'VendorPerformancePage',
);

const vendorPerformanceRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/vendor-performance',
  validateSearch: z.object({ vendorId: z.uuid().optional().catch(undefined) }),
  component: VendorPerformanceRouteComponent,
});

function VendorPerformanceRouteComponent() {
  const { vendorId } = vendorPerformanceRoute.useSearch();
  const navigate = vendorPerformanceRoute.useNavigate();
  return (
    <VendorPerformancePage
      vendorId={vendorId}
      onSelectVendor={(id) => void navigate({ search: { vendorId: id } })}
    />
  );
}

const vendorsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/vendors',
  component: VendorsPage,
});

const vendorDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/vendors/$vendorId',
  component: VendorDetailRouteComponent,
});

function VendorDetailRouteComponent() {
  const { vendorId } = vendorDetailRoute.useParams();
  return <VendorDetailPage vendorId={vendorId} />;
}

const vendorEditRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/vendors/$vendorId/edit',
  component: VendorEditRouteComponent,
});

function VendorEditRouteComponent() {
  const { vendorId } = vendorEditRoute.useParams();
  return <VendorEditPage vendorId={vendorId} />;
}

const assetsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/assets',
  component: lazyRouteComponent(
    () => import('@/src/features/assets/pages/AssetPages'),
    'AssetsPage',
  ),
});

const assetDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/assets/$assetId',
  component: lazyRouteComponent(
    () => import('@/src/features/assets/pages/AssetPages'),
    'AssetDetailPage',
  ),
});

const depreciationRunsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/assets/depreciation-runs',
  validateSearch: (search: Record<string, unknown>): { runId?: string } => ({
    runId: typeof search.runId === 'string' && search.runId.trim() ? search.runId : undefined,
  }),
  component: lazyRouteComponent(
    () => import('@/src/features/assets/pages/DepreciationRunPages'),
    'DepreciationRunsPage',
  ),
});

const depreciationRunCreateRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/assets/depreciation-runs/new',
  component: lazyRouteComponent(
    () => import('@/src/features/assets/pages/DepreciationRunPages'),
    'DepreciationRunCreatePage',
  ),
});

const assetCategoriesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/assets/categories',
  component: lazyRouteComponent(
    () => import('@/src/features/assets/pages/AssetPages'),
    'AssetCategoriesPage',
  ),
});

const assetCategoryDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/assets/categories/$categoryId',
  component: lazyRouteComponent(
    () => import('@/src/features/assets/pages/AssetPages'),
    'AssetCategoryDetailPage',
  ),
});

const purchaseRequestsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/purchase-requests',
  component: lazyRouteComponent(
    () => import('@/src/features/procurement/pages/PurchaseRequestsPage'),
    'PurchaseRequestsPage',
  ),
});

const purchaseRequestCreateRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/purchase-requests/new',
  component: lazyRouteComponent(
    () => import('@/src/features/procurement/pages/PurchaseRequestCreatePage'),
    'PurchaseRequestCreatePage',
  ),
});

const purchaseRequestDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/purchase-requests/$requestId',
  component: lazyRouteComponent(
    () => import('@/src/features/procurement/pages/PurchaseRequestDetailPage'),
    'PurchaseRequestDetailPage',
  ),
});

const purchaseOrdersRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/purchase-orders',
  component: PurchaseOrdersPage,
});

const purchaseOrderConvertRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/purchase-orders/convert',
  component: PurchaseOrderConvertPage,
});

const purchaseOrderDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/purchase-orders/$purchaseOrderId',
  component: PurchaseOrderDetailRouteComponent,
});

const purchaseOrderEditRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/procurement/purchase-orders/$purchaseOrderId/edit',
  component: PurchaseOrderEditRouteComponent,
});

function PurchaseOrderDetailRouteComponent() {
  const { purchaseOrderId } = purchaseOrderDetailRoute.useParams();
  return <PurchaseOrderDetailPage purchaseOrderId={purchaseOrderId} />;
}

function PurchaseOrderEditRouteComponent() {
  const { purchaseOrderId } = purchaseOrderEditRoute.useParams();
  return <PurchaseOrderEditPage purchaseOrderId={purchaseOrderId} />;
}

const productDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/item/$uuid',
  component: ProductDetailRouteComponent,
});

function ProductDetailRouteComponent() {
  const { uuid } = productDetailRoute.useParams();
  return <ProductDetailPage productId={uuid} />;
}

const productCategorySettingsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/settings/product-categories',
  component: ProductCategorySettingsPage,
});

const unitOfMeasureSettingsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/settings/uoms',
  component: UnitOfMeasureSettingsPage,
});

const unitOfMeasureDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/settings/uoms/$uomId',
  component: UnitOfMeasureDetailRouteComponent,
});

const warehouseDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/warehouses/$warehouseId',
  component: WarehouseDetailRouteComponent,
});

function WarehouseDetailRouteComponent() {
  const { warehouseId } = warehouseDetailRoute.useParams();
  return <WarehouseDetailPage warehouseId={warehouseId} />;
}

const reorderRulesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/reorder-rules',
  component: ReorderRulesPage,
});

const reorderRuleDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/reorder-rules/$ruleId',
  component: ReorderRuleDetailRouteComponent,
});

function ReorderRuleDetailRouteComponent() {
  const { ruleId } = reorderRuleDetailRoute.useParams();
  return <ReorderRuleDetailPage ruleId={ruleId} />;
}

const countsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/counts',
  component: CountSessionsPage,
});

const countDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/counts/$countId',
  component: CountSessionDetailRouteComponent,
});

function CountSessionDetailRouteComponent() {
  const { countId } = countDetailRoute.useParams();
  return <CountSessionDetailPage countId={countId} />;
}

const inventoryReportsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/reports',
  component: InventoryReportsPage,
});

function UnitOfMeasureDetailRouteComponent() {
  const { uomId } = unitOfMeasureDetailRoute.useParams();
  return <UnitOfMeasureDetailPage unitId={uomId} />;
}

const taxRatesSettingsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/tax/rates',
  component: TaxRatesSettingsPage,
});

const productVariantDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/item/$uuid/variant/$variantUuid',
  component: ProductVariantDetailRouteComponent,
});

const taxGroupSettingsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/tax/groups',
  component: TaxGroupSettingsPage,
});

const taxGroupDetailRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/finance/tax/groups/$groupId',
  component: TaxGroupDetailRouteComponent,
});

function TaxGroupDetailRouteComponent() {
  const { groupId } = taxGroupDetailRoute.useParams();
  return <TaxGroupDetailPage groupId={groupId} />;
}

function ProductVariantDetailRouteComponent() {
  const { uuid, variantUuid } = productVariantDetailRoute.useParams();
  return <ProductVariantDetailPage productId={uuid} variantId={variantUuid} />;
}

const inventorySearchSchema = z.object({
  search: z.string().optional().catch(undefined),
  categoryId: z.string().optional().catch(undefined),
  activeFilter: z.enum(['true', 'false']).optional().catch(undefined),
});

const warehouseSearchSchema = z.object({
  search: z.string().optional().catch(undefined),
  activeFilter: z.enum(['true', 'false']).optional().catch(undefined),
});

const inventoryRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory',
  component: InventoryPage,
});

const productsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/products',
  validateSearch: inventorySearchSchema,
  component: ProductsRouteComponent,
});

const inventoryVariantsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/variants',
  component: InventoryVariantsPage,
});

const inventoryTraceabilityRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/serials-and-holds',
  component: lazyRouteComponent(
    () => import('@/src/features/inventory/pages/InventoryTraceabilityPage'),
    'InventoryTraceabilityPage',
  ),
});

const stockMovementsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/stock-movements',
  component: StockMovementsPage,
});

const warehousesRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/inventory/warehouses',
  validateSearch: warehouseSearchSchema,
  component: WarehousesRouteComponent,
});

function WarehousesRouteComponent() {
  const search = warehousesRoute.useSearch();
  const navigate = warehousesRoute.useNavigate();

  return (
    <WarehousesPage
      searchParams={search}
      updateSearchParams={(updates: WarehouseSearchParams) =>
        navigate({
          replace: true,
          search: (previous) => ({ ...previous, ...updates }),
        })
      }
      clearSearchParams={() => navigate({ replace: true, search: {} })}
    />
  );
}

function ProductsRouteComponent() {
  const search = productsRoute.useSearch();
  const navigate = productsRoute.useNavigate();

  return (
    <ProductsPage
      searchParams={search}
      updateSearchParams={(updates) =>
        navigate({
          replace: true,
          search: (previous) => ({ ...previous, ...updates }),
        })
      }
      clearSearchParams={() => navigate({ replace: true, search: {} })}
    />
  );
}

const landingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/landing',
  component: LandingPage,
});

// Redirect root to dashboard
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/dashboard', replace: true });
  },
});

const notificationsRoute = createRoute({
  getParentRoute: () => protectedLayoutRoute,
  path: '/notifications',
  component: lazyRouteComponent(
    () => import('@/src/features/notifications/pages/NotificationsPage'),
    'NotificationsPage',
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  signupRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  magicLinkRoute,
  invitationRoute,
  landingRoute,
  protectedLayoutRoute.addChildren([
    dashboardRoute,
    notificationsRoute,
    hrHomeRoute,
    departmentsRoute,
    departmentChartRoute,
    hrMeRoute,
    attendanceRoute,
    attendanceDetailRoute,
    employeesRoute,
    crmHomeRoute,
    crmLeadsRoute,
    crmOpportunitiesRoute,
    crmPipelineRoute,
    crmPipelineStagesRoute,
    crmLeadSourcesRoute,
    crmSalesRepsRoute,
    crmCustomersRoute,
    crmContactsRoute,
    accountSettingsRoute,
    notificationPreferencesRoute,
    organizationSettingsRoute,
    organizationMembersRoute,
    activeSessionsRoute,
    organizationInvitationsRoute,
    organizationAcceptedInvitationsRoute,
    financeHomeRoute,
    accountsSettingsRoute,
    accountDetailRoute,
    vendorBillsRoute,
    bankReconciliationRoute,
    vendorBillDetailRoute,
    vendorsRoute,
    vendorPerformanceRoute,
    vendorDetailRoute,
    vendorEditRoute,
    purchaseOrdersRoute,
    assetsRoute,
    assetDetailRoute,
    assetCategoriesRoute,
    depreciationRunsRoute,
    depreciationRunCreateRoute,
    assetCategoryDetailRoute,
    purchaseRequestsRoute,
    purchaseRequestCreateRoute,
    purchaseRequestDetailRoute,
    purchaseOrderConvertRoute,
    purchaseOrderDetailRoute,
    purchaseOrderEditRoute,
    inventoryRoute,
    productsRoute,
    inventoryVariantsRoute,
    stockMovementsRoute,
    inventoryTraceabilityRoute,
    warehousesRoute,
    warehouseDetailRoute,
    reorderRulesRoute,
    reorderRuleDetailRoute,
    countsRoute,
    countDetailRoute,
    inventoryReportsRoute,
    productDetailRoute,
    productVariantDetailRoute,
    productCategorySettingsRoute,
    unitOfMeasureSettingsRoute,
    unitOfMeasureDetailRoute,
    taxGroupSettingsRoute,
    taxGroupDetailRoute,
    taxRatesSettingsRoute,
  ]),
]);

export const router = createRouter({ routeTree });
router.subscribe('onBeforeNavigate', clearPendingRequestToasts);

// Register router for full strict mode types
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
