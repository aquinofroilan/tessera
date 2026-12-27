import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { IconChevronRight } from '@/components/ui/hugeicons';

type DashboardNavItemProps = Readonly<{
  label: string;
  icon: ReactNode;
  active?: boolean;
  opensModule?: boolean;
  ariaCurrent?: 'page' | 'location';
  badge?: string;
  onClick?: () => void;
}>;

export const DashboardNavItem = ({
  label,
  icon,
  active = false,
  opensModule = false,
  ariaCurrent,
  badge,
  onClick,
}: DashboardNavItemProps) => {
  const stateClassName = active
    ? 'bg-(--ink) font-medium text-(--paper) hover:bg-(--ink) hover:text-(--paper)'
    : '';
  const iconStateClassName = active ? 'text-(--paper)' : 'text-(--muted)';

  return (
    <Button
      variant="pill-ghost"
      size="nav"
      type="button"
      className={`group/nav-item flex w-full min-w-0 items-center justify-start rounded-lg text-left text-[13.5px] tracking-[-0.003em] text-(--ink-soft) transition-colors duration-150 hover:bg-(--paper) hover:text-(--ink) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--ink) ${stateClassName}`}
      aria-current={ariaCurrent ?? (active ? 'page' : undefined)}
      onClick={onClick}
    >
      <span
        className={`grid size-[18px] shrink-0 place-items-center ${iconStateClassName}`}
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="@container min-w-0 flex-1 overflow-hidden" title={label}>
        <span className="motion-safe:group-hover/nav-item:animate-sidebar-label-marquee motion-safe:group-focus-visible/nav-item:animate-sidebar-label-marquee block w-max whitespace-nowrap">
          {label}
        </span>
      </span>
      {badge && (
        <span
          className={`ml-auto rounded-full px-1.5 py-px font-mono text-[10px] tracking-[0.02em] ${active ? 'bg-(--accent) text-(--paper)' : 'bg-(--rule) text-(--ink-soft)'}`}
        >
          {badge}
        </span>
      )}
      {opensModule && (
        <IconChevronRight
          className={`ml-auto shrink-0 ${iconStateClassName}`}
          size={14}
          aria-hidden="true"
        />
      )}
    </Button>
  );
};
