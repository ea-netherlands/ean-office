"use client";

import { useState } from "react";
import { Card, Icon, btnPrimary, btnSecondary } from "@/components/ui";

/**
 * Subscribe to everything booked into the room, in the calendar admins
 * already check before picking a date. The link is personal: it carries the
 * admin's own token, so it's shown here rather than anywhere shareable.
 */
export function OfficeCalendarCard({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const webcal = url.replace(/^https?:\/\//, "webcal://");
  const google = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`;

  return (
    <Card>
      <h2 className="mb-1">See what&apos;s on in your own calendar</h2>
      <p className="text-sm text-slate-600">
        Every confirmed event at the office, private ones included with their
        titles, as a calendar you subscribe to. Check it before you pick a
        date on Luma. It never makes you look busy, and cancelled events drop
        out by themselves. Google refreshes subscribed calendars a few times a
        day, so something confirmed just now can take a few hours to appear.
      </p>
      <div className="mt-3 flex gap-2 flex-wrap">
        <a href={google} target="_blank" rel="noreferrer" className={btnPrimary}>
          <Icon name="calendar-plus" />
          Add to Google Calendar
        </a>
        <button
          type="button"
          className={btnSecondary}
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          <Icon name={copied ? "check" : "copy"} />
          {copied ? "Copied" : "Copy link for another app"}
        </button>
      </div>
      <p className="text-xs text-slate-500 mt-2">
        The link is yours alone. Keep it to yourself: anyone holding it sees
        private events. It stops working if you stop being an admin.
      </p>
    </Card>
  );
}
