/**
 * What the admin console shows of an audit entry (ADR-040). Admins run the
 * service: they see who did what and when for everything, but the details
 * (before and after) only for the service's own areas. Course content (marks,
 * attendance, bookings, rosters, slots, requests) stays with course staff.
 */
const OPERATIONAL = ["user.", "course.", "email."];

export function adminSeesAuditDetails(action: string): boolean {
  return OPERATIONAL.some((p) => action.startsWith(p));
}
