import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyMessage } from '@/components/ui/empty';
import { Spinner } from '@/components/ui/spinner';
import {
  type CrmScope,
  type Opportunity,
  useOpportunityStageHistory,
} from '@/src/features/crm/api/crm';
import { getApiErrorMessage } from '@/src/lib/api-error';

const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const OpportunityStageHistory = ({
  scope,
  opportunity,
}: Readonly<{ scope: CrmScope; opportunity: Opportunity }>) => {
  const headingId = useId();
  const history = useOpportunityStageHistory(scope, opportunity.id);
  const entries = history.data?.pages.flatMap((page) => page.content) ?? [];

  return (
    <section aria-labelledby={headingId} className="grid gap-3 border-t border-(--rule) pt-4">
      <h2 id={headingId} className="font-display text-lg">
        Stage history
      </h2>
      {history.isPending && (
        <p role="status" className="flex items-center gap-2 text-sm text-(--muted)">
          <Spinner className="size-4" aria-hidden="true" />
          Loading stage history…
        </p>
      )}
      {entries.length > 0 && (
        <ol className="divide-y divide-(--rule)">
          {entries.map((entry) => {
            const previousStage = entry.fromStage?.name;
            const initialPlacement = opportunity.sourceLeadId ? 'Converted lead' : 'Initial stage';
            const timestamp = new Date(entry.changedAt);

            return (
              <li key={entry.id} className="grid gap-1 py-2 text-sm">
                <p className="font-medium">
                  {previousStage ?? initialPlacement} <span aria-label="to">→</span>{' '}
                  {entry.toStage.name}
                </p>
                <p className="text-xs text-(--muted)">
                  <time dateTime={entry.changedAt}>{dateTime.format(timestamp)}</time>
                  {' · '}
                  {entry.changedBy.displayName ?? 'Unknown user'}
                </p>
              </li>
            );
          })}
        </ol>
      )}
      {history.isSuccess && entries.length === 0 && (
        <EmptyMessage className="py-4">No stage changes recorded yet.</EmptyMessage>
      )}
      {history.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
          {getApiErrorMessage(history.error, 'Stage history could not be loaded.')}
          <Button
            type="button"
            variant="pill-ghost"
            disabled={history.isFetching}
            onClick={() => {
              if (history.isFetchNextPageError) void history.fetchNextPage();
              else void history.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      )}
      {history.hasNextPage && !history.isError && (
        <Button
          type="button"
          variant="pill-ghost"
          className="justify-self-start"
          disabled={history.isFetching}
          onClick={() => void history.fetchNextPage()}
        >
          {history.isFetchingNextPage && <Spinner className="size-4" aria-hidden="true" />}
          {history.isFetchingNextPage ? 'Loading older changes…' : 'Load older changes'}
        </Button>
      )}
    </section>
  );
};
