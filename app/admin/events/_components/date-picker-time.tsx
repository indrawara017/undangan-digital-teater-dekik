'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { ChevronDownIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export interface DatePickerTimeProps {
  value: string;
  onChange: (nextValue: string) => void;
  defaultTime?: string;
}

function normalizeTimeString(rawTime: string, fallback = '10:30:00'): string {
  const trimmed = rawTime.trim();
  if (!trimmed) return fallback;
  const parts = trimmed.split(':');
  if (parts.length < 2) return fallback;
  const hh = parts[0].padStart(2, '0');
  const mm = parts[1].padStart(2, '0');
  const ss = (parts[2] ?? '00').padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function parseDateAndTime(
  value: string,
  fallbackTime: string,
): { date: Date | undefined; time: string } {
  if (!value?.trim()) {
    return { date: undefined, time: fallbackTime };
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { date: undefined, time: fallbackTime };
  }

  const localDate = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  );
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  const ss = String(parsed.getSeconds()).padStart(2, '0');

  return {
    date: localDate,
    time: `${hh}:${mm}:${ss}`,
  };
}

function formatLocalDateTimeValue(date: Date, time: string): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}T${normalizeTimeString(time)}`;
}

export function DatePickerTime({
  value,
  onChange,
  defaultTime = '10:30:00',
}: DatePickerTimeProps) {
  const [open, setOpen] = React.useState(false);
  const [draftTime, setDraftTime] = React.useState(defaultTime);

  const { date, time } = parseDateAndTime(value, draftTime);

  const handleDateSelect = (nextDate: Date | undefined) => {
    if (!nextDate) {
      onChange('');
      setOpen(false);
      return;
    }

    onChange(formatLocalDateTimeValue(nextDate, time));
    setOpen(false);
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = normalizeTimeString(e.target.value, defaultTime);
    setDraftTime(nextTime);
    if (date) {
      onChange(formatLocalDateTimeValue(date, nextTime));
    }
  };

  return (
    <FieldGroup className="grid grid-cols-1 sm:grid-cols-[1fr_9.5rem] gap-3">
      <Field>
        <FieldLabel htmlFor="date-picker-optional">Tanggal Pementasan</FieldLabel>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              id="date-picker-optional"
              className="w-full justify-between font-normal cursor-pointer"
            >
              <span>
                {date
                  ? format(date, 'PPP', { locale: idLocale })
                  : 'Pilih tanggal'}
              </span>
              <ChevronDownIcon data-icon="inline-end" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto overflow-hidden p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              captionLayout="dropdown"
              defaultMonth={date}
              onSelect={handleDateSelect}
            />
          </PopoverContent>
        </Popover>
      </Field>

      <Field>
        <FieldLabel htmlFor="time-picker-optional">Waktu</FieldLabel>
        <Input
          type="time"
          id="time-picker-optional"
          step="1"
          value={time}
          onChange={handleTimeChange}
          className="appearance-none bg-background [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
        />
      </Field>
    </FieldGroup>
  );
}
