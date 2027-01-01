import { useId, useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { type ImportableCsvEntity, useImportCsv } from '@/src/features/integrations/api/csv';
import { toastApiError } from '@/src/lib/api-error';

const requiredHeaders = { products: 'sku and name', customers: 'name' };
const errorLimit = 20;

export const CsvImportDialog = ({
  entity,
  label,
  session,
  organizationId,
  onClose,
}: Readonly<{
  entity: ImportableCsvEntity;
  label: string;
  session: number;
  organizationId: string;
  onClose: () => void;
}>) => {
  const inputId = useId();
  const [file, setFile] = useState<File>();
  const [fileError, setFileError] = useState('');
  const upload = useImportCsv(entity, session, organizationId);
  const result = upload.data;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || upload.isPending || result) return;
    if (!file.name.toLowerCase().endsWith('.csv') || file.size === 0) {
      setFileError('Choose a non-empty CSV file.');
      return;
    }
    upload.mutate(file, {
      onSuccess: ({ rowsCreated, errors }) => {
        const noun = rowsCreated === 1 ? label.replace(/s$/, '') : label;
        const message = `Imported ${rowsCreated} ${noun}.`;
        if (errors.length) toast.warning(message + ' Review the row errors below.');
        else toast.success(message);
      },
      onError: (error) => toastApiError(error, `Could not import ${label}. Try again.`),
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !upload.isPending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        showCloseButton={!upload.isPending}
      >
        <div className="grid gap-1.5">
          <DialogTitle>Import {label}</DialogTitle>
          <DialogDescription>
            Choose a CSV file with a header row that includes {requiredHeaders[entity]}.
          </DialogDescription>
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor={inputId}>CSV file</Label>
            <Input
              id={inputId}
              type="file"
              accept=".csv,text/csv"
              disabled={upload.isPending}
              onChange={(event) => {
                setFile(event.target.files?.[0]);
                setFileError('');
                upload.reset();
              }}
            />
            {fileError && (
              <p role="alert" className="text-sm text-(--accent-deep)">
                {fileError}
              </p>
            )}
          </div>
          {result && (
            <Card>
              <CardContent className="grid gap-3 p-4 text-sm">
                <div role="status">
                  <p className="font-medium">Import results</p>
                  <p>
                    {result.rowsParsed} rows parsed · {result.rowsCreated} rows created
                  </p>
                </div>
                {result.errors.length > 0 && (
                  <div className="grid gap-2">
                    <p className="font-medium">Row errors ({result.errors.length})</p>
                    <ul className="max-h-48 overflow-auto text-(--accent-deep)">
                      {result.errors.slice(0, errorLimit).map(({ rowNumber, error }) => (
                        <li key={rowNumber} className="wrap-anywhere">
                          Row {rowNumber} · {error}
                        </li>
                      ))}
                    </ul>
                    {result.errors.length > errorLimit && (
                      <p>Showing the first {errorLimit} errors.</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="pill-ghost"
              onClick={onClose}
              disabled={upload.isPending}
            >
              {result ? 'Close' : 'Cancel'}
            </Button>
            {!result && (
              <Button type="submit" disabled={!file || upload.isPending}>
                {upload.isPending && <Spinner className="size-4" aria-hidden="true" />}
                {upload.isPending ? 'Importing…' : 'Import CSV'}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
