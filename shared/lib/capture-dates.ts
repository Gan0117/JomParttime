const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string | null | undefined): value is string {
  if (!value || !DATE_REGEX.test(value)) {
    return false;
  }

  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Expands extracted single-day or multi-day shift dates into an ordered,
 * deduplicated list of YYYY-MM-DD strings, capped at `maxDays` (default 14).
 */
export function expandExtractedJobDates(
  input: {
    jobDate?: string | null;
    endDate?: string | null;
    jobDates?: string[] | null;
  },
  maxDays = 14
): string[] {
  const cap = Math.max(1, maxDays);

  if (Array.isArray(input.jobDates) && input.jobDates.length > 0) {
    const validUnique = Array.from(
      new Set(input.jobDates.filter((d) => isValidIsoDate(d)))
    ).sort();

    if (validUnique.length > 0) {
      return validUnique.slice(0, cap);
    }
  }

  const startValid = isValidIsoDate(input.jobDate) ? input.jobDate : null;
  const endValid = isValidIsoDate(input.endDate) ? input.endDate : null;

  if (startValid && endValid && endValid >= startValid) {
    const [sy, sm, sd] = startValid.split("-").map(Number);
    const [ey, em, ed] = endValid.split("-").map(Number);
    const cursor = new Date(Date.UTC(sy, sm - 1, sd));
    const endUtc = Date.UTC(ey, em - 1, ed);
    const dates: string[] = [];

    while (cursor.getTime() <= endUtc && dates.length < cap) {
      const yyyy = cursor.getUTCFullYear();
      const mm = String(cursor.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(cursor.getUTCDate()).padStart(2, "0");
      dates.push(`${yyyy}-${mm}-${dd}`);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return dates;
  }

  if (startValid) {
    return [startValid];
  }

  return [];
}
