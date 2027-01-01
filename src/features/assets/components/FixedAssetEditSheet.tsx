import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import type { FixedAsset } from '../api/assets';
import { FixedAssetForm } from './FixedAssetForm';

export const FixedAssetEditSheet = ({
  asset,
  permissions,
  onClose,
}: Readonly<{ asset: FixedAsset; permissions: readonly string[]; onClose?: () => void }>) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const close = () => {
    if (onClose) onClose();
    else setOpen(false);
  };

  return (
    <Sheet
      open={Boolean(onClose) || open}
      onOpenChange={(nextOpen) => {
        if (saving) return;
        if (nextOpen) setOpen(true);
        else close();
      }}
    >
      {!onClose && (
        <SheetTrigger asChild>
          <Button>Edit asset</Button>
        </SheetTrigger>
      )}
      <SheetContent className="gap-0 overflow-hidden sm:max-w-3xl" showCloseButton={!saving}>
        <SheetHeader>
          <SheetTitle>Edit asset</SheetTitle>
          <SheetDescription>
            {asset.assetNumber} · {asset.name}
          </SheetDescription>
        </SheetHeader>
        <FixedAssetForm
          inSheet
          asset={asset}
          permissions={permissions}
          onSavingChange={setSaving}
          onCancel={close}
          onSaved={() => {
            setSaving(false);
            close();
          }}
        />
      </SheetContent>
    </Sheet>
  );
};
