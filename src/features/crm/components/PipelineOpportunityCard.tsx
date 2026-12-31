import type { ReactNode } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';

export const pipelineCardClass =
  'grid gap-2 rounded-lg border border-(--rule) bg-(--card) p-3 text-sm';

export const PipelineOpportunityCard = ({
  id,
  name,
  stageId,
  canMove,
  isMoving,
  onMove,
  children,
}: Readonly<{
  id: string;
  name: string;
  stageId: string;
  canMove: boolean;
  isMoving: boolean;
  onMove: () => void;
  children: ReactNode;
}>) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id,
    data: { stageId },
    disabled: !canMove,
  });

  return (
    <li>
      <div
        ref={setNodeRef}
        {...listeners}
        role={canMove ? 'group' : undefined}
        tabIndex={canMove ? 0 : undefined}
        aria-label={canMove ? 'Move ' + name : undefined}
        aria-describedby={canMove ? attributes['aria-describedby'] : undefined}
        aria-disabled={isMoving || undefined}
        className={cn(
          pipelineCardClass,
          canMove && 'cursor-grab touch-none active:cursor-grabbing',
          isMoving && 'cursor-wait opacity-70',
          isDragging && 'opacity-35',
        )}
        onKeyDown={(event) => {
          if (!canMove || event.target !== event.currentTarget) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onMove();
          }
        }}
      >
        {children}
      </div>
    </li>
  );
};
