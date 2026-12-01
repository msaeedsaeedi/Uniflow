import { notFound } from "next/navigation";
import { ArrowRight, CalendarPlus, Check, Info, MapPin, Plus, TriangleAlert, UserRound } from "lucide-react";
import { Pill, StatusBadge } from "@/components/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardMeta, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Flap } from "@/components/ui/flap";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mono } from "@/components/ui/mono";
import { NetworkButton } from "@/components/ui/network-button";
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { isDeployed } from "@/server/startup-checks";

export const metadata = { title: "Design system" };

/**
 * Development only: the design system in both schemes side by side (docs ch. 5). The review
 * surface for UI changes and the page the accessibility checks run on. Hidden in production
 * builds unless ENABLE_DEV_MAIL=1 (the e2e server), and never on a deployment.
 */
export default function DevUiPage() {
  if (isDeployed() || (process.env.NODE_ENV === "production" && process.env.ENABLE_DEV_MAIL !== "1")) notFound();
  return (
    <main id="main" className="material-grain grid flex-1 lg:grid-cols-2">
      <Board scheme="light" />
      <Board scheme="dark" />
    </main>
  );
}

/**
 * One scheme. `scheme-light` / `scheme-dark` set color-scheme on this panel only, so every
 * semantic token inside resolves for that scheme (tokens.css re-declares them there).
 */
function Board({ scheme }: { scheme: "light" | "dark" }) {
  const id = (s: string) => `${s}-${scheme}`;
  return (
    <section aria-labelledby={id("board")} className={cn("material-canvas relative text-foreground", scheme === "light" ? "scheme-light" : "scheme-dark")}>
      {/* The hero's light, frozen: warm haze from above. */}
      <div aria-hidden className="material-haze pointer-events-none absolute inset-x-0 top-0 h-96" />
      <div className="relative space-y-12 p-6 sm:p-10">
        <header className="space-y-1.5">
          <Mono quiet className="text-[11px]">
            Uniflow · design system
          </Mono>
          <h1 id={id("board")} className="text-3xl font-semibold tracking-tight [font-stretch:75%] sm:text-4xl">
            {scheme === "light" ? "Paper" : "Board"}
          </h1>
        </header>

        <Group title="The board: what a screen is about">
          <SlotBoard />
        </Group>

        <Group title="Next up: one time, one action">
          <Card variant="board">
            <CardHeader>
              <CardMeta>CS 2001 · Lab 4 demo</CardMeta>
              <CardTitle className="text-lg">Your next demo</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <Flap text="10:15" className="text-[28px]" />
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden /> CS Lab 3
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UserRound className="size-3.5" aria-hidden /> Ali Raza
                  </span>
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary">
                  <CalendarPlus /> Add to calendar
                </Button>
                <Button>
                  Open <ArrowRight data-icon="inline-end" />
                </Button>
              </div>
            </CardContent>
            <CardFooter>
              <Check className="size-4 text-success" strokeWidth={2.5} aria-hidden />
              <span className="text-foreground">Booked</span> · reminders 24h and 1h before
            </CardFooter>
          </Card>
        </Group>

        <Group title="Keys">
          <Row label="Variants">
            <Button>
              <Plus /> Primary
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Remove</Button>
            <Button variant="link">Link</Button>
          </Row>
          <Row label="States">
            <Button disabled>Disabled</Button>
            <NetworkButton pending>Saving</NetworkButton>
            <NetworkButton pending variant="secondary">
              Saving
            </NetworkButton>
            <Button variant="secondary" data-offline="blocked" aria-disabled>
              Offline
            </Button>
          </Row>
          <Row label="Sizes">
            <Button size="xs">Extra small</Button>
            <Button size="sm">Small</Button>
            <Button>Default</Button>
            <Button size="lg">Large</Button>
            <Button size="icon" variant="secondary" aria-label="Add">
              <Plus />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Add">
              <Plus />
            </Button>
          </Row>
        </Group>

        <Group title="Fields">
          <Card>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor={id("name")}>
                <Input id={id("name")} placeholder="Ada Lovelace" />
              </Field>
              <Field label="Email" htmlFor={id("email")} error="Enter a full email address." errorId={id("email-msg")}>
                <Input id={id("email")} defaultValue="ada@" aria-invalid aria-describedby={id("email-msg")} />
              </Field>
              <Field label="Venue" htmlFor={id("venue")}>
                <Select>
                  <SelectTrigger id={id("venue")} className="w-full">
                    <SelectValue placeholder="Choose a room" />
                  </SelectTrigger>
                </Select>
              </Field>
              <Field label="Disabled" htmlFor={id("off")}>
                <Input id={id("off")} disabled defaultValue="Locked 2h before" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Note" htmlFor={id("note")}>
                  <Textarea id={id("note")} placeholder="Optional" />
                </Field>
              </div>
              <div className="flex items-center gap-2.5">
                <Checkbox id={id("c1")} defaultChecked />
                <Label htmlFor={id("c1")}>Email me reminders</Label>
              </div>
              <div className="flex items-center gap-2.5">
                <Checkbox id={id("c2")} />
                <Label htmlFor={id("c2")}>Morning agenda</Label>
              </div>
            </CardContent>
          </Card>
        </Group>

        <Group title="Chips">
          <Row label="Tones">
            <Pill>Neutral</Pill>
            <Pill tone="info">Info</Pill>
            <Pill tone="success">Done</Pill>
            <Pill tone="warning">Look</Pill>
            <Pill tone="danger">Blocked</Pill>
            <Badge variant="action">3</Badge>
          </Row>
          <Row label="Statuses">
            {["DRAFT", "PUBLISHED", "BOOKED", "COMPLETED", "NO_SHOW", "SUBMITTED", "INVITED", "INSTRUCTOR"].map((s) => (
              <StatusBadge key={s} status={s} />
            ))}
          </Row>
        </Group>

        <Group title="Alerts">
          <Alert variant="info">
            <Info />
            <AlertTitle>Booking opens Monday at 09:00</AlertTitle>
            <AlertDescription>Students get a notification when it does.</AlertDescription>
          </Alert>
          <Alert variant="success">
            <Check />
            <AlertTitle>Marks released</AlertTitle>
            <AlertDescription>42 students can see them now.</AlertDescription>
          </Alert>
          <Alert variant="warning">
            <TriangleAlert />
            <AlertTitle>Not saved yet</AlertTitle>
            <AlertDescription>We&apos;ll send it when you&apos;re back online.</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>That slot was just taken</AlertTitle>
            <AlertDescription>Pick another time.</AlertDescription>
          </Alert>
        </Group>

        <Group title="Surfaces">
          <div className="grid grid-cols-3 gap-3">
            <Surface name="panel" className="material-panel" />
            <Surface name="board" className="material-board" />
            <Surface name="inset" className="material-inset" />
          </div>
        </Group>

        <Group title="Colour">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Signal name="action" fill="bg-primary" text="text-primary-text" />
            <Signal name="done" fill="bg-success" text="text-success" />
            <Signal name="blocked" fill="bg-destructive" text="text-destructive" />
            <Signal name="warning" fill="bg-warning" text="text-warning" />
            <Signal name="info" fill="bg-info" text="text-info" />
            <Signal name="offline" fill="bg-offline" text="text-offline" />
          </div>
          <div className="space-y-1 text-sm">
            <p>Foreground: headings and body</p>
            <p className="text-muted-foreground">Muted: descriptions</p>
            <p className="text-text-3">Text 3: meta and placeholders</p>
          </div>
        </Group>
      </div>
    </section>
  );
}

/** The landing's hero board with app components: one assignment's slots, your row marked. */
function SlotBoard() {
  const slots = [
    { time: "10:00", room: "CS Lab 3", ta: "Ali Raza", state: "full" },
    { time: "10:15", room: "CS Lab 3", ta: "Ali Raza", state: "mine" },
    { time: "10:30", room: "Online", ta: "Sana Iqbal", state: "open" },
    { time: "10:45", room: "CS Lab 3", ta: "Ali Raza", state: "open" },
  ] as const;
  return (
    <Card variant="board" className="gap-0 py-0">
      <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div>
          <p className="text-[17px] type-key">Lab 4 demo</p>
          <Mono quiet className="mt-1 block text-[11px]">
            CS 2001 · Tue 24 Nov · 15 min
          </Mono>
        </div>
        <Badge>Student view</Badge>
      </div>
      <table className="w-full text-left">
        <caption className="sr-only">Slots for Lab 4 demo</caption>
        <thead>
          <tr className="mono-caps border-b text-[10px] text-text-3">
            <th scope="col" className="py-2.5 pl-5 font-normal">
              Time
            </th>
            <th scope="col" className="py-2.5 font-normal">
              Room
            </th>
            <th scope="col" className="hidden py-2.5 font-normal sm:table-cell">
              TA
            </th>
            <th scope="col" className="py-2.5 pr-5 text-right font-normal">
              Slot
            </th>
          </tr>
        </thead>
        <tbody>
          {slots.map((s) => (
            <tr key={s.time} className={cn("border-b last:border-b-0", s.state === "mine" && "bg-success/6 shadow-[inset_2px_0_0_var(--success)]")}>
              <td className="py-3 pl-5">
                <Flap text={s.time} className="text-[15px]" />
              </td>
              <td className="mono-caps py-3 text-xs text-muted-foreground">{s.room}</td>
              <td className="mono-caps hidden py-3 text-xs text-muted-foreground sm:table-cell">{s.ta}</td>
              <td className="py-3 pr-5 text-right">
                {s.state === "full" ? (
                  <Flap text="Full" length={6} tone="danger" className="text-[15px]" />
                ) : s.state === "mine" ? (
                  <Flap text="Booked" length={6} tone="success" className="text-[15px]" />
                ) : (
                  <Button size="sm" variant="secondary">
                    Book
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <CardFooter>2 changes left · they lock 2h before your demo</CardFooter>
    </Card>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <h2 className="mono-caps text-[11px] text-text-3">{title}</h2>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-text-3">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function Field({ label, htmlFor, error, errorId, children }: { label: string; htmlFor: string; error?: string; errorId?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function Surface({ name, className }: { name: string; className: string }) {
  return (
    <div className="space-y-2">
      <div className={cn("h-20 rounded-card", className)} />
      <Mono quiet className="text-[11px]">
        {name}
      </Mono>
    </div>
  );
}

function Signal({ name, fill, text }: { name: string; fill: string; text: string }) {
  return (
    <div className="flex items-center gap-2 rounded-field px-3 py-2.5 material-inset">
      <span aria-hidden className={cn("size-2.5 rounded-full", fill)} />
      <span className={cn("mono-caps text-[11px]", text)}>{name}</span>
    </div>
  );
}
