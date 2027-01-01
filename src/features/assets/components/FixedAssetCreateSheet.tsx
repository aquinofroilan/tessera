import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { FixedAssetForm } from './FixedAssetForm';

export const FixedAssetCreateSheet = ({
  permissions,
}: Readonly<{ permissions: readonly string[] }>) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!saving) setOpen(nextOpen);
      }}
    >
      <SheetTrigger asChild>
        <Button>New asset</Button>
      </SheetTrigger>
      <SheetContent className="gap-0 overflow-hidden sm:max-w-3xl" showCloseButton={!saving}>
        <SheetHeader>
          <SheetTitle>New asset</SheetTitle>
          <SheetDescription>
            Register an acquisition and set its depreciation terms.
          </SheetDescription>
        </SheetHeader>
        <FixedAssetForm
          inSheet
          permissions={permissions}
          onSavingChange={setSaving}
          onCancel={() => setOpen(false)}
          onSaved={(asset) => {
            setSaving(false);
            setOpen(false);
            void navigate({ to: '/assets/$assetId', params: { assetId: asset.id } });
          }}
        />
      </SheetContent>
    </Sheet>
  );
};
