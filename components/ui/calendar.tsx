import { useEffect, useRef } from 'react';
import { DayPicker, getDefaultClassNames, type DayButton } from 'react-day-picker';
import { ArrowLeft, ArrowRight } from '@/components/ui/hugeicons';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  components,
  ...props
}: Readonly<React.ComponentProps<typeof DayPicker>>) {
  const defaultClassNames = getDefaultClassNames();

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('w-fit bg-(--card) p-3 [--cell-size:2.25rem]', className)}
      classNames={{
        root: cn('w-fit', defaultClassNames.root),
        months: cn('relative flex flex-col gap-4', defaultClassNames.months),
        month: cn('flex w-full flex-col gap-3', defaultClassNames.month),
        nav: cn(
          'absolute inset-x-0 top-0 flex items-center justify-between',
          defaultClassNames.nav,
        ),
        button_previous: cn(
          buttonVariants({ variant: 'pill-ghost', size: 'icon-sm' }),
          'z-10',
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: 'pill-ghost', size: 'icon-sm' }),
          'z-10',
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          'flex h-8 w-full items-center justify-center px-9',
          defaultClassNames.month_caption,
        ),
        caption_label: cn('text-sm font-medium text-(--ink)', defaultClassNames.caption_label),
        month_grid: cn('w-full border-collapse', defaultClassNames.month_grid),
        weekdays: cn('flex', defaultClassNames.weekdays),
        weekday: cn(
          'flex-1 rounded-md text-center text-xs font-normal text-(--muted)',
          defaultClassNames.weekday,
        ),
        week: cn('mt-1 flex w-full', defaultClassNames.week),
        day: cn('relative flex-1 p-0 text-center', defaultClassNames.day),
        day_button: cn(
          'inline-flex size-[var(--cell-size)] items-center justify-center rounded-md text-sm text-(--ink) hover:bg-(--paper-2) focus-visible:ring-2 focus-visible:ring-(--ink) aria-selected:bg-(--ink) aria-selected:text-(--paper) disabled:pointer-events-none disabled:opacity-40',
          defaultClassNames.day_button,
        ),
        today: cn('font-semibold', defaultClassNames.today),
        outside: cn('text-(--muted-2)', defaultClassNames.outside),
        disabled: cn('text-(--muted-2) opacity-50', defaultClassNames.disabled),
        hidden: cn('invisible', defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? (
            <ArrowLeft size={16} aria-hidden="true" />
          ) : (
            <ArrowRight size={16} aria-hidden="true" />
          ),
        DayButton: CalendarDayButton,
        ...components,
      }}
      {...props}
    />
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}: Readonly<React.ComponentProps<typeof DayButton>>) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={modifiers.selected && !modifiers.range_start && !modifiers.range_end}
      className={cn(
        'size-[var(--cell-size)] rounded-md p-0 font-normal data-[selected-single=true]:bg-(--ink) data-[selected-single=true]:text-(--paper)',
        className,
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
