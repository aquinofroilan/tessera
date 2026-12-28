import type { ReactNode } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

type TaxCreateSheetProps = Readonly<{
  trigger: ReactNode;
  title: string;
  description: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  children: ReactNode;
}>;

export function TaxCreateSheet({
  trigger,
  title,
  description,
  open,
  onOpenChange,
  pending,
  children,
}: TaxCreateSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(nextOpen) => !pending && onOpenChange(nextOpen)}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-2xl" showCloseButton={!pending}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
