import { PageHeader } from '@/src/components/page-header';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Link } from '@tanstack/react-router';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { useOrganizationSettings } from '../api/settings';
import { OrganizationSettingsForm } from '../components/OrganizationSettingsForm';

export function OrganizationSettingsPage() {
  const { access, settings, organization, canRead, canWrite, canReadCurrencies, session } =
    useOrganizationSettings();
  const failed = access.isError ? access : canRead && settings.isError ? settings : null;

  return (
    <DashboardShell>
      <div className="w-full pb-10">
        <PageHeader
          title="Organization settings"
          description="Manage settings and defaults for the active organization."
          actions={
            <>
              {organization && !canWrite && (
                <span className="rounded-full bg-(--paper-2) px-3 py-1 text-sm">Read only</span>
              )}
              {organization && (
                <div className="flex flex-wrap gap-2">
                  {access.data?.permissions.includes('user:read') && (
                    <Button asChild variant="pill-ghost" className="border border-(--rule)">
                      <Link to="/organization/users">Members</Link>
                    </Button>
                  )}
                  {access.data?.permissions.includes('invitation:read') && (
                    <Button asChild variant="pill-ghost" className="border border-(--rule)">
                      <Link to="/organization/invitations">Pending invitations</Link>
                    </Button>
                  )}
                </div>
              )}
            </>
          }
        />
        {failed ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
            {getApiErrorMessage(failed.error, 'Organization settings could not be loaded.', {
              403: 'You do not have access to these settings.',
            })}
            <Button
              variant="pill-ghost"
              disabled={failed.isFetching}
              onClick={() => void failed.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : access.isSuccess && !canRead ? (
          <p role="alert">
            You need organization:read access to view settings for the active organization.
          </p>
        ) : organization ? (
          <OrganizationSettingsForm
            key={`${session}-${organization.id}-${canWrite}`}
            settings={organization}
            session={session}
            canWrite={canWrite}
            canReadCurrencies={canReadCurrencies}
            canReadTaxGroups={access.data?.permissions.includes('tax:read') ?? false}
          />
        ) : (
          <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm">
            <Spinner className="size-4" /> Loading organization settings…
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
