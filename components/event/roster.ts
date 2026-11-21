import type { EventAttendee, PublicEventAttendee } from "../../types";

/** One person on the "who's going" list, whichever roster shape it came from. */
export interface RosterRow {
  id: number;
  name: string | null;
  status: string;
}

/** Public roster: "Ana Q." — the backend already limits it to confirmed going/maybe. */
export const publicRoster = (attendees: PublicEventAttendee[]): RosterRow[] =>
  attendees.map((a) => ({
    id: a.id,
    name: a.user
      ? [a.user.first_name, a.user.last_initial ? `${a.user.last_initial}.` : null].filter(Boolean).join(" ")
      : null,
    status: a.status,
  }));

/** Reviewers get every live row; the list shows the same confirmed going/maybe set as everyone else. */
export const detailedRoster = (attendees: EventAttendee[]): RosterRow[] =>
  attendees
    .filter(
      (a) =>
        (a.status === "going" || a.status === "maybe") &&
        (a.verification_status === "approved" || a.verification_status === null),
    )
    .map((a) => ({
      id: a.id,
      name: a.user ? `${a.user.first_name} ${a.user.last_name}`.trim() : null,
      status: a.status,
    }));

export const pendingReviewAttendees = (attendees: EventAttendee[]) =>
  attendees.filter(
    (a) => a.status === "pending_approval" || a.verification_status === "pending_verification",
  );
