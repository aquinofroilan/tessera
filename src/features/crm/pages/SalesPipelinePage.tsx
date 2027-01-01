import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Link } from '@tanstack/react-router';
import { PipelinePicker } from '@/src/features/crm/components/PipelinePicker';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyMessage } from '@/components/ui/empty';
import { ListSkeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/src/features/auth/api/permissions';
import { useAuthStore } from '@/src/features/auth/stores/authStore';
import {
  type CrmScope,
  type Opportunity,
  type Pipeline,
  type PipelineStage,
  useCrmCustomers,
  useCrmList,
  useCrmStages,
  useMoveOpportunity,
} from '@/src/features/crm/api/crm';
import { MoveOpportunityDialog } from '@/src/features/crm/components/MoveOpportunityDialog';
import {
  PipelineOpportunityCard,
  pipelineCardClass,
} from '@/src/features/crm/components/PipelineOpportunityCard';
import { memberDisplayName } from '@/src/features/crm/salesReps';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { useOrganizationMembers } from '@/src/features/organization/api/members';
import { getApiErrorMessage } from '@/src/lib/api-error';
import { formatCurrencyAmount } from '@/src/lib/format-currency';
import { Spinner } from '@/components/ui/spinner';
import { Item, ItemContent, ItemTitle } from '@/components/ui/item';
import { cn } from '@/lib/utils';

const header = {
  title: 'Sales pipeline',
  description: 'Review opportunities by stage, move deals forward, and close them as won or lost.',
};

const RetryState = ({ message, retry }: Readonly<{ message: string; retry: () => void }>) => (
  <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
    {message}
    <Button type="button" variant="pill-ghost" onClick={retry}>
      Retry
    </Button>
  </div>
);

const PipelineColumn = ({
  name,
  stage,
  opportunities,
  customerNames,
  ownerNames,
  canWrite,
  activeStages,
  pendingOpportunityId,
  onMove,
}: Readonly<{
  name: string;
  stage?: PipelineStage;
  opportunities: readonly Opportunity[];
  customerNames: ReadonlyMap<string, string>;
  ownerNames: ReadonlyMap<string, string>;
  canWrite: boolean;
  activeStages: readonly PipelineStage[];
  pendingOpportunityId?: string;
  onMove: (opportunity: Opportunity) => void;
}>) => {
  const { active, isOver, setNodeRef } = useDroppable({
    id: stage?.id ?? 'unavailable-stage',
    disabled: !canWrite || !stage?.isActive,
  });
  const canDropHere = stage?.isActive && stage.id !== active?.data.current?.stageId;
  const totals = new Map<string, number>();
  for (const { amount, currency } of opportunities) {
    totals.set(currency, (totals.get(currency) ?? 0) + amount);
  }

  return (
    <Card
      ref={setNodeRef}
      className={cn(
        'w-72 max-w-[85vw] shrink-0 rounded-xl bg-(--paper-2)',
        isOver && canDropHere && 'border-(--accent) ring-2 ring-(--accent)/25',
      )}
    >
      <CardHeader className="border-b border-(--rule)">
        <CardTitle>{name}</CardTitle>
        <p className="text-sm text-(--ink-soft)">
          {opportunities.length} {opportunities.length === 1 ? 'opportunity' : 'opportunities'}
          {stage?.isActive === false && ' · Inactive'}
        </p>
        {totals.size > 0 && (
          <ul aria-label="Stage totals by currency" className="text-sm font-medium tabular-nums">
            {[...totals]
              .sort(([first], [second]) => first.localeCompare(second))
              .map(([currency, amount]) => (
                <li key={currency}>{formatCurrencyAmount(amount, currency)}</li>
              ))}
          </ul>
        )}
      </CardHeader>
      <CardContent className="p-3">
        {opportunities.length ? (
          <ul className="grid gap-2">
            {opportunities.map((deal) => {
              const isMoving = deal.id === pendingOpportunityId;
              const canMove =
                canWrite &&
                deal.status === 'OPEN' &&
                activeStages.some(({ id }) => id !== deal.stageId);
              return (
                <PipelineOpportunityCard
                  key={deal.id}
                  id={deal.id}
                  name={deal.name}
                  stageId={deal.stageId}
                  canMove={canMove}
                  isMoving={isMoving}
                  onMove={() => onMove(deal)}
                >
                  <ItemTitle className="line-clamp-none max-w-full min-w-0">
                    {isMoving ? (
                      <span className="font-medium wrap-break-word">{deal.name}</span>
                    ) : (
                      <Link
                        to="/crm/opportunities"
                        search={{ opportunityId: deal.id }}
                        draggable={false}
                        className="cursor-inherit focus-visible:after:ring-ring font-medium wrap-anywhere underline underline-offset-4 after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2"
                      >
                        {deal.name}
                      </Link>
                    )}
                  </ItemTitle>
                  <p className="flex flex-wrap justify-between gap-2 tabular-nums">
                    <span>{formatCurrencyAmount(deal.amount, deal.currency)}</span>
                    {isMoving && (
                      <span role="status" className="flex items-center gap-1 text-xs">
                        <Spinner aria-hidden="true" className="size-3" />
                        Moving…
                      </span>
                    )}
                    {!isMoving && deal.status !== 'OPEN' && (
                      <span className="text-xs text-(--ink-soft) capitalize">
                        {deal.status.toLowerCase()}
                      </span>
                    )}
                  </p>
                  <dl className="grid gap-1 text-xs">
                    {customerNames.has(deal.customerId) && (
                      <div>
                        <dt className="sr-only">Customer</dt>
                        <dd>{customerNames.get(deal.customerId)}</dd>
                      </div>
                    )}
                    {deal.expectedCloseDate && (
                      <div>
                        <dt className="sr-only">Expected close date</dt>
                        <dd>
                          Expected close{' '}
                          <time dateTime={deal.expectedCloseDate}>{deal.expectedCloseDate}</time>
                        </dd>
                      </div>
                    )}
                    {deal.ownerUserId && ownerNames.has(deal.ownerUserId) && (
                      <div>
                        <dt className="sr-only">Owner</dt>
                        <dd>{ownerNames.get(deal.ownerUserId)}</dd>
                      </div>
                    )}
                  </dl>
                </PipelineOpportunityCard>
              );
            })}
          </ul>
        ) : (
          <EmptyMessage className="py-5">No opportunities in this stage.</EmptyMessage>
        )}
      </CardContent>
    </Card>
  );
};

const SalesPipeline = ({
  scope,
  permissions,
  pipeline,
}: Readonly<{
  scope: CrmScope;
  permissions: readonly string[];
  pipeline: Pipeline;
}>) => {
  const stages = useCrmStages(scope, true, pipeline.id);
  const deals = useCrmList(scope, 'opportunities', '', '', pipeline.id);
  const customers = useCrmCustomers(scope, permissions.includes('ar:read'));
  const members = useOrganizationMembers(
    permissions.includes('user:read'),
    scope.session,
    scope.organizationId,
  );
  const [movingDeal, setMovingDeal] = useState<{ opportunity: Opportunity; stageId?: string }>();
  const [draggingId, setDraggingId] = useState<string>();
  const move = useMoveOpportunity(scope);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const canWrite = pipeline.isActive && permissions.includes('crm:write');

  if (stages.isError || deals.isError) {
    return (
      <RetryState
        message={getApiErrorMessage(
          stages.error ?? deals.error,
          'Could not load the sales pipeline.',
        )}
        retry={() => {
          if (stages.isError) void stages.refetch();
          if (deals.isError) void deals.refetch();
        }}
      />
    );
  }
  if (stages.isPending || deals.isPending) {
    return (
      <Card>
        <ListSkeleton label="Loading sales pipeline…" />
      </Card>
    );
  }
  if (!stages.data.length && !deals.data.length) {
    return (
      <Card>
        <EmptyMessage heading="No pipeline stages yet">
          {canWrite ? (
            <Link to="/crm/pipeline-stages" search={{ pipelineId: pipeline.id }}>
              Configure pipeline stages
            </Link>
          ) : (
            'Pipeline stages will appear here when configured.'
          )}
        </EmptyMessage>
      </Card>
    );
  }
  if (!deals.data.length && !stages.data.some((stage) => stage.isActive)) {
    return (
      <Card>
        <EmptyMessage>No active pipeline stages or opportunities.</EmptyMessage>
      </Card>
    );
  }

  const stageIds = new Set(stages.data.map(({ id }) => id));
  const pendingMove = move.isPending ? move.variables : undefined;
  const groups = new Map<string, Opportunity[]>();
  for (const deal of deals.data) {
    const stageId = pendingMove?.opportunityId === deal.id ? pendingMove.stage.id : deal.stageId;
    const stageKey = stageIds.has(stageId) ? stageId : '';
    const group = groups.get(stageKey);
    if (group) group.push(deal);
    else groups.set(stageKey, [deal]);
  }
  const sortedStages = [...stages.data].sort(
    (first, second) => first.sortOrder - second.sortOrder || first.code.localeCompare(second.code),
  );
  const activeStages = sortedStages.filter((stage) => stage.isActive);
  const visibleStages = sortedStages.filter((stage) => stage.isActive || groups.has(stage.id));
  const customerNames = new Map(customers.data?.map(({ id, name }) => [id, name]));
  const ownerNames = new Map(members.data?.map((member) => [member.id, memberDisplayName(member)]));
  const draggingDeal = deals.data.find((deal) => deal.id === draggingId);
  const canMove = canWrite && !move.isPending && !movingDeal;
  const columnProps = {
    customerNames,
    ownerNames,
    canWrite: canMove,
    activeStages,
    pendingOpportunityId: pendingMove?.opportunityId,
    onMove: (opportunity: Opportunity) => setMovingDeal({ opportunity }),
  };

  const drop = ({ active, over }: DragEndEvent) => {
    setDraggingId(undefined);
    if (!canMove || !over) return;
    const opportunity = deals.data.find((deal) => deal.id === active.id);
    const stage = activeStages.find((target) => target.id === over.id);
    if (!opportunity || opportunity.status !== 'OPEN' || !stage || stage.id === opportunity.stageId)
      return;

    if (stage.isWon || stage.isLost) {
      setMovingDeal({ opportunity, stageId: stage.id });
      return;
    }

    move.mutate(
      { opportunityId: opportunity.id, stage },
      { onSuccess: () => toast.success('Opportunity moved') },
    );
  };

  return (
    <>
      {move.isError && (
        <div role="alert" className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          {getApiErrorMessage(move.error, 'Could not move the opportunity.')}
          <Button type="button" variant="pill-ghost" onClick={() => move.reset()}>
            Dismiss
          </Button>
        </div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        accessibility={{
          screenReaderInstructions: { draggable: 'Press Enter or Space to open the move menu.' },
        }}
        onDragStart={({ active }) => setDraggingId(String(active.id))}
        onDragCancel={() => setDraggingId(undefined)}
        onDragEnd={drop}
      >
        <div
          role="region"
          aria-label="Opportunities by stage"
          tabIndex={0}
          className="flex min-w-0 items-start gap-4 overflow-x-auto pb-4"
        >
          {visibleStages.map((stage) => (
            <PipelineColumn
              key={stage.id}
              {...columnProps}
              stage={stage}
              name={stage.name}
              opportunities={groups.get(stage.id) ?? []}
            />
          ))}
          {groups.has('') && (
            <PipelineColumn
              {...columnProps}
              name="Stage unavailable"
              opportunities={groups.get('') ?? []}
            />
          )}
        </div>
        <DragOverlay
          dropAnimation={
            globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
              ? null
              : { duration: 220, easing: 'ease-out' }
          }
        >
          {draggingDeal && (
            <Item
              variant="outline"
              className={cn(pipelineCardClass, 'cursor-grabbing shadow-lg')}
              aria-hidden="true"
            >
              <ItemContent className="min-w-0 gap-2">
                <ItemTitle className="max-w-full wrap-break-word">{draggingDeal.name}</ItemTitle>
                <p>{formatCurrencyAmount(draggingDeal.amount, draggingDeal.currency)}</p>
              </ItemContent>
            </Item>
          )}
        </DragOverlay>
      </DndContext>
      {canWrite && movingDeal && (
        <MoveOpportunityDialog
          scope={scope}
          opportunity={movingDeal.opportunity}
          stages={sortedStages}
          initialStageId={movingDeal.stageId}
          onClose={() => setMovingDeal(undefined)}
        />
      )}
    </>
  );
};

export const SalesPipelinePage = () => {
  const access = usePermissions();
  const session = useAuthStore((state) => state.sessionVersion);
  const organizationId = access.data?.organizationId;
  const permissions = access.data?.permissions ?? [];
  let content;

  if (access.isPending) {
    content = (
      <Card>
        <ListSkeleton label="Checking CRM access…" />
      </Card>
    );
  } else if (access.isError) {
    content = (
      <RetryState message="Could not check CRM access." retry={() => void access.refetch()} />
    );
  } else if (organizationId && permissions.includes('crm:read')) {
    content = (
      <PipelinePicker key={session + ':' + organizationId} scope={{ session, organizationId }}>
        {(pipeline) => (
          <SalesPipeline
            key={pipeline.id}
            scope={{ session, organizationId }}
            permissions={permissions}
            pipeline={pipeline}
          />
        )}
      </PipelinePicker>
    );
  } else {
    content = (
      <p role="alert" className="text-sm">
        CRM read access is required for this workspace.
      </p>
    );
  }
  return <DashboardShell pageHeader={header}>{content}</DashboardShell>;
};
