import { cn } from 'cn';

function Skeleton({ className, ...props }: Readonly<React.ComponentProps<'div'>>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('rounded-md bg-(--paper-2) motion-safe:animate-pulse', className)}
      {...props}
    />
  );
}

const ListSkeleton = ({ label }: Readonly<{ label: string }>) => (
  <div role="status" className="divide-y divide-(--rule-soft)">
    <span className="sr-only">{label}</span>
    {[1, 2, 3].map((row) => (
      <div key={row} className="grid grid-cols-2 gap-4 px-5 py-4 sm:grid-cols-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="hidden h-4 w-2/3 sm:block" />
      </div>
    ))}
  </div>
);

const DetailSkeleton = ({ label }: Readonly<{ label: string }>) => (
  <div role="status" className="space-y-4 px-5 py-6">
    <span className="sr-only">{label}</span>
    <Skeleton className="h-6 w-36 max-w-full" />
    <div className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-3/5" />
    </div>
  </div>
);

export { Skeleton, ListSkeleton, DetailSkeleton };
