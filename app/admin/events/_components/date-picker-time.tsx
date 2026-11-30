'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { ChevronDownIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { extractEventDateOnly, hasExplicitEventTime, parseEventDate } from '@/lib/public-events';

export interface DatePickerTimeProps {
  value: string;
  onChange: (nextValue: string) => void;
  defaultTime?: string;
  hideTime?: boolean;
  dateLabel?: string;
  timeLabel?: string;
  dateInputId?: string;
  timeInputId?: string;
  placeholder?: string;
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

function normalizeTimeString(rawTime: string, fallback = '19:30:00'): string {
  const trimmed = rawTime.trim();
  if (!trimmed) return fallback;
  const parts = trimmed.split(':');
  if (parts.length < 2) return fallback;
  const hhNum = Math.min(23, Math.max(0, Number(parts[0]) || 0));
  const mmNum = Math.min(59, Math.max(0, Number(parts[1]) || 0));
  const ssNum = Math.min(59, Math.max(0, Number(parts[2] ?? '00') || 0));
  return `${String(hhNum).padStart(2, '0')}:${String(mmNum).padStart(2, '0')}:${String(ssNum).padStart(2, '0')}`;
}

function parseDateAndTime(
  value: string,
  fallbackTime: string,
): { date: Date | undefined; time: string } {
  const parsed = parseEventDate(value);
  if (!parsed) {
    return { date: undefined, time: fallbackTime };
  }

  const localDate = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  );

  if (!hasExplicitEventTime(value)) {
    return {
      date: localDate,
      time: fallbackTime,
    };
  }

  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  const ss = String(parsed.getSeconds()).padStart(2, '0');

  return {
    date: localDate,
    time: `${hh}:${mm}:${ss}`,
  };
}

function formatLocalDateOnly(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatLocalDateTimeValue(date: Date, time: string): string {
  return `${formatLocalDateOnly(date)}T${normalizeTimeString(time)}`;
}

export function DatePickerTime({
  value,
  onChange,
  defaultTime = '19:30:00',
  hideTime = false,
  dateLabel = 'Tanggal Pementasan',
  timeLabel = 'Waktu',
  dateInputId = 'date-picker-optional',
  timeInputId = 'time-picker-optional',
  placeholder = 'Pilih tanggal',
}: DatePickerTimeProps) {
  const [dateOpen, setDateOpen] = React.useState(false);
  const [draftTime, setDraftTime] = React.useState(() =>
    normalizeTimeString(defaultTime),
  );

  const { date, time } = parseDateAndTime(value, draftTime);
  const [selectedHour = '19', selectedMinute = '30'] = time.split(':');

  const handleDateSelect = (nextDate: Date | undefined) => {
    if (!nextDate) {
      onChange('');
      setDateOpen(false);
      return;
    }

    if (hideTime) {
      onChange(extractEventDateOnly(formatLocalDateOnly(nextDate)));
    } else {
      onChange(formatLocalDateTimeValue(nextDate, time));
    }
    setDateOpen(false);
  };

  const commitTime = (nextHour: string, nextMinute: string) => {
    const nextTime = normalizeTimeString(`${nextHour}:${nextMinute}:00`, defaultTime);
    setDraftTime(nextTime);
    if (date && !hideTime) {
      onChange(formatLocalDateTimeValue(date, nextTime));
    }
  };

  return (
    <FieldGroup
      className={
        hideTime
          ? 'grid grid-cols-1 gap-3'
          : 'grid grid-cols-1 sm:grid-cols-[1fr_11rem] gap-3'
      }
    >
      <Field>
        <FieldLabel htmlFor={dateInputId}>{dateLabel}</FieldLabel>
        <Popover open={dateOpen} onOpenChange={setDateOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              id={dateInputId}
              className="w-full justify-between font-normal cursor-pointer"
            >
              <span>
                {date
                  ? format(date, 'PPP', { locale: idLocale })
                  : placeholder}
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

      {!hideTime && (
        <Field>
          <FieldLabel htmlFor={timeInputId}>{timeLabel}</FieldLabel>
          <div className="flex items-center gap-1.5">
            <Select
              value={selectedHour}
              onValueChange={(nextHour) => commitTime(nextHour, selectedMinute)}
            >
              <SelectTrigger
                id={timeInputId}
                aria-label="Pilih jam"
                className="flex-1 justify-between font-mono tabular-nums cursor-pointer"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-60 min-w-20">
                {HOURS_24.map((hh) => (
                  <SelectItem
                    key={hh}
                    value={hh}
                    className="font-mono tabular-nums"
                  >
                    {hh}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <span className="text-sm font-mono text-muted-foreground select-none">
              :
            </span>

            <Select
              value={selectedMinute}
              onValueChange={(nextMinute) => commitTime(selectedHour, nextMinute)}
            >
              <SelectTrigger
                aria-label="Pilih menit"
                className="flex-1 justify-between font-mono tabular-nums cursor-pointer"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-60 min-w-20">
                {MINUTES_60.map((mm) => (
                  <SelectItem
                    key={mm}
                    value={mm}
                    className="font-mono tabular-nums"
                  >
                    {mm}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </Field>
      )}
    </FieldGroup>
  );
}
