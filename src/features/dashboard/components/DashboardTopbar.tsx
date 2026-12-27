import { Fragment } from 'react';
import { IconBell, IconMenu2, IconPlus, IconSearch } from '@/components/ui/hugeicons';
import { Link, useRouterState } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { SheetTrigger } from '@/components/ui/sheet';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  getDashboardBreadcrumbs,
  type DashboardBreadcrumb,
} from '@/src/features/dashboard/utils/getDashboardBreadcrumbs';

export const DashboardTopbar = () => {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const breadcrumbs = getDashboardBreadcrumbs(pathname);

  return (
    <header className="sticky top-0 z-10 flex h-[58px] shrink-0 items-center gap-2 border-b border-(--rule) bg-(--paper)/80 px-4 backdrop-blur-xl sm:gap-5 sm:px-7">
      <SheetTrigger asChild>
        <Button
          variant="pill-ghost"
          size="icon-sm"
          type="button"
          className="relative grid shrink-0 place-items-center rounded-lg border border-transparent text-(--ink-soft) transition-colors hover:border-(--rule) hover:bg-(--paper-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink) lg:hidden"
          aria-label="Open navigation"
        >
          <IconMenu2 size={19} aria-hidden="true" />
        </Button>
      </SheetTrigger>

      <Link
        to="/dashboard"
        aria-label="Tessera workspace overview"
        className="font-display flex shrink-0 items-center gap-1.5 text-xl font-medium tracking-[-0.02em] italic sm:text-2xl"
      >
        Tessera
        <span className="size-1.5 rounded-full bg-(--accent)" aria-hidden="true" />
      </Link>

      <Breadcrumb
        aria-label="Breadcrumb navigation"
        className="hidden max-w-[min(45vw,30rem)] min-w-0 overflow-hidden sm:block"
      >
        <BreadcrumbList className="min-w-0 flex-nowrap overflow-hidden font-mono text-[10px] tracking-[0.08em] text-(--muted) uppercase sm:text-[11px]">
          {breadcrumbs.map((breadcrumb, index) => (
            <Fragment key={breadcrumb.label}>
              {index > 0 ? (
                <BreadcrumbSeparator className="shrink-0 px-0.5 text-(--muted-2)">
                  /
                </BreadcrumbSeparator>
              ) : null}
              <BreadcrumbItem className="min-w-0 shrink">
                {index === breadcrumbs.length - 1 ? (
                  <BreadcrumbPage className="block max-w-[min(30vw,12rem)] truncate font-medium whitespace-nowrap text-(--ink) sm:max-w-[12rem]">
                    {breadcrumb.label}
                  </BreadcrumbPage>
                ) : (
                  <DashboardBreadcrumbLink breadcrumb={breadcrumb} />
                )}
              </BreadcrumbItem>
            </Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex-1" />

      <Button
        type="button"
        variant="pill-ghost"
        size="icon-sm"
        className="flex items-center justify-center rounded-lg border border-(--rule) bg-(--paper-2) text-left text-(--muted) transition-colors hover:border-(--muted-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink) md:w-auto md:min-w-[280px] md:gap-2 md:px-2.5"
        aria-label="Search workspace"
      >
        <IconSearch size={16} aria-hidden="true" />
        <span className="hidden text-[13px] md:inline">Search workspace</span>
        <kbd className="ml-auto hidden rounded border border-(--rule) bg-(--paper) px-1.5 py-px font-mono text-[10px] text-(--muted) md:inline">
          ⌘ K
        </kbd>
      </Button>

      <Button
        type="button"
        variant="pill-ghost"
        size="icon-sm"
        className="relative grid shrink-0 place-items-center rounded-lg border border-transparent text-(--ink-soft) transition-colors hover:border-(--rule) hover:bg-(--paper-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
        aria-label="View notifications"
      >
        <IconBell size={18} aria-hidden="true" />
        <span
          className="absolute top-[7px] right-[7px] size-[7px] rounded-full border-2 border-(--paper) bg-(--accent)"
          aria-hidden="true"
        />
      </Button>

      <Button
        type="button"
        variant="pill-ghost"
        size="sm"
        className="inline-flex items-center rounded-lg bg-(--ink) text-[13px] font-medium text-(--paper) transition-colors hover:bg-(--accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
      >
        <IconPlus size={16} strokeWidth={2.2} aria-hidden="true" />
        <span>New</span>
      </Button>
    </header>
  );
};

function DashboardBreadcrumbLink({ breadcrumb }: Readonly<{ breadcrumb: DashboardBreadcrumb }>) {
  const target = breadcrumb.target;
  const className =
    'block max-w-[min(24vw,10rem)] truncate whitespace-nowrap text-(--muted) transition-colors hover:text-(--ink) sm:max-w-[10rem]';

  if (!target) {
    return (
      <span className="block max-w-[min(24vw,10rem)] truncate whitespace-nowrap text-(--muted) sm:max-w-[10rem]">
        {breadcrumb.label}
      </span>
    );
  }

  if (target.to === '/inventory/item/$uuid') {
    return (
      <BreadcrumbLink asChild className={className}>
        <Link to="/inventory/item/$uuid" params={target.params}>
          {breadcrumb.label}
        </Link>
      </BreadcrumbLink>
    );
  }

  return (
    <BreadcrumbLink asChild className={className}>
      <Link to={target.to}>{breadcrumb.label}</Link>
    </BreadcrumbLink>
  );
}
