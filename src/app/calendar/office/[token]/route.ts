import { db, events, users, ensureMigrated } from "@/db";
import { and, asc, eq, gte } from "drizzle-orm";
import { verifyToken } from "@/lib/tokens";
import { getSettings } from "@/lib/settings";
import { officeCalendarIcs } from "@/lib/office-calendar";
import { addDays, todayAms } from "@/lib/dates";

export const dynamic = "force-dynamic";

/**
 * Everything booked into the room, as a calendar feed admins subscribe to
 * (see `lib/office-calendar.ts`). Read-only, and it never hands out a
 * session. Calendar apps fetch it without cookies, so the token is the key —
 * and the holder must still be an admin, checked on every fetch.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  await ensureMigrated();
  const { token: raw } = await params;
  const verified = verifyToken(raw.replace(/\.ics$/, ""), "office_calendar");
  const [user] = verified
    ? await db.select().from(users).where(eq(users.id, verified.subject))
    : [];
  if (!user || user.role !== "admin") {
    return new Response("This calendar link no longer works.", {
      status: 410,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  // A couple of months back so last month's events stay put, and everything
  // ahead. Cancelled and declined ones drop out, and the calendar follows.
  const rows = await db
    .select()
    .from(events)
    .where(and(eq(events.status, "confirmed"), gte(events.date, addDays(todayAms(), -60))))
    .orderBy(asc(events.date));

  const cfg = await getSettings();
  return new Response(officeCalendarIcs(rows, cfg.office_address), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `inline; filename="ea-office-events.ics"`,
      "cache-control": "no-store",
    },
  });
}
