"use client";

import { useActionState } from "react";
import { saveSettingsAction, AdminActionState } from "@/actions/admin";
import { Settings } from "@/lib/settings";
import { Card, btnPrimary, inputCls, labelCls } from "@/components/ui";
import { WEEKDAY_NAMES } from "@/lib/dates";

export function SettingsForm({ cfg }: { cfg: Settings }) {
  const [state, action, pending] = useActionState<AdminActionState, FormData>(
    saveSettingsAction,
    {}
  );

  return (
    <form action={action} className="space-y-4">
      <Card className="space-y-3">
        <h2>Capacity</h2>
        <div className="grid grid-cols-2 gap-3">
          <Num name="desk_count" label="Desks (occupancy denominator)" value={cfg.desk_count} />
          <Num name="flex_count" label="Lunch-table spots" value={cfg.flex_count} />
        </div>
        <div>
          <label className={labelCls}>Lunch-table unavailable window</label>
          <input
            name="flex_unavailable_window"
            defaultValue={cfg.flex_unavailable_window}
            className={inputCls}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Morning half-day hours</label>
            <input name="am_window" defaultValue={cfg.am_window} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Afternoon half-day hours</label>
            <input name="pm_window" defaultValue={cfg.pm_window} className={inputCls} />
          </div>
        </div>
        <p className="text-xs text-slate-400">
          These are shown to members, not enforced. Overlapping them across the
          lunch hour is deliberate: the morning person packs up for lunch as
          the afternoon person arrives for it, so a shared desk changes hands
          while nobody is working at it.
        </p>
      </Card>

      <Card className="space-y-3">
        <h2>First visits</h2>
        <div>
          <label className={labelCls}>Days with host coverage</label>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((wd) => (
              <label
                key={wd}
                className="flex items-center gap-1.5 border border-slate-200 rounded-xl px-3 py-2 text-sm cursor-pointer has-checked:border-teal-600 has-checked:bg-teal-50"
              >
                <input
                  type="checkbox"
                  name="host_coverage_days"
                  value={wd}
                  defaultChecked={cfg.host_coverage_days.includes(wd)}
                />
                {WEEKDAY_NAMES[wd - 1].slice(0, 3)}
              </label>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            First-visit slots only appear on these days. Coverage is a promise
            made by humans — the app just stops people booking outside it.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Arrival slots (comma-separated)</label>
            <input
              name="arrival_slots"
              defaultValue={cfg.arrival_slots.join(", ")}
              className={inputCls}
            />
          </div>
          <Num
            name="request_expiry_days"
            label="'Waiting on them' expiry (days)"
            value={cfg.request_expiry_days}
          />
          <Num
            name="join_horizon_days"
            label="How far ahead a first visit can be booked (days)"
            value={cfg.join_horizon_days}
          />
          <Num
            name="join_quick_days"
            label="Days offered as one-tap options"
            value={cfg.join_quick_days}
          />
        </div>
        <p className="text-xs text-slate-400">
          The one-tap options cover the next few weeks; beyond that people
          pick a date, and the same coverage rules apply either way.
        </p>
      </Card>

      <Card className="space-y-3">
        <h2>Holiday</h2>
        <div>
          <label className={labelCls}>Back on</label>
          <input
            type="date"
            name="admin_back_on"
            defaultValue={cfg.admin_back_on}
            className={inputCls}
          />
          <p className="text-xs text-slate-400 mt-1">
            Set this when nobody will be reading the queue for a while. First
            visits, co-working proposals and guest requests can still be sent
            — the forms, the confirmation screens and the acknowledgement
            emails just say you&apos;re back on this date and that a request
            probably won&apos;t be looked at before then. It switches itself
            off on the day, so there&apos;s nothing to remember when you get
            back. Leave it empty while someone is around.
          </p>
        </div>
        <div>
          <span className={labelCls}>No first visits between</span>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              name="first_visit_pause_from"
              aria-label="No first visits from"
              defaultValue={cfg.first_visit_pause_from}
              className={inputCls}
            />
            <input
              type="date"
              name="first_visit_pause_to"
              aria-label="No first visits until and including"
              defaultValue={cfg.first_visit_pause_to}
              className={inputCls}
            />
          </div>
          <p className="text-xs text-slate-400 mt-1">
            For when nobody will be in to welcome a newcomer. Both days count.
            These days stop being offered on the first-visit form, and anyone
            who picks one is asked for a day before or after. Requests already
            in the queue are left alone, and members can still bring a guest.
            It switches itself off after the last day. Leave both empty to
            take first visits as normal.
          </p>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2>Booking rules</h2>
        <div className="grid grid-cols-2 gap-3">
          <Num
            name="block_horizon_weeks"
            label="Repeat-booking horizon (weeks)"
            value={cfg.block_horizon_weeks}
          />
          <Num
            name="block_max_share_pct"
            label="Max % of desks held by repeats"
            value={Math.round(cfg.block_max_share * 100)}
          />
          <Num
            name="max_future_bookings"
            label="Max future bookings per member"
            value={cfg.max_future_bookings}
          />
          <Num
            name="coworking_horizon_weeks"
            label="Co-working day proposal horizon (weeks)"
            value={cfg.coworking_horizon_weeks}
          />
        </div>
        <p className="text-xs text-slate-400">
          The co-working horizon is how far out the propose form lets a member
          pick a date. Visiting teams plan months ahead, so it is deliberately
          longer than the repeat-booking horizon; admins can still create a
          co-working day on any date from the events page.
        </p>
      </Card>

      <Card className="space-y-3">
        <h2>No-shows &amp; check-in</h2>
        <div className="grid grid-cols-2 gap-3">
          <Num name="noshow_threshold" label="Email after N no-shows" value={cfg.noshow_threshold} />
          <Num name="noshow_window_days" label="Rolling window (days)" value={cfg.noshow_window_days} />
          <Num
            name="noshow_email_cooldown_days"
            label="Min days between emails"
            value={cfg.noshow_email_cooldown_days}
          />
          <Num
            name="checkin_rate_target_pct"
            label="Check-in rate target (%)"
            value={Math.round(cfg.checkin_rate_target * 100)}
          />
          <Num
            name="profile_skip_limit"
            label="Profile skips before required"
            value={cfg.profile_skip_limit}
          />
          <Num
            name="checkin_retention_months"
            label="Check-in retention (months, GDPR)"
            value={cfg.checkin_retention_months}
          />
        </div>
      </Card>

      <Card className="space-y-3">
        <h2>Practical</h2>
        <div>
          <label className={labelCls}>Office address</label>
          <input name="office_address" defaultValue={cfg.office_address} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Luma calendar feed (ICS URL)</label>
          <input name="luma_ics_url" defaultValue={cfg.luma_ics_url} className={inputCls} />
          <p className="text-xs text-slate-400 mt-1">
            Events sync from this feed daily. Leave empty to manage events by
            hand.
          </p>
        </div>
        <div>
          <label className={labelCls}>Office locations in the feed</label>
          <textarea
            name="luma_office_locations"
            defaultValue={cfg.luma_office_locations}
            rows={3}
            className={inputCls}
          />
          <p className="text-xs text-slate-400 mt-1">
            One per line. The Luma calendar covers the whole country, so an
            event syncs only when its location contains one of these — the rest
            happen somewhere else and never appear here. Street and number is
            usually enough.
          </p>
        </div>
      </Card>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state.ok && <p className="text-sm text-teal-700">Saved.</p>}
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}

function Num({ name, label, value }: { name: string; label: string; value: number }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <input name={name} type="number" defaultValue={value} className={inputCls} />
    </div>
  );
}
