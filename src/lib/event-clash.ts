// Whether two events want the room at the same time. Pure, so the Luma sync,
// the admin queue and their tests all ask the same question the same way.
//
// There is one room. A missing start time means the feed or the form didn't
// say, which we read as "all day": it can't be shown not to clash, so it
// does. A start with no end runs to the end of the day for the same reason.

export type Timed = {
  date: string;
  startsAt: string | null;
  endsAt: string | null;
};

const DAY_START = "00:00";
const DAY_END = "24:00";

function span(e: Timed): [string, string] {
  if (!e.startsAt) return [DAY_START, DAY_END];
  return [e.startsAt, e.endsAt && e.endsAt > e.startsAt ? e.endsAt : DAY_END];
}

/** True when `a` and `b` overlap. Back-to-back (one ends at 19:00, the next
 *  starts at 19:00) is not a clash. "HH:MM" strings compare correctly. */
export function eventsClash(a: Timed, b: Timed): boolean {
  if (a.date !== b.date) return false;
  const [aStart, aEnd] = span(a);
  const [bStart, bEnd] = span(b);
  return aStart < bEnd && bStart < aEnd;
}

/** "Title · 17:30–19:00", for saying what something clashes with. */
export function clashLabel(e: Timed & { title: string }): string {
  if (!e.startsAt) return `${e.title} (all day)`;
  return `${e.title} · ${e.startsAt}${e.endsAt ? `–${e.endsAt}` : ""}`;
}
