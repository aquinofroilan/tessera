import type { ReactNode } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Item, ItemContent } from '@/components/ui/item';
import { cn } from '@/lib/utils';

export const pipelineCardClass = 'border-(--rule) bg-(--card)';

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
      <Item
        ref={setNodeRef}
        variant="outline"
        {...listeners}
        role={canMove ? 'group' : undefined}
        tabIndex={canMove ? 0 : undefined}
        aria-label={canMove ? 'Move ' + name : undefined}
        aria-describedby={canMove ? attributes['aria-describedby'] : undefined}
        aria-disabled={isMoving || undefined}
        className={cn(
          pipelineCardClass,
          'relative',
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
        <ItemContent className="min-w-0 gap-2">{children}</ItemContent>
      </Item>
    </li>
  );
};
