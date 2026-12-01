import { formatDayLong, todayAms } from "@/lib/dates";

/**
 * "No first visits between these dates" — two dates set at /admin/settings,
 * for when nobody will be in to welcome a newcomer (James's holidays).
 *
 * This is the hard counterpart to holiday mode in `away.ts`. That one is
 * about nobody *reading the queue* and never blocks anything; this one is
 * about nobody being *in the office* to show a first-timer around, so those
 * days stop being offered on /join and a request for one is refused.
 *
 * Both dates are inclusive: `to` is the last day without first visits. Once
 * `to` has passed the pause is simply over, so it switches itself off like
 * holiday mode does and nobody has to remember to clear it.
 *
 * Only /join is paused. A member bringing a guest for "their first visit" is
 * there to welcome them, so that form is left alone.
 */
export type FirstVisitPause = {
  from: string;
  to: string;
  /** "Monday 21 December 2026 to Monday 4 January 2027" */
  range: string;
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function firstVisitPause(
  from: string,
  to: string,
  today: string = todayAms()
): FirstVisitPause | null {
  if (!ISO.test(from) || !ISO.test(to) || from > to) return null;
  // ISO dates compare lexicographically, as everywhere else in this app.
  if (to < today) return null;
  return {
    from,
    to,
    range: from === to ? formatDayLong(from) : `${formatDayLong(from)} to ${formatDayLong(to)}`,
  };
}

export function isPaused(pause: FirstVisitPause | null, day: string): boolean {
  return !!pause && day >= pause.from && day <= pause.to;
}

/** Shown on /join and as the error when someone picks a day inside it. */
export function pauseSentence(pause: FirstVisitPause): string {
  return pause.from === pause.to
    ? `We're not taking first visits on ${pause.range}, as nobody will be in to welcome you. Any other day works.`
    : `We're not taking first visits from ${pause.range}, as nobody will be in to welcome you. Pick a day before or after.`;
}
