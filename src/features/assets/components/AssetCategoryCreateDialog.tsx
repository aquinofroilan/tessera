import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { AssetCategoryForm } from './AssetCategoryForm';

export const AssetCategoryCreateDialog = () => {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>New category</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogTitle>New asset category</DialogTitle>
        <DialogDescription>Set up a category for similar assets.</DialogDescription>
        <AssetCategoryForm onCancel={() => setOpen(false)} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};
