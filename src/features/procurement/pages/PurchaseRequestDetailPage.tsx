import { Link, useParams } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { DashboardShell } from '@/src/features/dashboard/components/DashboardShell';
import { usePurchaseRequest } from '../api/purchaseOrders';
import { PurchaseRequestDetails } from '../components/PurchaseRequestDetails';

export const PurchaseRequestDetailPage = () => {
  const { requestId } = useParams({ from: '/protected/procurement/purchase-requests/$requestId' });
  const query = usePurchaseRequest(requestId);
  return (
    <DashboardShell
      pageHeader={{
        title: query.data?.prNumber ?? 'Purchase request',
        description: 'Review requested items, routing details, and approval decisions.',
        actions: (
          <Button variant="outline" asChild>
            <Link to="/procurement/purchase-requests">Back to requests</Link>
          </Button>
        ),
      }}
    >
      <PurchaseRequestDetails query={query} />
    </DashboardShell>
  );
};
