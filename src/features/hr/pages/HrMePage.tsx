import { useState, type SubmitEvent } from 'react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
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
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import {
  type Compensation,
  type SelfServiceScope,
  useLeaveTypes,
  useMyCompensation,
  useMyCurrentCompensation,
  useMyLeaveBalance,
  useMyLeaveRequests,
  useMyProfile,
  useSubmitMyLeave,
} from '@/src/features/hr/api/selfService';
import type { Employee } from '@/src/features/hr/types/employees';
import { getApiErrorMessage, getApiErrorStatus } from '@/src/lib/api-error';
import { formatCurrencyAmount } from '@/src/lib/format-currency';

const pageHeader = {
  title: 'My profile',
  description: 'View your employee details, check compensation, and request leave.',
};

const dateLabel = (date: string) => format(parseISO(date), 'PPP');
const label = (value: string) =>
  value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (first) => first.toUpperCase());
const payLabel = ({ payRate, currency, payPeriod }: Compensation) =>
  `${formatCurrencyAmount(payRate, currency)} · ${label(payPeriod)}`;

const StatusBadge = ({ status }: Readonly<{ status: string }>) => (
  <span className="inline-flex rounded-full bg-(--paper-2) px-2 py-0.5 text-xs font-medium text-(--ink-soft)">
    {label(status)}
  </span>
);

const Loading = ({ message }: Readonly<{ message: string }>) => (
  <p role="status" className="flex items-center gap-2 text-sm">
    <Spinner className="size-4" /> {message}
  </p>
);

const LoadError = ({ message, retry }: Readonly<{ message: string; retry: () => void }>) => (
  <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
    {message}
    <Button type="button" variant="pill-ghost" onClick={retry}>
      Retry
    </Button>
  </div>
);

const EmployeeSelfService = ({
  scope,
  employee,
  canReadLeaveTypes,
}: Readonly<{ scope: SelfServiceScope; employee: Employee; canReadLeaveTypes: boolean }>) => {
  const leaveTypes = useLeaveTypes(scope, canReadLeaveTypes);
  const requests = useMyLeaveRequests(scope);
  const currentPay = useMyCurrentCompensation(scope);
  const history = useMyCompensation(scope);
  const submitLeave = useSubmitMyLeave(scope);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const types = leaveTypes.data ?? [];
  const activeTypes = types.filter((type) => type.isActive ?? type.active);
  const selectedType = activeTypes.find(({ id }) => id === leaveTypeId);
  const year = startDate.slice(0, 4) || String(new Date().getUTCFullYear());
  const balance = useMyLeaveBalance(scope, selectedType?.id ?? '', year);
  const canRequest = employee.status !== 'TERMINATED' && canReadLeaveTypes;
  const invalidDateRange = !!startDate && !!endDate && endDate < startDate;
  const canSubmit =
    canRequest &&
    selectedType &&
    startDate &&
    endDate &&
    !invalidDateRange &&
    !submitLeave.isPending;
  const recentRequests = [...(requests.data ?? [])]
    .sort((first, second) => (second.createdAt ?? '').localeCompare(first.createdAt ?? ''))
    .slice(0, 8);
  const compensation = [...(history.data ?? [])].sort((first, second) =>
    second.effectiveDate.localeCompare(first.effectiveDate),
  );

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    submitLeave.mutate(
      { leaveTypeId, startDate, endDate, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          setLeaveTypeId('');
          setStartDate('');
          setEndDate('');
          setReason('');
          toast.success('Leave request submitted');
        },
      },
    );
  };

  let currentPayContent;
  if (currentPay.isPending) {
    currentPayContent = <Loading message="Loading current pay…" />;
  } else if (currentPay.isError) {
    currentPayContent = (
      <LoadError message="Could not load current pay." retry={() => void currentPay.refetch()} />
    );
  } else {
    currentPayContent = currentPay.data
      ? payLabel(currentPay.data)
      : 'No current compensation recorded.';
  }

  let requestContent;
  if (requests.isPending) {
    requestContent = (
      <CardContent>
        <Loading message="Loading requests…" />
      </CardContent>
    );
  } else if (requests.isError) {
    requestContent = (
      <CardContent>
        <LoadError message="Could not load leave requests." retry={() => void requests.refetch()} />
      </CardContent>
    );
  } else if (!recentRequests.length) {
    requestContent = (
      <CardContent>
        <p className="text-sm text-(--muted)">No leave requests yet.</p>
      </CardContent>
    );
  } else {
    requestContent = (
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Leave type</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Days</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentRequests.map((request) => (
              <TableRow key={request.id}>
                <TableCell>
                  {types.find(({ id }) => id === request.leaveTypeId)?.name ?? 'Leave request'}
                </TableCell>
                <TableCell>
                  {dateLabel(request.startDate)} – {dateLabel(request.endDate)}
                </TableCell>
                <TableCell>{request.days}</TableCell>
                <TableCell>
                  <StatusBadge status={request.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    );
  }

  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <CardTitle>
            {employee.firstName} {employee.lastName}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ['Employee number', employee.employeeNumber],
                ['Email', employee.email ?? '—'],
                ['Job title', employee.jobTitle ?? '—'],
                ['Hire date', dateLabel(employee.hireDate)],
                ['Status', <StatusBadge status={employee.status} />],
                ['Current pay', currentPayContent],
              ] as const
            ).map(([name, value]) => (
              <div key={name}>
                <dt className="text-(--muted)">{name}</dt>
                <dd className="mt-1">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Request leave</CardTitle>
        </CardHeader>
        <CardContent>
          {employee.status === 'TERMINATED' && (
            <p className="text-sm">Your employment status does not allow new leave requests.</p>
          )}
          {employee.status !== 'TERMINATED' && !canReadLeaveTypes && (
            <p className="text-sm">HR read access is required to select a leave type.</p>
          )}
          {canRequest && leaveTypes.isPending && <Loading message="Loading leave types…" />}
          {canRequest && leaveTypes.isError && (
            <LoadError
              message="Could not load leave types."
              retry={() => void leaveTypes.refetch()}
            />
          )}
          {canRequest && leaveTypes.isSuccess && !activeTypes.length && (
            <p className="text-sm text-(--muted)">
              No active leave types are configured for this workspace.
            </p>
          )}
          {canRequest && activeTypes.length > 0 && (
            <form className="grid gap-4" onSubmit={submit}>
              <div className="grid items-start gap-4 sm:grid-cols-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="my-leave-type">Leave type</Label>
                  <Select
                    value={leaveTypeId}
                    onValueChange={(value) => value && setLeaveTypeId(value)}
                    disabled={submitLeave.isPending}
                  >
                    <SelectTrigger id="my-leave-type">
                      <SelectValue placeholder="Select leave type" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeTypes.map(({ id, name }) => (
                        <SelectItem key={id} value={id}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedType && balance.isPending && (
                    <Loading message="Checking leave balance…" />
                  )}
                  {selectedType && balance.isError && (
                    <p className="text-sm text-(--muted)">Leave balance unavailable.</p>
                  )}
                  {balance.data && (
                    <p className="text-sm text-(--muted)">
                      {balance.data.remainingDays} days remaining in {balance.data.year}
                    </p>
                  )}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="my-leave-start">Start date</Label>
                  <DatePicker
                    id="my-leave-start"
                    value={startDate}
                    onChange={setStartDate}
                    disabled={submitLeave.isPending}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="my-leave-end">End date</Label>
                  <DatePicker
                    id="my-leave-end"
                    value={endDate}
                    onChange={setEndDate}
                    minDate={startDate ? parseISO(startDate) : undefined}
                    invalid={invalidDateRange}
                    disabled={submitLeave.isPending}
                  />
                </div>
              </div>
              {invalidDateRange && (
                <p role="alert" className="text-sm text-(--accent-deep)">
                  End date must be on or after the start date.
                </p>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="my-leave-reason">Reason (optional)</Label>
                <Textarea
                  id="my-leave-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  disabled={submitLeave.isPending}
                />
              </div>
              {submitLeave.isError && (
                <p role="alert" className="text-sm text-(--accent-deep)">
                  {getApiErrorMessage(submitLeave.error, 'Could not submit leave request.')}
                </p>
              )}
              <div className="flex justify-end">
                <Button type="submit" disabled={!canSubmit}>
                  {submitLeave.isPending && <Spinner className="size-4" />} Submit request
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>My leave requests</CardTitle>
        </CardHeader>
        {requestContent}
      </Card>
      {(history.isPending || history.isError || compensation.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Compensation history</CardTitle>
          </CardHeader>
          {history.isPending && (
            <CardContent>
              <Loading message="Loading compensation history…" />
            </CardContent>
          )}
          {history.isError && (
            <CardContent>
              <LoadError
                message="Could not load compensation history."
                retry={() => void history.refetch()}
              />
            </CardContent>
          )}
          {history.isSuccess && compensation.length > 0 && (
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Effective date</TableHead>
                    <TableHead>Pay rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {compensation.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{dateLabel(entry.effectiveDate)}</TableCell>
                      <TableCell>{payLabel(entry)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
};

const MyProfile = ({
  scope,
  canReadLeaveTypes,
}: Readonly<{ scope: SelfServiceScope; canReadLeaveTypes: boolean }>) => {
  const profile = useMyProfile(scope);
  if (profile.isPending) return <Loading message="Loading your employee profile…" />;
  if (profile.isError && getApiErrorStatus(profile.error) === 404) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Employee profile unavailable</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-(--ink-soft)">
            Ask your HR administrator to link your workspace account to your employee record.
          </p>
        </CardContent>
      </Card>
    );
  }
  if (profile.isError) {
    return (
      <LoadError
        message="Could not load your employee profile."
        retry={() => void profile.refetch()}
      />
    );
  }
  return (
    <EmployeeSelfService
      scope={scope}
      employee={profile.data}
      canReadLeaveTypes={canReadLeaveTypes}
    />
  );
};

export const HrMePage = () => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  let content;
  if (access.isPending) {
    content = <Loading message="Loading your workspace…" />;
  } else if (access.isError) {
    content = (
      <LoadError message="Could not load your workspace." retry={() => void access.refetch()} />
    );
  } else if (organizationId) {
    content = (
      <MyProfile
        key={session + ':' + organizationId}
        scope={{ session, organizationId }}
        canReadLeaveTypes={access.data.permissions.includes('hr:read')}
      />
    );
  } else {
    content = <p className="text-sm">Select a workspace to view your employee profile.</p>;
  }
  return <DashboardShell pageHeader={pageHeader}>{content}</DashboardShell>;
};
