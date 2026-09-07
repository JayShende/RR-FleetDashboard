"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar as CalendarIcon, Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  combineIstDateTimeLocal,
  formatIstDatePickerLabel,
  formatIstDateTimeLocal,
  formatIstTimePickerLabel,
  fromIstTwelveHour,
  parseIstDateTimeLocal,
  splitIstDateTimeLocal,
  toIstTwelveHour,
  type IstMeridiem,
} from "@/lib/fleet-history/ist-datetime";
import { IST_TIMEZONE } from "@/lib/fleet-history/paths";
import { cn } from "@/lib/utils";

const HOURS_12 = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTES = Array.from({ length: 60 }, (_, minute) =>
  String(minute).padStart(2, "0"),
);
const PERIODS: IstMeridiem[] = ["AM", "PM"];

interface IstDateTimePickerProps {
  id: string;
  heading: string;
  value: string;
  onChange: (value: string) => void;
}

function selectedDateFromValue(value: string): Date | undefined {
  const timestampMs = parseIstDateTimeLocal(value);

  if (timestampMs === null) {
    return undefined;
  }

  return new Date(timestampMs);
}

function TimeColumn({
  values,
  selected,
  labelledBy,
  onSelect,
}: {
  values: string[];
  selected: string | undefined;
  labelledBy: string;
  onSelect: (value: string) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "center" });
  }, [selected]);

  return (
    <ScrollArea className="h-52 w-16">
      <div role="listbox" aria-labelledby={labelledBy} className="flex flex-col p-1">
        {values.map((option) => {
          const isSelected = option === selected;

          return (
            <Button
              key={option}
              ref={isSelected ? selectedRef : undefined}
              type="button"
              size="sm"
              variant={isSelected ? "default" : "ghost"}
              role="option"
              aria-selected={isSelected}
              className="w-full justify-center font-mono"
              onClick={() => onSelect(option)}
            >
              {option}
            </Button>
          );
        })}
      </div>
    </ScrollArea>
  );
}

export function IstDateTimePicker({
  id,
  heading,
  value,
  onChange,
}: IstDateTimePickerProps) {
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const parts = splitIstDateTimeLocal(value);
  const twelveHour = parts ? toIstTwelveHour(parts.hour, parts.minute) : null;
  const selectedDate = selectedDateFromValue(value);
  const dateLabel = formatIstDatePickerLabel(value);
  const timeLabel = formatIstTimePickerLabel(value);
  const dateFieldId = `${id}-date`;
  const timeFieldId = `${id}-time`;
  const hourListId = `${id}-hours`;
  const minuteListId = `${id}-minutes`;
  const periodListId = `${id}-period`;

  function applyDate(nextDate: Date | undefined) {
    if (!nextDate) {
      return;
    }

    const nextDatePart = formatIstDateTimeLocal(nextDate)?.slice(0, 10);

    if (!nextDatePart) {
      return;
    }

    onChange(
      combineIstDateTimeLocal(
        nextDatePart,
        parts?.hour ?? "00",
        parts?.minute ?? "00",
      ),
    );
    setDateOpen(false);
  }

  function applyTwelveHour(
    hour12: string,
    minute: string,
    period: IstMeridiem,
  ) {
    if (!parts) {
      return;
    }

    const converted = fromIstTwelveHour(hour12, minute, period);

    if (!converted) {
      return;
    }

    onChange(combineIstDateTimeLocal(parts.date, converted.hour, converted.minute));
  }

  return (
    <fieldset className="min-w-0 space-y-3 rounded-lg border bg-background p-3">
      <legend className="px-1 text-sm font-medium">{heading}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={dateFieldId}>Date</Label>
          <Popover open={dateOpen} onOpenChange={setDateOpen}>
            <PopoverTrigger
              render={
                <Button
                  id={dateFieldId}
                  variant="outline"
                  data-empty={!dateLabel}
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    "data-[empty=true]:text-muted-foreground",
                  )}
                />
              }
            >
              <CalendarIcon aria-hidden="true" />
              {dateLabel ?? "Select date"}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-0">
              <Calendar
                mode="single"
                timeZone={IST_TIMEZONE}
                selected={selectedDate}
                defaultMonth={selectedDate}
                onSelect={applyDate}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="grid gap-2">
          <Label htmlFor={timeFieldId}>Time</Label>
          <Popover open={timeOpen} onOpenChange={setTimeOpen}>
            <PopoverTrigger
              render={
                <Button
                  id={timeFieldId}
                  variant="outline"
                  disabled={!parts}
                  data-empty={!timeLabel}
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    "data-[empty=true]:text-muted-foreground",
                  )}
                />
              }
            >
              <Clock aria-hidden="true" />
              {timeLabel ?? "Select time"}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-2">
              <div className="flex gap-2">
                <div className="grid gap-1">
                  <p id={hourListId} className="px-1 text-xs text-muted-foreground">
                    Hour
                  </p>
                  <TimeColumn
                    values={HOURS_12}
                    selected={twelveHour?.hour12}
                    labelledBy={hourListId}
                    onSelect={(hour12) =>
                      applyTwelveHour(
                        hour12,
                        twelveHour?.minute ?? "00",
                        twelveHour?.period ?? "AM",
                      )
                    }
                  />
                </div>
                <div className="grid gap-1">
                  <p
                    id={minuteListId}
                    className="px-1 text-xs text-muted-foreground"
                  >
                    Minute
                  </p>
                  <TimeColumn
                    values={MINUTES}
                    selected={twelveHour?.minute}
                    labelledBy={minuteListId}
                    onSelect={(minute) =>
                      applyTwelveHour(
                        twelveHour?.hour12 ?? "12",
                        minute,
                        twelveHour?.period ?? "AM",
                      )
                    }
                  />
                </div>
                <div className="grid gap-1">
                  <p
                    id={periodListId}
                    className="px-1 text-xs text-muted-foreground"
                  >
                    AM/PM
                  </p>
                  <div
                    role="listbox"
                    aria-labelledby={periodListId}
                    className="flex flex-col gap-1 p-1"
                  >
                    {PERIODS.map((period) => {
                      const isSelected = period === twelveHour?.period;

                      return (
                        <Button
                          key={period}
                          type="button"
                          size="sm"
                          variant={isSelected ? "default" : "ghost"}
                          role="option"
                          aria-selected={isSelected}
                          className="w-14 justify-center"
                          onClick={() =>
                            applyTwelveHour(
                              twelveHour?.hour12 ?? "12",
                              twelveHour?.minute ?? "00",
                              period,
                            )
                          }
                        >
                          {period}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </fieldset>
  );
}
