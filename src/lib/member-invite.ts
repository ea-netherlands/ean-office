/**
 * The invite for someone an admin adds by hand at /admin/members.
 *
 * People who come in through /join learn the system bit by bit: the form,
 * the first visit, the "you're in" email. Someone added by hand skips all of
 * that, so this one email has to carry the whole picture: what the office
 * is, how to log in without a password, and how booking, cancelling and
 * checking in work. Replies go to the admin who added them, not to the shared
 * office inbox.
 */

import { appUrl } from "./auth";
import { btn, link, sendEmail } from "./email";
import { getSettings, type Settings } from "./settings";
import { escapeHtml } from "./text";

export const MEMBER_INVITE_SUBJECT = "You're invited to the EA Netherlands office";

export function memberInviteHtml(
  member: { name: string; email: string },
  invitedBy: { name: string },
  cfg: Pick<Settings, "desk_count" | "am_window" | "pm_window">,
  baseUrl: string = appUrl()
): string {
  const first = escapeHtml(member.name.split(" ")[0] || member.name);
  const inviter = escapeHtml(invitedBy.name.split(" ")[0] || invitedBy.name);
  const email = escapeHtml(member.email);
  const h = (text: string) =>
    `<p style="margin:24px 0 4px;font-weight:600;color:#1a1a1a;">${text}</p>`;

  return `<p>Hi ${first},</p>
<p>${inviter} has added you as a member of the EA Netherlands office: a free co-working space in Amsterdam for people working on doing good effectively. You can book a desk from today.</p>
<p>${btn(`${baseUrl}/login?next=/book`, "Book your first day")}</p>

${h("Logging in")}
<p style="margin-top:0;">There's no password. Enter <strong>${email}</strong> on the ${link(`${baseUrl}/login`, "login page")} and we'll email you a link that logs you in.</p>

${h("Booking a desk")}
<p style="margin-top:0;">There are ${cfg.desk_count} desks. Pick a day on the ${link(`${baseUrl}/book`, "booking page")} and book a full day, a morning (${escapeHtml(cfg.am_window)}) or an afternoon (${escapeHtml(cfg.pm_window)}). You can choose a desk on the floor plan or let us pick one, see who else is coming, and book the same day every week in one go if you're a regular.</p>

${h("Cancelling")}
<p style="margin-top:0;">If your plans change, cancel the booking. It's one tap, in the app or straight from the reminder email. The office is small, so a held desk nobody uses is a desk someone else could have had.</p>

${h("Checking in")}
<p style="margin-top:0;">When you arrive, scan the QR code by the door or press <strong>Check in</strong> on the app's Today page. It tells funders the office is being used, which is what keeps it free. Nobody is ever turned away for forgetting.</p>

${h("Events and your profile")}
<p style="margin-top:0;">The office also hosts talks and themed co-working days, and you can propose your own from the booking page. If you like, add a short profile on your ${link(`${baseUrl}/me`, "Me page")} so people can see what you're working on. It's off until you turn it on.</p>

${h("Getting there")}
<p style="margin-top:0;">The address, how to get in, lunch and the rest of the practical details are on the ${link(`${baseUrl}/info`, "office info page")}.</p>

<p style="margin-top:24px;">Any questions? Reply to this email and it goes straight to ${inviter}.</p>
<p>See you at the office!<br>${inviter} and the EA Netherlands team</p>`;
}

export async function sendMemberInvite(
  member: { name: string; email: string },
  invitedBy: { name: string; email: string }
): Promise<void> {
  const cfg = await getSettings();
  await sendEmail({
    to: member.email,
    subject: MEMBER_INVITE_SUBJECT,
    kind: "member_invite",
    replyTo: invitedBy.email,
    html: memberInviteHtml(member, invitedBy, cfg),
  });
}
