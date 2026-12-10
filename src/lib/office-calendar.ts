/**
 * Every event at the office, in every admin's own calendar.
 *
 * On 10 Dec 2026 two groups had the room the same night: a private workshop
 * confirmed here, then a talk dated on Luma by someone who couldn't see it.
 * Admins pick dates in their own calendar, so that's where the room's
 * bookings need to be — sent the same way as the hosting invite for a first
 * visit (`visit-invite.ts`): an email with an invitation to accept, an
 * update with the same UID when the time or title changes, and a
 * cancellation that takes it back out.
 *
 * Entries are TRANSPARENT: an event in the room isn't one the admin is
 * necessarily going to, so it mustn't make them look busy.
 *
 * Only for events today or later. A backfilled event from last month, or the
 * Luma sync settling an old one, is history and nobody's calendar needs it.
 */

import { db, events, users } from "@/db";
import { and, asc, eq, gte } from "drizzle-orm";
import { appUrl } from "./auth";
import { formatDayLong, todayAms } from "./dates";
import { link, sendEmail } from "./email";
import { buildIcsCalendar, IcsEvent } from "./ics";
import { getSettings } from "./settings";
import { isCoworkingDay } from "./coworking";

type EventRow = typeof events.$inferSelect;
type User = typeof users.$inferSelect;
type Change = "new" | "update" | "cancel";

const TYPE_LABEL: Record<string, string> = {
  talk: "Talk",
  social: "Social",
  reading_group: "Reading group",
  workshop: "Workshop",
  unconference: "Unconference",
  themed_coworking: "Co-working day",
  other: "Event",
};

function organiserEmail(): string {
  const from = process.env.EMAIL_FROM || "office@effectiefaltruisme.nl";
  const match = from.match(/<([^>]+)>/);
  return match ? match[1] : from;
}

function minutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Calendars ignore an update that doesn't outrank what they hold, and
 * events have no revision counter. Seconds since 1 Jan 2026 always goes up
 * and fits iCalendar's integer for decades.
 */
function sequenceNow(): number {
  return Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 1000);
}

export function officeIcsEvent(e: EventRow, adminEmail: string, address: string): IcsEvent {
  const base: IcsEvent = {
    uid: `office-event-${e.id}@office.effectiefaltruisme.nl`,
    title: `${e.isPrivate ? "[Private] " : ""}${e.title}`,
    description: [
      `${TYPE_LABEL[e.type] ?? "Event"} at the EA Netherlands office.`,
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
    organiserEmail: organiserEmail(),
    attendeeEmails: [adminEmail],
    transparent: true,
    sequence: sequenceNow(),
  };
  if (!e.startsAt) return base;
  const duration =
    e.endsAt && minutes(e.endsAt) > minutes(e.startsAt)
      ? minutes(e.endsAt) - minutes(e.startsAt)
      : 120;
  return { ...base, startTime: e.startsAt, durationMinutes: duration };
}

function when(e: EventRow): string {
  return `${formatDayLong(e.date)}${e.startsAt ? `, ${e.startsAt}${e.endsAt ? `–${e.endsAt}` : ""}` : ""}`;
}

async function sendOne(e: EventRow, admin: User, change: Change, address: string) {
  const ics = officeIcsEvent(e, admin.email, address);
  const title = `${e.isPrivate ? "[Private] " : ""}${e.title}`;
  const manage = link(`${appUrl()}/admin/events`, "See all events");
  if (change === "cancel") {
    await sendEmail({
      to: admin.email,
      subject: `Off the office calendar: ${title}`,
      kind: "office_calendar_cancel",
      html: `<p><strong>${title}</strong> (${when(e)}) is no longer happening at the office. The attached update takes it out of your calendar. If your calendar doesn't remove it on its own, delete it there.</p>
<p>${manage}</p>`,
      icsAttachment: {
        filename: "office-event-cancelled.ics",
        content: buildIcsCalendar([{ ...ics, cancelled: true }], "CANCEL"),
        method: "CANCEL",
      },
    });
    return;
  }
  await sendEmail({
    to: admin.email,
    subject: `${change === "new" ? "At the office" : "Changed"}: ${title}, ${when(e)}`,
    kind: change === "new" ? "office_calendar_invite" : "office_calendar_update",
    html:
      change === "new"
        ? `<p><strong>${title}</strong> is booked into the office on <strong>${when(e)}</strong>. Accept the attached invite and it'll be in your calendar, so you can see the room is taken before you pick a date for something else.</p>
<p>It won't make you look busy. You get one of these for every event at the office.</p>
<p>${manage}</p>`
        : `<p><strong>${title}</strong> at the office has changed: it's now <strong>${when(e)}</strong>. The attached update moves it in your calendar.</p>
<p>${manage}</p>`,
    icsAttachment: { filename: "office-event.ics", content: buildIcsCalendar([ics], "REQUEST") },
  });
}

/**
 * Tell every admin's calendar about an event: `new` when it's confirmed,
 * `update` when its date, time, title or privacy changes, `cancel` when it's
 * called off or deleted. Pass the row as it is now (for `cancel`, as it was).
 * Never throws: a calendar email failing mustn't undo the change itself.
 */
export async function sendOfficeCalendar(e: EventRow, change: Change): Promise<void> {
  try {
    if (e.date < todayAms()) return;
    if (change !== "cancel" && e.status !== "confirmed") return;
    const admins = await db.select().from(users).where(eq(users.role, "admin"));
    const cfg = await getSettings();
    for (const admin of admins) await sendOne(e, admin, change, cfg.office_address);
  } catch (err) {
    console.error("[office-calendar] send failed:", err);
  }
}

/** True when a change to these fields means the calendar entry is out of date. */
export function calendarFieldsChanged(
  before: Pick<EventRow, "title" | "date" | "startsAt" | "endsAt" | "isPrivate">,
  after: Pick<EventRow, "title" | "date" | "startsAt" | "endsAt" | "isPrivate">
): boolean {
  return (
    before.title !== after.title ||
    before.date !== after.date ||
    before.startsAt !== after.startsAt ||
    before.endsAt !== after.endsAt ||
    before.isPrivate !== after.isPrivate
  );
}

/**
 * For an admin who wants what's already booked: one invite per upcoming
 * confirmed event, to them alone. Sending one again is harmless — same UID,
 * so the calendar updates the entry rather than adding a second.
 */
export async function sendUpcomingTo(admin: User): Promise<number> {
  const upcoming = await db
    .select()
    .from(events)
    .where(and(eq(events.status, "confirmed"), gte(events.date, todayAms())))
    .orderBy(asc(events.date));
  const cfg = await getSettings();
  for (const e of upcoming) await sendOne(e, admin, "new", cfg.office_address);
  return upcoming.length;
}
