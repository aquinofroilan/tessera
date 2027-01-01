import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Analytics01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  Briefcase01Icon,
  Building01Icon,
  Building03Icon,
  CalendarClock,
  Chart01Icon,
  CloudServerIcon,
  DashboardSquare01Icon,
  HelpCircleIcon,
  Logout01Icon,
  Notification01Icon,
  PackageIcon,
  SecurityCheckIcon,
  Settings01Icon,
  ShoppingCart01Icon,
  ToolsIcon,
  Tag,
  UserGroupIcon,
  UserShield01Icon,
  Wallet01Icon,
  WorkflowSquare01Icon,
} from '@/components/ui/hugeicons';
import { useNavigate, useRouterState, type NavigateOptions } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useUser } from '@/src/features/auth/api/getUser';
import { useSessionChangePending, useSignOut } from '@/src/features/auth/api/accountSession';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { getSessionToken, useAuthStore } from '@/src/features/auth/stores/authStore';
import { getApiErrorStatus } from '@/src/lib/api-error';
import { Spinner } from '@/components/ui/spinner';
import { DashboardNavItem } from './DashboardNavItem';

type NavigationLink = Readonly<{
  label: string;
  icon: ReactNode;
  to: NonNullable<NavigateOptions['to']>;
  matches?: (pathname: string) => boolean;
  permission?: string;
}>;

type NavigationModule = Readonly<{
  label: string;
  icon: ReactNode;
  to?: NavigationLink['to'];
  section?: string;
  links?: readonly NavigationLink[];
  permission?: string;
}>;

const isRouteWithin = (pathname: string, route: string) =>
  pathname === route || pathname.startsWith(`${route}/`);

const moduleNavigation: readonly NavigationModule[] = [
  { label: 'Overview', icon: <DashboardSquare01Icon size={18} />, to: '/dashboard' },
  {
    label: 'Assets / Fixed Assets',
    icon: <Building01Icon size={18} />,
    section: '/assets',
    permission: 'assets:read',
    links: [
      {
        label: 'Asset register',
        icon: <Building01Icon size={17} />,
        to: '/assets',
        matches: (path) =>
          isRouteWithin(path, '/assets') &&
          !isRouteWithin(path, '/assets/categories') &&
          !isRouteWithin(path, '/assets/depreciation-runs'),
      },
      { label: 'Categories', icon: <Tag size={17} />, to: '/assets/categories' },
      {
        label: 'Depreciation runs',
        icon: <CalendarClock size={17} />,
        to: '/assets/depreciation-runs',
      },
    ],
  },
  { label: 'Authentication & Users', icon: <SecurityCheckIcon size={18} /> },
  {
    label: 'CRM',
    icon: <UserGroupIcon size={18} />,
    section: '/crm',
    links: [
      {
        label: 'Overview',
        icon: <DashboardSquare01Icon size={17} />,
        to: '/crm',
        matches: (path) => path === '/crm',
      },
      {
        label: 'Customers',
        icon: <Building01Icon size={17} />,
        to: '/crm/customers',
        permission: 'ar:read',
      },
      {
        label: 'Leads',
        icon: <UserGroupIcon size={17} />,
        to: '/crm/leads',
        permission: 'crm:read',
      },
      {
        label: 'Contacts',
        icon: <UserGroupIcon size={17} />,
        to: '/crm/contacts',
        permission: 'crm:read',
      },
      {
        label: 'Opportunities',
        icon: <Chart01Icon size={17} />,
        to: '/crm/opportunities',
        permission: 'crm:read',
      },
      {
        label: 'Sales pipeline',
        icon: <WorkflowSquare01Icon size={17} />,
        to: '/crm/pipeline',
        permission: 'crm:read',
      },
      {
        label: 'Pipeline stages',
        icon: <WorkflowSquare01Icon size={17} />,
        to: '/crm/pipeline-stages',
        permission: 'crm:read',
      },
      {
        label: 'Lead sources',
        icon: <Tag size={17} />,
        to: '/crm/lead-sources',
        permission: 'crm:read',
      },
      {
        label: 'Sales reps',
        icon: <UserGroupIcon size={17} />,
        to: '/crm/sales-reps',
        permission: 'user:read',
      },
    ],
  },
  {
    label: 'Finance & Accounting',
    icon: <Wallet01Icon size={18} />,
    section: '/finance',
    links: [
      {
        label: 'Overview',
        icon: <DashboardSquare01Icon size={17} />,
        to: '/finance',
        matches: (path) => path === '/finance',
      },
      { label: 'Accounts', icon: <Wallet01Icon size={17} />, to: '/finance/accounts' },
      {
        label: 'Vendor bills',
        icon: <Wallet01Icon size={17} />,
        to: '/finance/ap/bills',
        permission: 'ap:read',
      },
      { label: 'Tax groups', icon: <Tag size={17} />, to: '/finance/tax/groups' },
      { label: 'Tax rates', icon: <Tag size={17} />, to: '/finance/tax/rates' },
      {
        label: 'Bank reconciliation',
        icon: <Wallet01Icon size={17} />,
        to: '/finance/banking/reconciliation',
        permission: 'bank:read',
      },
    ],
  },
  {
    label: 'Human Resources',
    icon: <UserShield01Icon size={18} />,
    section: '/hr',
    links: [
      {
        label: 'Overview',
        icon: <DashboardSquare01Icon size={17} />,
        to: '/hr',
        matches: (path) => path === '/hr',
      },
      { label: 'Employees', icon: <UserGroupIcon size={17} />, to: '/hr/employees' },
      {
        label: 'Departments',
        icon: <Building01Icon size={17} />,
        to: '/hr/departments',
        matches: (path) =>
          isRouteWithin(path, '/hr/departments') && path !== '/hr/departments/org-chart',
        permission: 'hr:read',
      },
      {
        label: 'Org chart',
        icon: <UserGroupIcon size={17} />,
        to: '/hr/departments/org-chart',
        permission: 'hr:read',
      },
      { label: 'My profile', icon: <UserShield01Icon size={17} />, to: '/hr/me' },
      {
        label: 'Attendance',
        icon: <CalendarClock size={17} />,
        to: '/hr/attendance',
        permission: 'hr:read',
      },
    ],
  },
  {
    label: 'Inventory',
    icon: <PackageIcon size={18} />,
    section: '/inventory',
    links: [
      {
        label: 'Overview',
        icon: <DashboardSquare01Icon size={17} />,
        to: '/inventory',
        matches: (path) => path === '/inventory',
      },
      {
        label: 'Products',
        icon: <PackageIcon size={17} />,
        to: '/inventory/products',
        matches: (path) =>
          isRouteWithin(path, '/inventory/products') ||
          (path.startsWith('/inventory/item/') && !path.includes('/variant/')),
      },
      {
        label: 'Product variants',
        icon: <PackageIcon size={17} />,
        to: '/inventory/variants',
        matches: (path) =>
          isRouteWithin(path, '/inventory/variants') ||
          (path.startsWith('/inventory/item/') && path.includes('/variant/')),
      },
      {
        label: 'Product categories',
        icon: <Tag size={17} />,
        to: '/inventory/settings/product-categories',
      },
      { label: 'Units of measure', icon: <Tag size={17} />, to: '/inventory/settings/uoms' },
      { label: 'Warehouses', icon: <Building01Icon size={17} />, to: '/inventory/warehouses' },
      { label: 'Reorder rules', icon: <Tag size={17} />, to: '/inventory/reorder-rules' },
      { label: 'Inventory counts', icon: <PackageIcon size={17} />, to: '/inventory/counts' },
      {
        label: 'Stock movements',
        icon: <PackageIcon size={17} />,
        to: '/inventory/stock-movements',
      },
      {
        label: 'Serials and holds',
        icon: <PackageIcon size={17} />,
        to: '/inventory/serials-and-holds',
      },
      { label: 'Reports', icon: <Analytics01Icon size={17} />, to: '/inventory/reports' },
    ],
  },
  { label: 'Manufacturing', icon: <ToolsIcon size={18} /> },
  { label: 'Notifications', icon: <Notification01Icon size={18} />, to: '/notifications' },
  {
    label: 'Organization Management',
    icon: <Building03Icon size={18} />,
    section: '/organization',
    links: [
      {
        label: 'Organization settings',
        icon: <Settings01Icon size={17} />,
        to: '/organization/settings',
        permission: 'organization:read',
      },
      {
        label: 'Members',
        icon: <UserGroupIcon size={17} />,
        to: '/organization/users',
        permission: 'user:read',
      },
      {
        label: 'Pending invitations',
        icon: <UserGroupIcon size={17} />,
        to: '/organization/invitations',
        matches: (path) => path === '/organization/invitations',
        permission: 'invitation:read',
      },
      {
        label: 'Accepted invitations',
        icon: <UserGroupIcon size={17} />,
        to: '/organization/invitations/accepted',
        permission: 'invitation:read',
      },
    ],
  },
  { label: 'Platform Services', icon: <CloudServerIcon size={18} /> },
  {
    label: 'Procurement',
    icon: <ShoppingCart01Icon size={18} />,
    section: '/procurement',
    links: [
      { label: 'Vendors', icon: <UserGroupIcon size={17} />, to: '/procurement/vendors' },
      {
        label: 'Vendor performance',
        icon: <Chart01Icon size={17} />,
        to: '/procurement/vendor-performance',
      },
      {
        label: 'Purchase orders',
        icon: <ShoppingCart01Icon size={17} />,
        to: '/procurement/purchase-orders',
      },
      {
        label: 'Purchase requests',
        icon: <PackageIcon size={17} />,
        to: '/procurement/purchase-requests',
      },
    ],
  },
  { label: 'Projects', icon: <Briefcase01Icon size={18} /> },
  { label: 'Reporting', icon: <Analytics01Icon size={18} /> },
  { label: 'Sales', icon: <Chart01Icon size={18} /> },
  { label: 'Workflow', icon: <WorkflowSquare01Icon size={18} /> },
];

const accountSettings = {
  label: 'Settings',
  icon: <Settings01Icon size={18} />,
  section: '/account/settings',
  links: [
    {
      label: 'Profile and password',
      icon: <UserShield01Icon size={17} />,
      to: '/account/settings',
      matches: (pathname) => pathname === '/account/settings',
    },
    {
      label: 'Active sessions',
      icon: <SecurityCheckIcon size={17} />,
      to: '/account/settings/sessions',
    },
    {
      label: 'Notification preferences',
      icon: <Notification01Icon size={17} />,
      to: '/settings/notifications',
    },
  ],
} satisfies NavigationModule;

function DashboardSectionNavigation({
  links,
  pathname,
  permissions,
  onNavigate,
}: Readonly<{
  links: readonly NavigationLink[];
  pathname: string;
  permissions: readonly string[];
  onNavigate: (to: NavigationLink['to']) => void;
}>) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
      {links
        .filter((link) => !link.permission || permissions.includes(link.permission))
        .map((link) => {
          const active = link.matches?.(pathname) ?? isRouteWithin(pathname, link.to);
          const ariaCurrent = pathname === link.to ? 'page' : 'location';
          return (
            <DashboardNavItem
              key={link.to}
              label={link.label}
              icon={link.icon}
              active={active}
              ariaCurrent={active ? ariaCurrent : undefined}
              onClick={() => onNavigate(link.to)}
            />
          );
        })}
    </div>
  );
}

export const DashboardSidebar = ({ onClose }: Readonly<{ onClose?: () => void }>) => {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, setUser, logout } = useAuthStore();
  const signOut = useSignOut();
  const sessionChanging = useSessionChangePending();
  const { data: sessionUser } = useUser();
  const { data: permissions, isSuccess: permissionsLoaded } = usePermissions();
  const canBrowseOrganization =
    permissionsLoaded &&
    !!permissions.organizationId &&
    ['organization:read', 'user:read', 'invitation:read'].some((permission) =>
      permissions.permissions.includes(permission),
    );
  const visibleModules = moduleNavigation.filter(
    (item) =>
      (item.label !== 'Organization Management' || canBrowseOrganization) &&
      (!item.permission ||
        (permissions?.organizationId && permissions.permissions.includes(item.permission))),
  );

  const [selectedView, setSelectedView] = useState<{ pathname: string; section: string | null }>();
  const navigationRef = useRef<HTMLElement>(null);
  const sections = [...visibleModules, accountSettings];
  const routeSection =
    pathname === '/settings/notifications'
      ? accountSettings.section
      : sections.find((item) => item.section && isRouteWithin(pathname, item.section))?.section;
  const section = selectedView?.pathname === pathname ? selectedView.section : routeSection;
  const currentModule = sections.find((item) => item.section && item.section === section);
  const navigationDirection = currentModule ? 'forward' : 'back';

  useEffect(() => {
    if (selectedView?.pathname === pathname) navigationRef.current?.focus({ preventScroll: true });
  }, [pathname, selectedView]);

  useEffect(() => {
    if (sessionUser && getSessionToken()) setUser(sessionUser);
  }, [sessionUser, setUser]);

  const displayName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Your account';
  const initials = user
    ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()
    : 'TA';
  const handleNavigate = (to?: NavigationLink['to']) => {
    onClose?.();
    if (to) void navigate({ to });
  };

  const handleLogout = async () => {
    if (sessionChanging || signOut.isPending) return;
    const { sessionVersion } = useAuthStore.getState();
    try {
      await signOut.mutateAsync();
    } catch (error) {
      if (
        useAuthStore.getState().sessionVersion === sessionVersion &&
        getApiErrorStatus(error) !== 401
      ) {
        toast.warning(
          'Signed out on this device. The server could not confirm session revocation.',
        );
      }
    }
    if (useAuthStore.getState().sessionVersion !== sessionVersion) return;
    logout();
    void navigate({ to: '/auth/signin', replace: true });
  };

  return (
    <div className="flex h-full min-h-0 flex-col p-3.5">
      <nav
        key={currentModule?.section ?? 'modules'}
        ref={navigationRef}
        tabIndex={-1}
        aria-label={currentModule?.label ?? 'Workspace navigation'}
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
      >
        <div
          data-direction={selectedView?.pathname === pathname ? navigationDirection : undefined}
          className="motion-safe:data-[direction]:animate-in motion-safe:data-[direction]:fade-in-40 motion-safe:data-[direction=forward]:slide-in-from-right-3 motion-safe:data-[direction=back]:slide-in-from-left-3 space-y-[18px] duration-180 ease-out"
        >
          {currentModule?.links ? (
            <div className="grid gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Button
                  type="button"
                  variant="pill-ghost"
                  size="icon-sm"
                  aria-label="Back to all modules"
                  onClick={() => setSelectedView({ pathname, section: null })}
                >
                  <ArrowLeft01Icon size={16} aria-hidden="true" />
                </Button>
                <h2 className="min-w-0 text-sm font-medium">{currentModule.label}</h2>
              </div>
              <DashboardSectionNavigation
                links={currentModule.links}
                pathname={pathname}
                permissions={permissions?.permissions ?? []}
                onNavigate={handleNavigate}
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
                <p className="px-2.5 pb-1.5 font-mono text-[10px] tracking-[0.14em] text-(--muted) uppercase">
                  Modules
                </p>
                {visibleModules.map((item) => {
                  const section = item.section;
                  return (
                    <DashboardNavItem
                      key={item.label}
                      label={item.label}
                      icon={item.icon}
                      active={item.to === pathname}
                      opensModule={!!section}
                      onClick={() => {
                        if (section) setSelectedView({ pathname, section });
                        else handleNavigate(item.to);
                      }}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
                <p className="px-2.5 pb-1.5 font-mono text-[10px] tracking-[0.14em] text-(--muted) uppercase">
                  Account
                </p>
                <DashboardNavItem
                  label={accountSettings.label}
                  icon={accountSettings.icon}
                  opensModule
                  onClick={() => setSelectedView({ pathname, section: accountSettings.section })}
                />
                <DashboardNavItem
                  label="Help center"
                  icon={<HelpCircleIcon size={18} />}
                  onClick={onClose}
                />
              </div>
            </>
          )}
        </div>
      </nav>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="pill-ghost"
            size="nav"
            className="flex w-full items-center justify-start rounded-[10px] border border-(--rule) bg-(--paper) text-left transition-colors duration-150 hover:border-(--muted-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
            aria-label={`Account menu for ${displayName}`}
            disabled={sessionChanging}
          >
            <Avatar
              className="font-display size-8 bg-linear-to-br from-(--plum) to-(--accent) text-[13px] font-medium text-(--paper) shadow-[inset_0_0_0_2px_rgb(255_255_255_/_20%)]"
              aria-hidden="true"
            >
              <AvatarFallback className="bg-transparent text-[13px] text-inherit">
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col">
              <strong className="truncate text-[13px] font-medium tracking-[-0.003em]">
                {displayName}
              </strong>
              <small className="truncate text-[11px] text-(--muted)">
                {user?.role ?? 'Workspace member'}
              </small>
            </span>
            {signOut.isPending ? (
              <Spinner aria-label="Signing out" />
            ) : (
              <ArrowDown01Icon className="shrink-0 text-(--muted)" size={16} aria-hidden="true" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" className="w-[232px]">
          <DropdownMenuLabel className="tracking-normal normal-case">
            <span className="block truncate text-[13px] font-medium text-(--ink)">
              {displayName}
            </span>
            {user?.email ? (
              <span className="mt-0.5 block truncate text-[11px] tracking-normal text-(--muted) normal-case">
                {user.email}
              </span>
            ) : null}
          </DropdownMenuLabel>
          <DropdownMenuItem onSelect={() => handleNavigate('/account/settings/sessions')}>
            <SecurityCheckIcon size={16} aria-hidden="true" />
            Active sessions
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => handleNavigate('/account/settings')}>
            <Settings01Icon size={16} aria-hidden="true" />
            Account settings
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={sessionChanging}
            onSelect={() => void handleLogout()}
          >
            <Logout01Icon size={16} aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
