import { Fragment, useId, useState, type ReactNode, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { EmptyMessage } from '@/components/ui/empty';
import { Field, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { getApiErrorMessage, toastApiError } from '@/src/lib/api-error';
import {
  departmentIsActive,
  useDepartment,
  useDepartmentChart,
  useDepartments,
  useSaveDepartment,
  type Department,
  type DepartmentNode,
} from '../api/departments';

type Scope = Readonly<{ organizationId: string; canWrite: boolean }>;

const DepartmentAccess = ({
  title,
  children,
}: Readonly<{
  title: string;
  children: (scope: Scope) => ReactNode;
}>) => {
  const access = usePermissions();
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];
  if (organizationId && permissions.includes('hr:read')) {
    return (
      <Fragment key={organizationId}>
        {children({ organizationId, canWrite: permissions.includes('hr:write') })}
      </Fragment>
    );
  }
  return (
    <DashboardShell pageHeader={{ title }}>
      {access.isPending && <p role="status">Checking department access…</p>}
      {access.isError && (
        <DepartmentError
          error={access.error}
          retry={() => void access.refetch()}
          message="Department access could not be checked."
        />
      )}
      {access.isSuccess && (
        <p role="alert">You do not have permission to view departments in this organization.</p>
      )}
    </DashboardShell>
  );
};

const DepartmentError = ({
  error,
  retry,
  message,
}: Readonly<{
  error: unknown;
  retry: () => void;
  message: string;
}>) => (
  <EmptyMessage role="alert" action={{ label: 'Retry', onClick: retry }}>
    {getApiErrorMessage(error, message, {
      404: 'Department not found.',
      403: 'You do not have access to this department information.',
    })}
  </EmptyMessage>
);

const DepartmentEntry = ({
  department,
  scope,
}: Readonly<{ department: Pick<Department, 'id' | 'name'>; scope: Scope }>) => (
  <Dialog>
    <DialogTrigger asChild>
      <Button
        type="button"
        variant="link"
        className="h-auto p-0 text-left whitespace-normal underline underline-offset-4"
      >
        {department.name}
      </Button>
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
      <DialogTitle className="pr-8">{department.name}</DialogTitle>
      <DialogDescription>Review this department and where it reports.</DialogDescription>
      <DepartmentDetails id={department.id} {...scope} />
    </DialogContent>
  </Dialog>
);

const ParentSelect = ({
  departments,
  value,
  onChange,
  disabled,
}: Readonly<{
  departments: readonly Department[];
  value: string | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
}>) => {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>Reports into</FieldLabel>
      <Select
        value={value ?? 'root'}
        onValueChange={(next) => onChange(next === 'root' ? null : next)}
        disabled={disabled}
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="root">No parent (top-level department)</SelectItem>
          {departments.map((department) => (
            <SelectItem key={department.id} value={department.id}>
              {department.code} · {department.name}
              {departmentIsActive(department) === false ? ' (inactive)' : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
};

const NewDepartmentDialog = ({
  organizationId,
  departments,
}: Readonly<{
  organizationId: string;
  departments: readonly Department[];
}>) => {
  const [open, setOpen] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);
  const [validation, setValidation] = useState('');
  const id = useId();
  const save = useSaveDepartment(organizationId);
  const setDialogOpen = (next: boolean) => {
    if (save.isPending) return;
    if (next) {
      setParentId(null);
      setValidation('');
      save.reset();
    }
    setOpen(next);
  };
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const form = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === 'string' ? value.trim() : '';
    };
    const code = field('code');
    const name = field('name');
    if (!code || !name) {
      setValidation('Enter a department code and name.');
      return;
    }
    setValidation('');
    save.mutate(
      {
        code,
        name,
        parentId,
        description: field('description') || undefined,
      },
      {
        onSuccess: () => {
          setOpen(false);
          toast.success('Department created.');
        },
      },
    );
  };
  return (
    <Dialog open={open} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button>New department</Button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"
        showCloseButton={!save.isPending}
      >
        <DialogTitle>New department</DialogTitle>
        <DialogDescription>
          Create a department and optionally assign where it reports.
        </DialogDescription>
        <form className="grid gap-4" onSubmit={submit}>
          <FieldSet className="grid gap-4" disabled={save.isPending}>
            <Field>
              <FieldLabel htmlFor={`${id}-code`}>Code</FieldLabel>
              <Input id={`${id}-code`} name="code" maxLength={32} required />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
              <Input id={`${id}-name`} name="name" required />
            </Field>
            <ParentSelect
              departments={departments}
              value={parentId}
              onChange={setParentId}
              disabled={save.isPending}
            />
            <Field>
              <FieldLabel htmlFor={`${id}-description`}>Description</FieldLabel>
              <Textarea id={`${id}-description`} name="description" />
            </Field>
          </FieldSet>
          {validation && <FieldError>{validation}</FieldError>}
          {save.isError && (
            <FieldError>
              {getApiErrorMessage(save.error, 'Department could not be created.')}
            </FieldError>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending} aria-busy={save.isPending}>
              {save.isPending && <Spinner aria-hidden="true" />}
              {save.isPending ? 'Creating…' : 'Create department'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const DepartmentDirectory = ({ organizationId, canWrite }: Scope) => {
  const departments = useDepartments(organizationId);
  const names = new Map(departments.data?.map((department) => [department.id, department.name]));
  return (
    <DashboardShell
      pageHeader={{
        title: 'Departments',
        description: 'Browse departments and see where they report.',
        actions: canWrite && (
          <NewDepartmentDialog
            organizationId={organizationId}
            departments={departments.data ?? []}
          />
        ),
      }}
    >
      <Card>
        {departments.isPending && <EmptyMessage>Loading departments…</EmptyMessage>}
        {departments.isError && (
          <DepartmentError
            error={departments.error}
            retry={() => void departments.refetch()}
            message="Departments could not be loaded."
          />
        )}
        {departments.isSuccess && !departments.data.length && (
          <EmptyMessage>No departments yet.</EmptyMessage>
        )}
        {!!departments.data?.length && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Department</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Reports into</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.data.map((department) => (
                <TableRow key={department.id}>
                  <TableCell>
                    <DepartmentEntry department={department} scope={{ organizationId, canWrite }} />
                  </TableCell>
                  <TableCell>{department.code}</TableCell>
                  <TableCell>
                    {department.parentId ? (names.get(department.parentId) ?? '—') : 'Top level'}
                  </TableCell>
                  <TableCell>
                    {departmentIsActive(department) === false ? 'Inactive' : 'Active'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </DashboardShell>
  );
};

const DepartmentTree = ({
  nodes,
  scope,
}: Readonly<{ nodes: readonly DepartmentNode[]; scope: Scope }>) => (
  <ul className="grid gap-2">
    {nodes.map((department) => (
      <li key={department.id}>
        <div className="flex flex-wrap items-center gap-x-3 rounded-lg border border-(--rule) px-4 py-3">
          <DepartmentEntry department={department} scope={scope} />
          <span className="text-sm text-(--muted)">{department.code}</span>
          {departmentIsActive(department) === false && (
            <span className="text-sm text-(--muted)">Inactive</span>
          )}
        </div>
        {!!department.children.length && (
          <div className="mt-2 ml-2 border-l border-(--rule) pl-3 sm:ml-4 sm:pl-5">
            <DepartmentTree nodes={department.children} scope={scope} />
          </div>
        )}
      </li>
    ))}
  </ul>
);

const DepartmentChart = (scope: Scope) => {
  const chart = useDepartmentChart(scope.organizationId);
  return (
    <DashboardShell
      pageHeader={{
        title: 'Department org chart',
        description: 'See how departments report into one another.',
      }}
    >
      <Card className="p-5">
        {chart.isPending && <EmptyMessage>Loading the org chart…</EmptyMessage>}
        {chart.isError && (
          <DepartmentError
            error={chart.error}
            retry={() => void chart.refetch()}
            message="The department org chart could not be loaded."
          />
        )}
        {chart.isSuccess && !chart.data.length && (
          <EmptyMessage>No departments to show.</EmptyMessage>
        )}
        {!!chart.data?.length && <DepartmentTree nodes={chart.data} scope={scope} />}
      </Card>
    </DashboardShell>
  );
};

const eligibleParents = (departmentId: string, departments: readonly Department[]) => {
  const childrenByParent = new Map<string, string[]>();
  for (const { id, parentId } of departments) {
    if (!parentId) continue;
    const children = childrenByParent.get(parentId) ?? [];
    children.push(id);
    childrenByParent.set(parentId, children);
  }
  const excluded = new Set<string>();
  const pending = [departmentId];
  for (const id of pending) {
    if (excluded.has(id)) continue;
    excluded.add(id);
    pending.push(...(childrenByParent.get(id) ?? []));
  }
  return departments.filter(({ id }) => !excluded.has(id));
};

const DepartmentHierarchy = ({
  department,
  organizationId,
  canWrite,
}: Scope & Readonly<{ department: Department }>) => {
  const departments = useDepartments(organizationId);
  const save = useSaveDepartment(organizationId);
  const [selection, setSelection] = useState<string | null>();
  const parentId = selection === undefined ? department.parentId : selection;
  const parent = departments.data?.find(({ id }) => id === department.parentId);
  const parents = eligibleParents(department.id, departments.data ?? []);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      save.isPending ||
      parentId === department.parentId ||
      (parentId !== null && !parents.some(({ id }) => id === parentId))
    )
      return;
    save.mutate(
      { id: department.id, parentId },
      {
        onSuccess: () => {
          setSelection(undefined);
          toast.success('Department hierarchy updated.');
        },
        onError: (error) => toastApiError(error, 'Department hierarchy could not be updated.'),
      },
    );
  };
  return (
    <section className="grid gap-4 border-t border-(--rule) pt-4">
      <h2 className="font-display text-xl">Hierarchy</h2>
      <p className="text-sm">
        Current parent: {parent?.name ?? department.parentId ?? 'Top level'}
      </p>
      {departments.isError && (
        <DepartmentError
          error={departments.error}
          retry={() => void departments.refetch()}
          message="Parent departments could not be loaded."
        />
      )}
      {canWrite && departments.isSuccess && (
        <form className="grid max-w-xl gap-4" onSubmit={submit}>
          <ParentSelect
            departments={parents}
            value={parentId}
            onChange={setSelection}
            disabled={save.isPending}
          />
          {save.isError && (
            <FieldError>
              {getApiErrorMessage(save.error, 'Department hierarchy could not be updated.')}
            </FieldError>
          )}
          <Button
            type="submit"
            className="justify-self-start"
            disabled={save.isPending || parentId === department.parentId}
            aria-busy={save.isPending}
          >
            {save.isPending && <Spinner aria-hidden="true" />}
            {save.isPending ? 'Saving…' : 'Save parent'}
          </Button>
        </form>
      )}
    </section>
  );
};

const DepartmentDetails = ({ id, organizationId, canWrite }: Scope & Readonly<{ id: string }>) => {
  const department = useDepartment(organizationId, id);
  return (
    <>
      {department.isPending && <p role="status">Loading department…</p>}
      {department.isError && (
        <DepartmentError
          error={department.error}
          retry={() => void department.refetch()}
          message="Department could not be loaded."
        />
      )}
      {department.data && (
        <div className="grid gap-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt>Code</dt>
              <dd>{department.data.code}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{departmentIsActive(department.data) === false ? 'Inactive' : 'Active'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt>Description</dt>
              <dd className="whitespace-pre-wrap">{department.data.description || '—'}</dd>
            </div>
          </dl>
          <DepartmentHierarchy
            key={id}
            department={department.data}
            organizationId={organizationId}
            canWrite={canWrite}
          />
        </div>
      )}
    </>
  );
};

export const DepartmentsPage = () => (
  <DepartmentAccess title="Departments">
    {(scope) => <DepartmentDirectory {...scope} />}
  </DepartmentAccess>
);
export const DepartmentChartPage = () => (
  <DepartmentAccess title="Department org chart">
    {(scope) => <DepartmentChart {...scope} />}
  </DepartmentAccess>
);
