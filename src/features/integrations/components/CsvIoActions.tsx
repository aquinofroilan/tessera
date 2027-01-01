import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { type CsvEntity, useExportCsv } from '@/src/features/integrations/api/csv';
import { CsvImportDialog } from '@/src/features/integrations/components/CsvImportDialog';
import { toastApiError } from '@/src/lib/api-error';

const permissionsByEntity = {
  products: { read: 'inventory:read', write: 'inventory:write' },
  customers: { read: 'sales:read', write: 'sales:write' },
  vendors: { read: 'procurement:read', write: null },
};

type CsvActionsProps = Readonly<{ entity: CsvEntity; label: string; importable?: boolean }>;

const CsvActions = ({
  entity,
  label,
  importable,
  session,
  organizationId,
  permissions,
}: CsvActionsProps &
  Readonly<{ session: number; organizationId: string; permissions: readonly string[] }>) => {
  const [importOpen, setImportOpen] = useState(false);
  const download = useExportCsv(entity, session);
  const { read, write } = permissionsByEntity[entity];
  const canImport = importable && entity !== 'vendors' && write && permissions.includes(write);
  const startExport = () => {
    if (download.isPending) return;
    download.mutate(undefined, {
      onSuccess: () => {
        toast.success(`CSV downloaded for ${label}.`);
      },
      onError: (error) => toastApiError(error, `Could not download the ${label} CSV. Try again.`),
    });
  };

  return (
    <>
      {permissions.includes(read) && (
        <Button
          type="button"
          variant="pill-ghost"
          className="border border-(--rule)"
          onClick={startExport}
          disabled={download.isPending}
        >
          {download.isPending && <Spinner className="size-4" aria-hidden="true" />}
          {download.isPending ? 'Exporting…' : 'Export CSV'}
        </Button>
      )}
      {canImport && (
        <Button
          type="button"
          variant="pill-ghost"
          className="border border-(--rule)"
          onClick={() => setImportOpen(true)}
        >
          Import CSV
        </Button>
      )}
      {canImport && importOpen && (
        <CsvImportDialog
          entity={entity}
          label={label}
          session={session}
          organizationId={organizationId}
          onClose={() => setImportOpen(false)}
        />
      )}
    </>
  );
};

export const CsvIoActions = (props: CsvActionsProps) => {
  const { data } = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  if (!data?.organizationId) return null;
  return (
    <CsvActions
      key={session + ':' + data.organizationId}
      {...props}
      session={session}
      organizationId={data.organizationId}
      permissions={data.permissions}
    />
  );
};
