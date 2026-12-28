import { useState, type ReactNode } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { PurchaseOrderForm } from './PurchaseOrderForm';

export function PurchaseOrderCreateSheet({ trigger }: Readonly<{ trigger: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => !saving && setOpen(nextOpen)}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-3xl" showCloseButton={!saving}>
        <SheetHeader>
          <SheetTitle>Create purchase order</SheetTitle>
          <SheetDescription>
            Add an active vendor, warehouse, dates, and one or more product lines.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <PurchaseOrderForm onCancel={() => setOpen(false)} onSavingChange={setSaving} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
