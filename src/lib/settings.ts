import { cache } from "react";
import { db, settings, ensureMigrated } from "@/db";

// Everything configurable lives here, editable from /admin/settings.
export type Settings = {
  desk_count: number;
  flex_count: number;
  flex_unavailable_window: string; // "12:30–13:30", informational
  // Half-day windows. They overlap across the lunch hour on purpose: the
  // morning person packs up for lunch as the afternoon person arrives for it.
  am_window: string;
  pm_window: string;
  arrival_slots: string[]; // first-visit arrival options
  host_coverage_days: number[]; // ISO weekdays with host coverage, 1=Mon
  // How far ahead a first visit can be requested. People plan trips to
  // Amsterdam months out, and "no date that far ahead" reads as "don't come".
  join_horizon_days: number;
  join_quick_days: number; // days offered as one-tap chips before the date field
  block_horizon_weeks: number;
  // How far ahead a member may propose a co-working day. Visiting teams and
  // retreat-style days get planned a season out, and a picker that stops at
  // ten weeks reads as "not possible" rather than "ask us".
  coworking_horizon_weeks: number;
  block_max_share: number; // fraction of desks block bookings may hold per day
  max_future_bookings: number;
  noshow_threshold: number;
  noshow_window_days: number;
  noshow_email_cooldown_days: number;
  checkin_rate_target: number;
  request_expiry_days: number; // "awaiting reply" auto-expiry
  // Holiday mode: ISO date of the first day an admin is reading the queue
  // again, or "" when someone is around. Surfaced wherever a submission has
  // to wait on a human; see src/lib/away.ts.
  admin_back_on: string;
  // No first visits on these days, both inclusive ("" = none): nobody is in
  // to welcome a newcomer. See src/lib/first-visit-pause.ts.
  first_visit_pause_from: string;
  first_visit_pause_to: string;
  profile_skip_limit: number; // skips allowed before M&E profile is required
  checkin_retention_months: number; // GDPR purge horizon
  office_address: string;
  luma_ics_url: string; // public ICS feed of the EAN Luma calendar
  // The Luma calendar is national: Utrecht, Rotterdam, Tilburg and a good
  // number of meetup.com links share it with us. A synced event is treated as
  // ours only when its stated location contains one of these, one per line.
  // Anything else is somebody else's room and never reaches this app.
  luma_office_locations: string;
  info_public_md: string; // /info content everyone can see (markdown)
  info_members_md: string; // /info content shown only to logged-in members
};

export const DEFAULT_SETTINGS: Settings = {
  desk_count: 8,
  flex_count: 5,
  flex_unavailable_window: "12:30–13:30",
  am_window: "9:00–13:30",
  pm_window: "12:30–19:00",
  arrival_slots: ["11:00", "13:00"],
  host_coverage_days: [1, 2, 3, 4], // Monday–Thursday
  join_horizon_days: 180,
  join_quick_days: 12,
  block_horizon_weeks: 12,
  coworking_horizon_weeks: 26,
  block_max_share: 0.5,
  max_future_bookings: 12,
  noshow_threshold: 3,
  noshow_window_days: 60,
  noshow_email_cooldown_days: 60,
  checkin_rate_target: 0.8,
  request_expiry_days: 14,
  admin_back_on: "",
  first_visit_pause_from: "",
  first_visit_pause_to: "",
  profile_skip_limit: 2,
  checkin_retention_months: 24,
  office_address:
    "HNK Houthavens, Van Diemenstraat 92, 1013 CN Amsterdam (ground floor — ask for 'Effectief Altruïsme Nederland', or walk towards the elevators, turn right, go through the connecting doors, and it's the first office on the left with the EA logos)",
  // Real value is set in the database via /admin/settings — never in source.
  luma_ics_url: "https://api.lu.ma/ics/get?entity=calendar&id=cal-akaE66Y0BQlrCVY",
  // Street and number only: the feed writes the venue a dozen ways ("Effective
  // Altruism Netherlands, Van Diemenstraat 92…", "Van Diemenstraat 92…") and
  // under three different postcodes.
  //
  // The lines after it are the same office written wrongly on pages nobody
  // here can edit, which is the whole reason this is a list and not one
  // address:
  //   Van Diemenkade            the kade behind us, how the unconferences go in
  //   effectiefaltruisme.nl/…   a co-working day that gives our page, not a place
  //   Anthony Fokkerweg 1       HNK *Schinkel*, on the 9 Dec 2025 co-working
  //                             day. James confirms it was held here at
  //                             Houthavens; the page looks duplicated from an
  //                             earlier Schinkel event, directions and all.
  // Drop a line if one of these venues is ever genuinely used — each one
  // makes its address count as ours, and on a co-working day that closes the
  // office for the day.
  luma_office_locations: [
    "Van Diemenstraat 92",
    "Van Diemenkade",
    "effectiefaltruisme.nl/office",
    "Anthony Fokkerweg 1",
  ].join("\n"),
  info_public_md: `## Where

{{office_address}}

The space is hosted by Effective Altruism Netherlands, Doneer Effectief and the Existential Risk Observatory.

**Getting here:** 22 minutes' walk from Amsterdam Central Station, 7 minutes by bike, or 10 minutes by bus (2 stops) plus a 3-minute walk.

## Office hours

Monday–Friday, 9:00–19:00. Events outside office hours are possible — and encouraged (see the members section below).

## The space

8 proper desks plus a lunch table with 5 workable spots. The lunch table is used for lunch from {{flex_window}} — if you're working there, you'll need to pack up for that hour. Lounge seats are informal overflow: no booking needed, just sit.

## Half days

Desks can be booked for the whole day, just the morning, or just the afternoon — the handover is lunch, so if you have the morning please pack up by the end of it, and if you have the afternoon the desk is yours once lunch clears. Two people sharing a desk is normal and nobody has to negotiate it. Only in for the morning on a day you booked in full? The reminder email has a one-tap link to hand back your afternoon.

## Lunch

Communal lunch is **12:30–13:30**. Bring your own (there's a fridge and a microwave) or buy it in the building — the ground-floor restaurant is open 9:00–17:00. There are always vegan options, and if you're ordering in with the group, the Lebanese sajeria nearby does very good vegan wraps.

## Checking in

Scan the QR code by the door (or on the lunch table) when you arrive. Two taps, and it's how we show funders the office is being used — which keeps it free. Nobody is ever turned away for not checking in.

## House guidelines

The basic use of the office during office hours (9–17) is quiet work; during lunch and after hours you're welcome to chit-chat in the lounge or anywhere else.

- **The 5-minute rule** — conversations up to 5 minutes are fine at the desks. Longer? Please continue outside, in the lounge or a phone booth.
- **The main rule: talk to each other.** Need the window open or closed? Say it. Too much chatter nearby? Let people know.
- **Be nice and be respectful.** We want a supportive, deeply caring, encouraging environment. Be considerate of other people's boundaries; harmful or thoughtless behaviour — unwanted attention, unkindness, talking over people — doesn't belong here.
- **Cancel bookings you won't use** — with eight desks, one tap makes a real difference. Only staying half the day? Book a half day, or hand back the half you won't use.
- **Tidiness** — clean up after yourself; if something's broken or lost, tell us straight away.
- **Dress code** — wear what you find comfortable.
- **Alcohol** — permitted after office hours in the social area (not at the desks); don't disturb people still working.

If you feel unwelcome or uncomfortable for any reason, please let us know — it's important to us. The full [code of conduct is on our website](https://effectiefaltruisme.nl/en/legal/code-of-conduct). We reserve the right to revoke access — for endangering people's health or safety, not helping build a supportive community, or repeatedly breaking or losing property.`,
  info_members_md: `## Wifi

In our office — network **Doing wifi better**. The password is on the posters up in the office.

In the HNK building — network **HNK Public** (a pop-up asks for your name and email, every time, sorry).

## Meeting places & phone booths

For a quick online meeting, any spot in the common area on the ground floor works. For quiet, there are **5 phone booths on the same floor as the office**.

Meeting rooms can be booked at a discount through our HNK app — ask a host in advance and they'll book it and pass the bill on. About €17.50/hour ex BTW for the 6-person room, €30/hour ex BTW for the larger rooms (16–20 people).

## Food and drinks

Snacks, tea and coffee are free in our office; there's a fridge and a microwave, and appropriate bins for waste. The building restaurant (ground floor) is open 9:00–17:00 Mon–Fri. Nearby: Ramon's coffee kiosk (2 min walk, vegan sandwiches), Vooges for fancier lunches (4 min, some vegan options), and Niemandsland for coffee and drinks (4 min). Ordering in? Our favourite is the Lebanese sajeria — really nice wraps with plenty of vegan options.

## Facilities in the building

There's a full gym on floor −1 (plus a shower) — access is limited to people who donate to cover its rent. Interested? Ask someone from the EAN team.

## Package delivery

Please don't use the office for package delivery — align with EAN first if you need to.

## Hosting your own event

You can host EA-aligned events at the office outside office hours (meetings, book clubs, discussion evenings, workshops, film screenings…) — we're excited to help make it happen. Follow the checklist at [tinyurl.com/checklist-office-events](https://tinyurl.com/checklist-office-events). Two things to know: the **alarm is active from 22:00** (deactivatable if you have a tag — instructions in the checklist), and the **connecting doors to the main area close at 18:00** — keep one open with a chair so people can reach the toilet. Check the [booking calendar](/book) for what's on.

## Health and safety

- **Urgent:** dial 112 and exit the building as soon as possible.
- **Time-sensitive but not 112-urgent:** go to the main desk/restaurant of the building, or contact us.
- **Not urgent:** use the anonymous feedback form below.

## Inviting someone

Never-been-before guests should [sign up for a first visit](/join) — we respond within one working day. Meeting someone in the common areas of the building is always fine.

## Contact & feedback

There's always a host in the office to talk to. Otherwise: [info@effectiefaltruisme.nl](mailto:info@effectiefaltruisme.nl), or use the [anonymous feedback form](https://airtable.com/shrPaWBNeHIB7ewvt) — for concerns, requests, or an example of the office having a positive impact.`,
};

/**
 * Deduplicated per request with React `cache`: booking one desk used to read
 * this table four times over (profile gate, capacity, the booking itself, the
 * confirmation email), and in production every read is a hop to Neon.
 * Settings only change from /admin/settings, which revalidates afterwards, so
 * a request never needs to see its own write.
 */
export const getSettings = cache(async (): Promise<Settings> => {
  await ensureMigrated();
  const rows = await db.select().from(settings);
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    try {
      merged[row.key] = JSON.parse(row.value);
    } catch {
      merged[row.key] = row.value;
    }
  }
  return merged as Settings;
});

/**
 * One upsert rather than a select plus a write. `key` is the primary key, so
 * the conflict target does the existence check for us — saving the settings
 * form writes ~20 keys, and that used to be ~40 round-trips.
 */
export async function setSetting<K extends keyof Settings>(
  key: K,
  value: Settings[K]
): Promise<void> {
  await ensureMigrated();
  const json = JSON.stringify(value);
  await db
    .insert(settings)
    .values({ key, value: json })
    .onConflictDoUpdate({ target: settings.key, set: { value: json } });
}
