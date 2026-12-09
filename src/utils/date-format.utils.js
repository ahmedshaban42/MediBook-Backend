import { DateTime } from "luxon";

const CAIRO = "Africa/Cairo";
const DATE_TIME_FORMAT = "ccc, dd LLL yyyy, hh:mm a";
const DATE_FORMAT = "ccc, dd LLL yyyy";

const parse = (value, zone) => {
  if (value instanceof Date) return DateTime.fromJSDate(value, { zone });
  return DateTime.fromISO(String(value), { zone });
};

export const formatDateTimeIn = (value, zone = CAIRO) => {
  const dt = parse(value, zone);
  return dt.isValid ? dt.setZone(zone).toFormat(DATE_TIME_FORMAT) : "";
};

export const formatCairoDate = (value) => {
  const dt = parse(value, CAIRO);
  return dt.isValid ? dt.setZone(CAIRO).toFormat(DATE_FORMAT) : "";
};

export const formatCairoDateTime = (value) => formatDateTimeIn(value, CAIRO);

