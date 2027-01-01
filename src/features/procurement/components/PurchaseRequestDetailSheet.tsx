import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { usePurchaseRequest } from '../api/purchaseOrders';
import { PurchaseRequestActions, PurchaseRequestDetails } from './PurchaseRequestDetails';

export const PurchaseRequestDetailSheet = ({
  requestId,
  requestNumber,
  onClose,
  onCloseAutoFocus,
}: Readonly<{
  requestId: string;
  requestNumber: string;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}>) => {
  const query = usePurchaseRequest(requestId);
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        className="gap-0 overflow-hidden sm:max-w-3xl"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <SheetHeader>
          <SheetTitle>{query.data?.prNumber ?? requestNumber}</SheetTitle>
          <SheetDescription>
            Review requested items, routing details, and approval decisions.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <PurchaseRequestDetails query={query} showActions={false} />
        </div>
        <SheetFooter className="shrink-0 empty:hidden">
          {query.data && <PurchaseRequestActions request={query.data} />}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
