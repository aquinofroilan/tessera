import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from '@/components/ui/hugeicons';
import { Spinner } from '@/components/ui/spinner';
import { useReactivateTaxGroup } from '@/src/features/finance/api/taxGroups';
import type { TaxGroupResponse } from '@/src/features/finance/types/taxGroups';
import { toastApiError } from '@/src/lib/api-error';

export const TaxGroupReactivateButton = ({
  group,
  size,
}: Readonly<{ group: TaxGroupResponse; size?: 'sm' }>) => {
  const mutation = useReactivateTaxGroup();

  const reactivate = () => {
    if (mutation.isPending) return;
    mutation.mutate(group.id, {
      onSuccess: () => {
        toast.success('Tax group reactivated');
      },
      onError: (error) => {
        toastApiError(error, 'The tax group could not be reactivated. Try again.');
      },
    });
  };

  return (
    <Button
      type="button"
      variant="pill-ghost"
      size={size}
      disabled={mutation.isPending}
      aria-label={`${mutation.isPending ? 'Reactivating' : 'Reactivate'} ${group.name}`}
      onClick={reactivate}
    >
      {mutation.isPending ? <Spinner className="size-4" /> : <CheckCircle2 size={14} />}
      {mutation.isPending ? 'Reactivating…' : 'Reactivate'}
    </Button>
  );
};
