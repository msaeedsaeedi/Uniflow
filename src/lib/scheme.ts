/**
 * The colour scheme chosen in Account (ADR-041). "system" follows the device; the other two
 * force a scheme. Kept in a cookie because it belongs to the device, not the account: a lab PC
 * and a phone can differ. The app layout renders it as a `data-scheme` marker (tokens.css).
 */
export const SCHEMES = ["system", "light", "dark"] as const;
export type Scheme = (typeof SCHEMES)[number];

export const SCHEME_COOKIE = "uniflow-scheme";
/** A year: the choice should outlive sessions and sign-outs on this device. */
export const SCHEME_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

/** A cookie or form value as a scheme; anything unknown means "system". */
export function parseScheme(value: unknown): Scheme {
  return typeof value === "string" && (SCHEMES as readonly string[]).includes(value) ? (value as Scheme) : "system";
}

/** The `data-scheme` marker for a choice, or none to let the system decide. */
export function schemeMarker(scheme: Scheme): "light" | "dark" | undefined {
  return scheme === "system" ? undefined : scheme;
}
