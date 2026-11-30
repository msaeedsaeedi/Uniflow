/**
 * The admin Pipeline (#66): how far each TA or instructor has got with Uniflow,
 * worked out from what they've done in the app, and the follow-up email that
 * fits where they are. Pure: the service gathers the dates, this decides.
 */

export const PIPELINE_STAGES = [
  "INVITED",
  "SIGNED_IN",
  "COURSE",
  "ASSIGNMENT",
  "SLOTS_OPEN",
  "BOOKED",
  "DEMOS_RUN",
  "MARKS_SUBMITTED",
] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const STAGE_LABEL: Record<PipelineStage, string> = {
  INVITED: "Invited",
  SIGNED_IN: "Signed in",
  COURSE: "Course",
  ASSIGNMENT: "Assignment",
  SLOTS_OPEN: "Slots open",
  BOOKED: "Students booked",
  DEMOS_RUN: "Demos run",
  MARKS_SUBMITTED: "Marks submitted",
};

/**
 * When each step first happened, across the person's own active courses as
 * staff (a co-TA's work counts: the course got there). `null` = not yet.
 * `signedIn` is when they first set a password; null while only invited.
 */
export interface PipelineFacts {
  invitedAt: Date;
  signedIn: Date | null;
  course: Date | null;
  assignment: Date | null;
  slotsOpen: Date | null;
  booked: Date | null;
  demosRun: Date | null;
  marksSubmitted: Date | null;
}

const FACT: Record<PipelineStage, keyof PipelineFacts> = {
  INVITED: "invitedAt",
  SIGNED_IN: "signedIn",
  COURSE: "course",
  ASSIGNMENT: "assignment",
  SLOTS_OPEN: "slotsOpen",
  BOOKED: "booked",
  DEMOS_RUN: "demosRun",
  MARKS_SUBMITTED: "marksSubmitted",
};

/**
 * The furthest stage reached, and since when. Stages are checked from the
 * end, so a step done out of order (marks entered without a booking) still
 * counts.
 */
export function pipelineStage(f: PipelineFacts): { stage: PipelineStage; since: Date } {
  for (let i = PIPELINE_STAGES.length - 1; i > 0; i--) {
    const at = f[FACT[PIPELINE_STAGES[i]]];
    if (at) return { stage: PIPELINE_STAGES[i], since: at };
  }
  return { stage: "INVITED", since: f.invitedAt };
}

export function daysSince(since: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - since.getTime()) / 86_400_000));
}

// ─── Follow-up emails ─────────────────────────────────────────────────────────

export interface OutreachContext {
  /** The person's first name or full name. */
  name: string;
  /** The admin sending it, signed at the bottom. */
  sender: string;
  appUrl: string;
}

/** One follow-up per stage: what they can do next, in a few lines. */
export function outreachEmail(stage: PipelineStage, c: OutreachContext): { subject: string; body: string } {
  const first = c.name.trim().split(/\s+/)[0] || c.name;
  const t = TEMPLATES[stage](c.appUrl);
  return { subject: t.subject, body: `Hi ${first},\n\n${t.body}\n\nThanks,\n${c.sender}` };
}

const TEMPLATES: Record<PipelineStage, (app: string) => { subject: string; body: string }> = {
  INVITED: (app) => ({
    subject: "Your Uniflow invite",
    body: `I sent you an invite to Uniflow a few days ago; it may have landed in spam. Search your inbox for "Uniflow" and use the link to set your password, or reply here and I'll send a new one.\n\n${app}/login`,
  }),
  SIGNED_IN: (app) => ({
    subject: "Setting up your first course in Uniflow",
    body: `Thanks for signing in to Uniflow. The next step is your course: create it, then add an assignment and open demo slots. It takes about 10 minutes, and I'm happy to do it with you if that's easier.\n\n${app}/courses/new`,
  }),
  COURSE: (app) => ({
    subject: "Your course in Uniflow: next step",
    body: `Your course is set up. Next, add the assignment students will demo, with its marking rubric. Then you can open slots for them to book.\n\n${app}/dashboard`,
  }),
  ASSIGNMENT: (app) => ({
    subject: "Opening demo slots in Uniflow",
    body: `Your assignment is ready. Add your availability and publish it, and students can start booking demo slots. Is anything stopping you? Happy to help.\n\n${app}/dashboard`,
  }),
  SLOTS_OPEN: (app) => ({
    subject: "Getting students to book",
    body: `Your slots are open. Students book once they're on the course roster: import the class list from the roster page, and they get an invite. Shall I help with the import?\n\n${app}/dashboard`,
  }),
  BOOKED: (app) => ({
    subject: "Your demo day in Uniflow",
    body: `Students have booked their demos. On the day, Demo day shows who's next, and you can mark each student from the marking sheet, also offline. Let me know how it goes.\n\n${app}/today`,
  }),
  DEMOS_RUN: () => ({
    subject: "How did demo day go?",
    body: `You've run demos in Uniflow. How did it go? Anything that slowed you down or was missing, I'd like to fix before your next one.`,
  }),
  MARKS_SUBMITTED: () => ({
    subject: "Thank you, and one question",
    body: `Thanks for running a full assignment in Uniflow, from booking to marks. What is the one thing we should change before the next assignment?`,
  }),
};

/** A Gmail compose window with the email filled in, sent from the admin's own mailbox. */
export function gmailComposeUrl(to: string, email: { subject: string; body: string }): string {
  const q = new URLSearchParams({ view: "cm", fs: "1", to, su: email.subject, body: email.body });
  return `https://mail.google.com/mail/?${q.toString()}`;
}
