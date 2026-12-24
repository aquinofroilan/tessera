import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { CalendarClock } from '@/components/ui/hugeicons';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

type DatePickerProps = Readonly<{
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minDate?: Date;
  clearable?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}>;

function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Choose a date',
  minDate,
  clearable = false,
  disabled = false,
  invalid = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = value ? parseISO(value) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="pill-ghost"
          aria-invalid={invalid}
          aria-haspopup="dialog"
          aria-expanded={open}
          disabled={disabled}
          className="h-auto min-h-11 w-full justify-between rounded-[10px] border border-(--rule) bg-(--card) px-3.5 py-3 text-left text-[14.5px] font-normal text-(--ink) hover:border-(--muted-2) hover:bg-(--card) aria-invalid:border-(--accent)"
        >
          <span>{selectedDate ? format(selectedDate, 'PPP') : placeholder}</span>
          <CalendarClock className="size-4 text-(--muted)" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto rounded-none border border-(--rule) p-0 shadow-lg ring-0"
      >
        <Calendar
          mode="single"
          defaultMonth={selectedDate}
          selected={selectedDate}
          onSelect={(date) => {
            if (date) {
              onChange(format(date, 'yyyy-MM-dd'));
              setOpen(false);
            }
          }}
          disabled={minDate ? { before: minDate } : undefined}
          autoFocus
        />
        {clearable && value ? (
          <Button
            type="button"
            variant="pill-ghost"
            size="sm"
            className="self-end text-(--muted)"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
          >
            Clear date
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export { DatePicker };
