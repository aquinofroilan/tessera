import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Analytics01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  Briefcase01Icon,
  Building01Icon,
  Building03Icon,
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
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useOrganizationSettings } from '@/src/features/organization/api/settings';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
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
}>;

const isRouteWithin = (pathname: string, route: string) =>
  pathname === route || pathname.startsWith(`${route}/`);

const moduleNavigation: readonly NavigationModule[] = [
  { label: 'Overview', icon: <DashboardSquare01Icon size={18} />, to: '/dashboard' },
  { label: 'Assets / Fixed Assets', icon: <Building01Icon size={18} /> },
  { label: 'Authentication & Users', icon: <SecurityCheckIcon size={18} /> },
  { label: 'CRM', icon: <UserGroupIcon size={18} /> },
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
    ],
  },
  { label: 'Human Resources', icon: <UserShield01Icon size={18} /> },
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
      { label: 'Reports', icon: <Analytics01Icon size={17} />, to: '/inventory/reports' },
    ],
  },
  { label: 'Manufacturing', icon: <ToolsIcon size={18} /> },
  { label: 'Notifications', icon: <Notification01Icon size={18} /> },
  {
    label: 'Organization Management',
    icon: <Building03Icon size={18} />,
    section: '/organization',
    links: [
      {
        label: 'Organization settings',
        icon: <Settings01Icon size={17} />,
        to: '/organization/settings',
      },
      {
        label: 'Users and invitations',
        icon: <UserGroupIcon size={17} />,
        to: '/organization/users',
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
        label: 'Purchase orders',
        icon: <ShoppingCart01Icon size={17} />,
        to: '/procurement/purchase-orders',
      },
    ],
  },
  { label: 'Projects', icon: <Briefcase01Icon size={18} /> },
  { label: 'Reporting', icon: <Analytics01Icon size={18} /> },
  { label: 'Sales', icon: <Chart01Icon size={18} /> },
  { label: 'Workflow', icon: <WorkflowSquare01Icon size={18} /> },
];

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
    <div className="grid gap-0.5">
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
  const { data: sessionUser } = useUser();
  const { data: permissions } = usePermissions();
  const { organization, canRead } = useOrganizationSettings();
  const workspace = organization?.name ?? 'Current workspace';
  const visibleModules = moduleNavigation.filter(
    (item) => item.label !== 'Organization Management' || canRead,
  );

  const [selectedView, setSelectedView] = useState<{ pathname: string; section: string | null }>();
  const navigationRef = useRef<HTMLElement>(null);
  const routeSection = visibleModules.find(
    (item) => item.section && isRouteWithin(pathname, item.section),
  )?.section;
  const section = selectedView?.pathname === pathname ? selectedView.section : routeSection;
  const currentModule = visibleModules.find((item) => item.section && item.section === section);

  useEffect(() => {
    if (selectedView?.pathname === pathname) navigationRef.current?.focus();
  }, [pathname, selectedView]);

  useEffect(() => {
    if (sessionUser && localStorage.getItem('tessera_token')) setUser(sessionUser);
  }, [sessionUser, setUser]);

  const displayName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Your account';
  const initials = user
    ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()
    : 'TA';
  const handleNavigate = (to?: NavigationLink['to']) => {
    onClose?.();
    if (to) void navigate({ to });
  };

  const handleLogout = () => {
    logout();
    navigate({ to: '/auth/signin', replace: true });
  };

  return (
    <div className="flex h-full min-h-0 flex-col p-3.5">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="pill-ghost"
            size="nav"
            className="mb-[18px] flex w-full items-center justify-start rounded-[10px] border border-(--rule) bg-(--paper) text-left transition-colors duration-150 hover:border-(--muted-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
            aria-label="Choose workspace"
          >
            <span
              className="font-display grid size-7 shrink-0 place-items-center rounded-[7px] bg-(--accent) text-sm font-medium text-(--paper) italic"
              aria-hidden="true"
            >
              {workspace.charAt(0)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <strong className="truncate text-[13px] font-medium tracking-[-0.005em]">
                {workspace}
              </strong>
              <small className="truncate font-mono text-[10px] tracking-[0.03em] text-(--muted)">
                {organization?.orgSlug ?? 'Workspace'}
              </small>
            </span>
            <ArrowDown01Icon className="shrink-0 text-(--muted)" size={16} aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" className="w-[232px]">
          <DropdownMenuLabel>Current workspace</DropdownMenuLabel>
          <DropdownMenuItem disabled className="cursor-default opacity-100 focus:bg-transparent">
            <span
              className="font-display grid size-7 shrink-0 place-items-center rounded-[7px] bg-(--accent) text-sm font-medium text-(--paper) italic"
              aria-hidden="true"
            >
              {workspace.charAt(0)}
            </span>
            <span className="flex min-w-0 flex-col">
              <strong className="truncate text-[13px] font-medium">{workspace}</strong>
              <small className="truncate text-[11px] text-(--muted)">{organization?.orgSlug}</small>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <nav
        key={currentModule?.section ?? 'modules'}
        ref={navigationRef}
        tabIndex={-1}
        aria-label={currentModule?.label ?? 'Workspace navigation'}
        className="min-h-0 flex-1 space-y-[18px] overflow-y-auto"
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
            <div className="grid gap-0.5">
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

            <div className="grid gap-0.5">
              <p className="px-2.5 pb-1.5 font-mono text-[10px] tracking-[0.14em] text-(--muted) uppercase">
                Account
              </p>
              <DashboardNavItem
                label="Settings"
                icon={<Settings01Icon size={18} />}
                onClick={onClose}
              />
              <DashboardNavItem
                label="Help center"
                icon={<HelpCircleIcon size={18} />}
                onClick={onClose}
              />
            </div>
          </>
        )}
      </nav>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="pill-ghost"
            size="nav"
            className="flex w-full items-center justify-start rounded-[10px] border border-(--rule) bg-(--paper) text-left transition-colors duration-150 hover:border-(--muted-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
            aria-label={`Account menu for ${displayName}`}
          >
            <span
              className="font-display grid size-8 shrink-0 place-items-center rounded-full bg-linear-to-br from-(--plum) to-(--accent) text-[13px] font-medium text-(--paper) shadow-[inset_0_0_0_2px_rgb(255_255_255_/_20%)]"
              aria-hidden="true"
            >
              {initials}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <strong className="truncate text-[13px] font-medium tracking-[-0.003em]">
                {displayName}
              </strong>
              <small className="truncate text-[11px] text-(--muted)">
                {user?.role ?? 'Workspace member'}
              </small>
            </span>
            <ArrowDown01Icon className="shrink-0 text-(--muted)" size={16} aria-hidden="true" />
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
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
            <Logout01Icon size={16} aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
