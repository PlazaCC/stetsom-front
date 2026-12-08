"use client";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Temporal } from "@js-temporal/polyfill";
import { TZDate } from "react-day-picker";
import { CalendarDays, X } from "lucide-react";
import { useId, useState } from "react";

interface DateTimePickerProps {
  value: string;
  onChange: (value: string) => void;
  timeZone: string;
  label: string;
  clearable?: boolean;
  error?: string;
  dataFieldPath?: string;
}

function toZonedDateTime(value: string, timeZone: string) {
  if (!value) return null;
  try {
    return Temporal.Instant.from(value).toZonedDateTimeISO(timeZone);
  } catch {
    return null;
  }
}

function fromLocalDateTime(
  date: Temporal.PlainDate,
  time: string,
  timeZone: string,
  source: Temporal.ZonedDateTime | null,
) {
  const [hour, minute] = time.split(":").map(Number);
  return Temporal.ZonedDateTime.from(
    {
      timeZone,
      year: date.year,
      month: date.month,
      day: date.day,
      hour,
      minute,
      second: source?.second ?? 0,
      millisecond: source?.millisecond ?? 0,
      microsecond: source?.microsecond ?? 0,
      nanosecond: source?.nanosecond ?? 0,
    },
    { disambiguation: "reject" },
  )
    .toInstant()
    .toString({ smallestUnit: "millisecond" });
}

export function DateTimePicker({
  value,
  onChange,
  timeZone,
  label,
  clearable = false,
  error,
  dataFieldPath,
}: DateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [timeError, setTimeError] = useState("");
  const [pendingDate, setPendingDate] = useState<Temporal.PlainDate | null>(
    null,
  );
  const [pendingTime, setPendingTime] = useState<string | null>(null);
  const timeInputId = useId();
  const zoned = toZonedDateTime(value, timeZone);
  const selectedDate = pendingDate
    ? new TZDate(
        pendingDate.year,
        pendingDate.month - 1,
        pendingDate.day,
        timeZone,
      )
    : zoned
      ? new TZDate(zoned.year, zoned.month - 1, zoned.day, timeZone)
      : undefined;
  const time =
    pendingTime ??
    (zoned
      ? `${String(zoned.hour).padStart(2, "0")}:${String(zoned.minute).padStart(2, "0")}`
      : "09:00");
  const display =
    value && !zoned
      ? "Data inválida"
      : selectedDate
        ? new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "medium",
            timeZone,
          }).format(selectedDate)
        : "Selecione a data";

  function selectDate(selected: Date | undefined) {
    if (!selected) return;
    const plainDate = Temporal.PlainDate.from({
      year: selected.getFullYear(),
      month: selected.getMonth() + 1,
      day: selected.getDate(),
    });
    setPendingDate(plainDate);
    let valid = true;
    try {
      onChange(fromLocalDateTime(plainDate, time, timeZone, zoned));
      setPendingDate(null);
      setPendingTime(null);
      setTimeError("");
    } catch {
      valid = false;
      setTimeError(
        "Esse horário não existe ou ocorre duas vezes nesta data. Ajuste o horário para continuar.",
      );
    }
    if (valid) setOpen(false);
  }

  function selectTime(nextTime: string) {
    if (!zoned && !pendingDate) return;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nextTime)) return;
    setPendingTime(nextTime);
    const date =
      pendingDate ?? zoned?.toPlainDate() ?? Temporal.Now.plainDateISO();
    try {
      onChange(fromLocalDateTime(date, nextTime, timeZone, zoned));
      setPendingDate(null);
      setPendingTime(null);
      setTimeError("");
    } catch {
      setTimeError(
        "Esse horário não existe ou ocorre duas vezes neste fuso. Escolha outro horário.",
      );
    }
  }

  const invalidValue = Boolean(value) && !zoned;
  const shownError =
    error ||
    timeError ||
    (invalidValue
      ? "A data e a hora salvas são inválidas. Escolha uma data e um horário para substituir."
      : "");
  const errorId = dataFieldPath ? `${dataFieldPath}-error` : undefined;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-md border border-input bg-muted/20 p-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              aria-label={label + ": " + display}
              aria-invalid={Boolean(shownError)}
              aria-describedby={shownError ? errorId : undefined}
              data-field-path={dataFieldPath}
              className="h-9 w-full min-w-0 justify-start rounded-md px-3 text-left font-normal"
            />
          }
        >
          <CalendarDays />
          <span className="truncate">{display}</span>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={selectDate}
            timeZone={timeZone}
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
          onClick={() => {
            setPendingDate(null);
            setPendingTime(null);
            setTimeError("");
            onChange("");
          }}
        >
          <X />
        </Button>
      )}
      <div className="col-span-2 min-w-0">
        <label
          htmlFor={timeInputId}
          className="mb-1 block text-xs text-muted-foreground"
        >
          Horário
        </label>
        <Input
          id={timeInputId}
          type="time"
          step={60}
          aria-label={`Horário de ${label}`}
          aria-invalid={Boolean(shownError)}
          aria-describedby={shownError ? errorId : undefined}
          data-field-path={dataFieldPath}
          value={time}
          disabled={!zoned && !pendingDate}
          onChange={(event) => selectTime(event.target.value)}
          className="h-9 w-full rounded-md bg-card px-3 text-sm"
        />
      </div>
      <p className="col-span-2 min-w-0 truncate text-xs text-muted-foreground">
        Fuso: {timeZone}
      </p>
      {shownError && (
        <p
          role="alert"
          aria-live="polite"
          id={errorId}
          className="col-span-2 text-sm text-destructive"
        >
          {shownError}
        </p>
      )}
    </div>
  );
}

export function dateTimeToLocalParts(value: string, timeZone: string) {
  const zoned = toZonedDateTime(value, timeZone);
  return zoned
    ? {
        date: zoned.toPlainDate().toString(),
        time:
          String(zoned.hour).padStart(2, "0") +
          ":" +
          String(zoned.minute).padStart(2, "0"),
      }
    : { date: "", time: "" };
}
