/**
 * The office's own calendar, for admins to subscribe to.
 *
 * Admins pick dates in their own calendar, not in this app. On 10 Dec 2026
 * two groups had the room the same night: a private workshop had been
 * confirmed here, then a talk was dated on Luma by someone who couldn't see
 * it. A feed in the calendar people already look at puts every booking of the
 * room next to their own week, private ones included and titled — it's only
 * served to admins.
 *
 * Subscribed, not sent: a feed keeps up with changes and cancellations by
 * itself, where an invitation per event would need its own cancel and
 * update mail every time. Every entry is TRANSPARENT so an admin doesn't
 * look busy for events they aren't going to.
 */

import type { InferSelectModel } from "drizzle-orm";
import type { events } from "@/db";
import { buildIcsCalendar, IcsEvent } from "./ics";
import { makeToken } from "./tokens";
import { appUrl } from "./auth";
import { isCoworkingDay } from "./coworking";

type EventRow = InferSelectModel<typeof events>;

const TYPE_LABEL: Record<string, string> = {
  talk: "Talk",
  social: "Social",
  reading_group: "Reading group",
  workshop: "Workshop",
  unconference: "Unconference",
  themed_coworking: "Co-working day",
  other: "Event",
};

function minutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function officeCalendarEvent(e: EventRow, address: string): IcsEvent {
  const kind = TYPE_LABEL[e.type] ?? "Event";
  const title = `${e.isPrivate ? "[Private] " : ""}${e.title}`;
  const base: IcsEvent = {
    uid: `office-event-${e.id}@office.effectiefaltruisme.nl`,
    title,
    description: [
      `${kind} at the EA Netherlands office.`,
      e.isPrivate ? "Private: members see the room as booked, without the title." : null,
      isCoworkingDay(e.type) ? "Closes the office to general desk booking." : null,
      e.url ? `Event page: ${e.url}` : null,
      "",
      `Manage: ${appUrl()}/admin/events`,
    ]
      .filter((l) => l !== null)
      .join("\n"),
    location: address,
    url: e.url ?? `${appUrl()}/admin/events`,
    date: e.date,
    organiserEmail: process.env.EMAIL_FROM?.match(/<([^>]+)>/)?.[1] ?? "office@effectiefaltruisme.nl",
    transparent: true,
  };
  if (!e.startsAt) return base;
  const duration =
    e.endsAt && minutes(e.endsAt) > minutes(e.startsAt)
      ? minutes(e.endsAt) - minutes(e.startsAt)
      : 120;
  return { ...base, startTime: e.startsAt, durationMinutes: duration };
}

export function officeCalendarIcs(rows: EventRow[], address: string): string {
  return buildIcsCalendar(
    rows.map((e) => officeCalendarEvent(e, address)),
    "PUBLISH",
    "EA Netherlands office"
  );
}

/** A long-lived link: it's a subscription. The route still checks the person
 *  is an admin on every fetch, so stepping down ends it. */
export function officeCalendarUrl(userId: string): string {
  const token = makeToken(
    "office_calendar",
    userId,
    new Date(Date.now() + 10 * 365 * 24 * 60 * 60 * 1000)
  );
  return `${appUrl()}/calendar/office/${token}.ics`;
}
