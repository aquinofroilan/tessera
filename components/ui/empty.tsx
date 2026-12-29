import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { HugeiconsIcon } from '@hugeicons/react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

function Empty({ className, ...props }: Readonly<React.ComponentProps<'div'>>) {
  return (
    <div
      data-slot="empty"
      className={cn(
        'flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-xl border-dashed p-6 text-center text-balance',
        className,
      )}
      {...props}
    />
  );
}

function EmptyHeader({ className, ...props }: Readonly<React.ComponentProps<'div'>>) {
  return (
    <div
      data-slot="empty-header"
      className={cn('flex max-w-sm flex-col items-center gap-2', className)}
      {...props}
    />
  );
}

const emptyMediaVariants = cva(
  'mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        icon: "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function EmptyMedia({
  className,
  variant = 'default',
  ...props
}: Readonly<React.ComponentProps<'div'> & VariantProps<typeof emptyMediaVariants>>) {
  return (
    <div
      data-slot="empty-icon"
      data-variant={variant}
      className={cn(emptyMediaVariants({ variant, className }))}
      {...props}
    />
  );
}

function EmptyTitle({ className, ...props }: Readonly<React.ComponentProps<'div'>>) {
  return (
    <div
      data-slot="empty-title"
      className={cn('font-heading text-sm font-medium tracking-tight', className)}
      {...props}
    />
  );
}

function EmptyDescription({ className, ...props }: Readonly<React.ComponentProps<'p'>>) {
  return (
    <p
      data-slot="empty-description"
      className={cn(
        'text-muted-foreground [&>a:hover]:text-primary text-sm/relaxed [&>a]:underline [&>a]:underline-offset-4',
        className,
      )}
      {...props}
    />
  );
}

type EmptyIcon = React.ComponentProps<typeof HugeiconsIcon>['icon'];

type EmptyMessageProps = Readonly<
  React.ComponentProps<'div'> & {
    heading?: string;
    icon?: EmptyIcon;
    action?: Readonly<{
      label: string;
      onClick: () => void;
      icon?: EmptyIcon;
      pending?: boolean;
    }>;
  }
>;

function EmptyMessage({ children, heading, icon, action, ...props }: EmptyMessageProps) {
  return (
    <Empty {...props}>
      <EmptyHeader>
        {icon && (
          <EmptyMedia variant="icon">
            <HugeiconsIcon icon={icon} aria-hidden="true" />
          </EmptyMedia>
        )}
        {heading && <EmptyTitle>{heading}</EmptyTitle>}
        <EmptyDescription>{children}</EmptyDescription>
      </EmptyHeader>
      {action && (
        <EmptyContent>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={action.onClick}
            disabled={action.pending}
          >
            {action.pending && <Spinner className="size-4" />}
            {!action.pending && action.icon && (
              <HugeiconsIcon icon={action.icon} aria-hidden="true" />
            )}
            {action.label}
          </Button>
        </EmptyContent>
      )}
    </Empty>
  );
}

function EmptyContent({ className, ...props }: Readonly<React.ComponentProps<'div'>>) {
  return (
    <div
      data-slot="empty-content"
      className={cn(
        'flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance',
        className,
      )}
      {...props}
    />
  );
}

export { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia, EmptyMessage };
