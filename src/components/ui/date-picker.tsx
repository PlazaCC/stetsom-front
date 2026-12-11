"use client";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarDays, X } from "lucide-react";
import { Temporal } from "@js-temporal/polyfill";
import { TZDate } from "react-day-picker";
import { useState } from "react";

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  clearable?: boolean;
  error?: string;
  minDate?: string;
  maxDate?: string;
}

export function DatePicker({
  value,
  onChange,
  label,
  clearable = false,
  error,
  minDate,
  maxDate,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = (() => {
    try {
      const date = Temporal.PlainDate.from(value);
      if (date.toString() !== value) return undefined;
      return new TZDate(date.year, date.month - 1, date.day, "UTC");
    } catch {
      return undefined;
    }
  })();
  const display = selected
    ? new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(selected)
    : "Selecione a data";
  const dateFromValue = (dateValue: string | undefined) => {
    if (!dateValue) return undefined;
    try {
      const date = Temporal.PlainDate.from(dateValue);
      return new TZDate(date.year, date.month - 1, date.day, "UTC");
    } catch {
      return undefined;
    }
  };
  const min = dateFromValue(minDate);
  const max = dateFromValue(maxDate);

  return (
    <div className="flex w-full min-w-0 gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              aria-label={label + ": " + display}
              aria-invalid={Boolean(error)}
              className="h-9 min-w-0 flex-1 justify-start rounded-md px-3 text-left font-normal"
            />
          }
        >
          <CalendarDays />
          <span className="truncate">{display}</span>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(date) => {
              if (!date) return;
              onChange(
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
              );
              setOpen(false);
            }}
            timeZone="UTC"
            disabled={
              min || max
                ? (date) => Boolean((min && date < min) || (max && date > max))
                : undefined
            }
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {clearable && value && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={"Limpar " + label}
          onClick={() => onChange("")}
        >
          <X />
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
