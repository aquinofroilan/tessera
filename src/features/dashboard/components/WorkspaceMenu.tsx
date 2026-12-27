import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowDown01Icon } from '@/components/ui/hugeicons';
import { useOrganizationSettings } from '@/src/features/organization/api/settings';

export function WorkspaceMenu() {
  const { organization } = useOrganizationSettings();
  const workspace = organization?.name ?? 'Current workspace';
  const avatar = (
    <span
      className="font-display grid size-6 shrink-0 place-items-center rounded-[7px] bg-(--accent) text-sm font-medium text-(--paper) italic"
      aria-hidden="true"
    >
      {workspace.charAt(0)}
    </span>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="pill-ghost"
          size="icon-sm"
          className="min-w-0 rounded-lg border border-(--rule) bg-(--paper) sm:w-auto sm:max-w-56 sm:shrink sm:gap-2 sm:px-2"
          aria-label={`Choose workspace, current workspace: ${workspace}`}
        >
          {avatar}
          <span className="hidden min-w-0 truncate text-[13px] font-medium sm:block">
            {workspace}
          </span>
          <ArrowDown01Icon
            className="hidden shrink-0 text-(--muted) sm:block"
            size={14}
            aria-hidden="true"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={8} className="w-[232px]">
        <DropdownMenuLabel>Current workspace</DropdownMenuLabel>
        <DropdownMenuItem disabled className="cursor-default opacity-100 focus:bg-transparent">
          {avatar}
          <span className="flex min-w-0 flex-col">
            <strong className="truncate text-[13px] font-medium">{workspace}</strong>
            {organization?.orgSlug && (
              <small className="truncate text-[11px] text-(--muted)">{organization.orgSlug}</small>
            )}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
