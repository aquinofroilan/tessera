import { useState, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { VendorForm } from './VendorForm';

export function VendorCreateSheet({ trigger }: Readonly<{ trigger: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => !saving && setOpen(nextOpen)}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-3xl" showCloseButton={!saving}>
        <SheetHeader>
          <SheetTitle>Add a vendor</SheetTitle>
          <SheetDescription>Add a supplier for purchase requests and orders.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <VendorForm
            onSavingChange={setSaving}
            onSaved={(vendor) => {
              setOpen(false);
              void navigate({
                to: '/procurement/vendors/$vendorId',
                params: { vendorId: vendor.id },
              });
            }}
            onCancel={() => setOpen(false)}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
