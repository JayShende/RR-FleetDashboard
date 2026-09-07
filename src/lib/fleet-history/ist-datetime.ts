import { IST_TIMEZONE } from "./paths";

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DATE_TIME_LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

function partValue(
  parts: Intl.DateTimeFormatPart[],
  type: Intl.DateTimeFormatPartTypes,
): string | undefined {
  return parts.find((part) => part.type === type)?.value;
}

/** Formats a UTC instant as an `input[type=datetime-local]` value in IST. */
export function formatIstDateTimeLocal(date: Date): string | null {
  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const year = partValue(parts, "year");
  const month = partValue(parts, "month");
  const day = partValue(parts, "day");
  const hour = partValue(parts, "hour")?.padStart(2, "0");
  const minute = partValue(parts, "minute")?.padStart(2, "0");

  if (!year || !month || !day || !hour || !minute) {
    return null;
  }

  return `${year}-${month}-${day}T${hour}:${minute}`;
}

/**
 * Parses a datetime-local wall clock as IST (UTC+05:30), not the browser timezone.
 */
export function parseIstDateTimeLocal(value: string): number | null {
  const match = DATE_TIME_LOCAL_PATTERN.exec(value.trim());

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const utcMs = Date.UTC(year, month - 1, day, hour, minute) - IST_OFFSET_MS;

  if (!Number.isFinite(utcMs)) {
    return null;
  }

  return utcMs;
}

export interface IstDateTimeParts {
  date: string;
  hour: string;
  minute: string;
}

/** Splits an IST datetime-local value into date, hour, and minute parts. */
export function splitIstDateTimeLocal(value: string): IstDateTimeParts | null {
  const timestampMs = parseIstDateTimeLocal(value);

  if (timestampMs === null) {
    return null;
  }

  const formatted = formatIstDateTimeLocal(new Date(timestampMs));

  if (!formatted) {
    return null;
  }

  const [date, time] = formatted.split("T");
  const [hour, minute] = (time ?? "").split(":");

  if (!date || !hour || !minute) {
    return null;
  }

  return {
    date,
    hour: hour.padStart(2, "0"),
    minute: minute.padStart(2, "0"),
  };
}

/** Combines IST calendar date and clock parts into a datetime-local string. */
export function combineIstDateTimeLocal(
  date: string,
  hour: string,
  minute: string,
): string {
  return `${date}T${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`;
}

/** Formats a UTC instant for operator display in IST. */
export function formatIstTimestamp(isoTimestamp: string | null | undefined): string | null {
  if (!isoTimestamp) {
    return null;
  }

  const timestamp = Date.parse(isoTimestamp);

  if (!Number.isFinite(timestamp)) {
    return null;
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(timestamp));
}

/** Formats an IST datetime-local value as a date-only picker label. */
export function formatIstDatePickerLabel(value: string): string | null {
  const timestampMs = parseIstDateTimeLocal(value);

  if (timestampMs === null) {
    return null;
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    dateStyle: "medium",
  }).format(new Date(timestampMs));
}

export type IstMeridiem = "AM" | "PM";

export interface IstTwelveHourTime {
  hour12: string;
  minute: string;
  period: IstMeridiem;
}

function padClockPart(value: number): string {
  return String(value).padStart(2, "0");
}

/** Converts a 24-hour IST clock to 12-hour hour, minute, and AM/PM. */
export function toIstTwelveHour(
  hour24: string,
  minute: string,
): IstTwelveHourTime | null {
  const hour = Number(hour24);
  const minuteValue = Number(minute);

  if (
    !Number.isInteger(hour) ||
    hour < 0 ||
    hour > 23 ||
    !Number.isInteger(minuteValue) ||
    minuteValue < 0 ||
    minuteValue > 59
  ) {
    return null;
  }

  const period: IstMeridiem = hour < 12 ? "AM" : "PM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;

  return {
    hour12: String(hour12),
    minute: padClockPart(minuteValue),
    period,
  };
}

/** Converts a 12-hour IST clock back to 24-hour hour and minute strings. */
export function fromIstTwelveHour(
  hour12: string,
  minute: string,
  period: IstMeridiem,
): { hour: string; minute: string } | null {
  const hour = Number(hour12);
  const minuteValue = Number(minute);

  if (
    !Number.isInteger(hour) ||
    hour < 1 ||
    hour > 12 ||
    !Number.isInteger(minuteValue) ||
    minuteValue < 0 ||
    minuteValue > 59
  ) {
    return null;
  }

  let hour24 = hour % 12;

  if (period === "PM") {
    hour24 += 12;
  }

  return {
    hour: padClockPart(hour24),
    minute: padClockPart(minuteValue),
  };
}

/** Formats an IST datetime-local value as a 12-hour time picker label. */
export function formatIstTimePickerLabel(value: string): string | null {
  const parts = splitIstDateTimeLocal(value);

  if (!parts) {
    return null;
  }

  const twelveHour = toIstTwelveHour(parts.hour, parts.minute);

  if (!twelveHour) {
    return null;
  }

  return `${twelveHour.hour12}:${twelveHour.minute} ${twelveHour.period}`;
}
