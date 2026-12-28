import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowDown01Icon, Check } from '@/components/ui/hugeicons';
import { Spinner } from '@/components/ui/spinner';
import {
  useSessionChangePending,
  useSwitchOrganization,
  useUserOrganizations,
} from '@/src/features/auth/api/accountSession';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { useOrganizationSettings } from '@/src/features/organization/api/settings';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { resetUnauthorizedRedirect } from '@/src/lib/axios';

export function WorkspaceMenu() {
  const navigate = useNavigate();
  const { organization } = useOrganizationSettings();
  const organizations = useUserOrganizations();
  const switchOrganization = useSwitchOrganization();
  const sessionChanging = useSessionChangePending();
  const current = organizations.data?.find((entry) => entry.current);
  const workspace = organization?.name ?? current?.name ?? 'Current workspace';
  const slug = organization?.orgSlug ?? current?.orgSlug;
  const otherOrganizations = organizations.data?.filter((entry) => !entry.current) ?? [];

  async function switchWorkspace(organizationId: string) {
    if (sessionChanging || switchOrganization.isPending) return;
    const { sessionVersion } = useAuthStore.getState();
    try {
      const session = await switchOrganization.mutateAsync(organizationId);
      if (useAuthStore.getState().sessionVersion !== sessionVersion) return;
      if (!session.accessToken || session.organizationId !== organizationId) {
        throw new Error('Unexpected workspace response');
      }
      useAuthStore.getState().setSessionToken(session.accessToken);
      resetUnauthorizedRedirect();
      void navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      if (useAuthStore.getState().sessionVersion === sessionVersion) {
        toast.error(getApiErrorMessage(error, 'Could not switch workspaces.'));
      }
    } finally {
      switchOrganization.reset();
    }
  }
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
          disabled={sessionChanging}
        >
          {switchOrganization.isPending ? <Spinner aria-label="Switching workspace" /> : avatar}
          <span className="hidden min-w-0 truncate text-[13px] font-medium sm:block">
            {switchOrganization.isPending ? 'Switching workspace…' : workspace}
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
            {slug && <small className="truncate text-[11px] text-(--muted)">{slug}</small>}
          </span>
          <Check className="ml-auto" aria-hidden="true" />
        </DropdownMenuItem>
        {organizations.isPending && (
          <DropdownMenuItem disabled>Loading workspaces…</DropdownMenuItem>
        )}
        {organizations.isError && (
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              void organizations.refetch();
            }}
          >
            Retry loading workspaces
          </DropdownMenuItem>
        )}
        {otherOrganizations.length > 0 && <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>}
        {otherOrganizations.map((entry) => (
          <DropdownMenuItem
            key={entry.organizationId}
            disabled={!entry.active || sessionChanging}
            onSelect={() => void switchWorkspace(entry.organizationId)}
          >
            <span className="flex min-w-0 flex-col">
              <strong className="truncate text-[13px] font-medium">{entry.name}</strong>
              <small className="truncate text-[11px] text-(--muted)">
                {entry.active ? entry.orgSlug : 'Inactive'}
              </small>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
