import { IconBell, IconMenu2, IconPlus, IconSearch } from '@/components/ui/hugeicons';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { SheetTrigger } from '@/components/ui/sheet';
import { WorkspaceMenu } from './WorkspaceMenu';

export const DashboardTopbar = () => {
  return (
    <header className="sticky top-0 z-10 flex h-[58px] shrink-0 items-center gap-2 border-b border-(--rule) bg-(--paper)/80 px-3 backdrop-blur-xl sm:gap-5 sm:px-7">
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

      <WorkspaceMenu />

      <Button
        type="button"
        variant="pill-ghost"
        size="icon-sm"
        className="ml-auto flex items-center justify-center rounded-lg border border-(--rule) bg-(--paper-2) text-left text-(--muted) transition-colors hover:border-(--muted-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink) md:w-auto md:min-w-[280px] md:gap-2 md:px-2.5"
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
        aria-label="New"
        className="inline-flex items-center rounded-lg bg-(--ink) text-[13px] font-medium text-(--paper) transition-colors hover:bg-(--accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)"
      >
        <IconPlus size={16} strokeWidth={2.2} aria-hidden="true" />
        <span className="hidden sm:inline">New</span>
      </Button>
    </header>
  );
};
