import { describe, expect, it } from "vitest";
import { daysSince, gmailComposeUrl, outreachEmail, pipelineStage, PIPELINE_STAGES, type PipelineFacts } from "@/domain/pipeline";

const d = (day: number) => new Date(Date.UTC(2026, 10, day));
const none: PipelineFacts = {
  invitedAt: d(1),
  signedIn: null,
  course: null,
  assignment: null,
  slotsOpen: null,
  booked: null,
  demosRun: null,
  marksSubmitted: null,
};

describe("pipelineStage", () => {
  it("is Invited, since the invite, until they sign in", () => {
    expect(pipelineStage(none)).toEqual({ stage: "INVITED", since: d(1) });
  });

  it("is the furthest step reached, since when it was reached", () => {
    expect(pipelineStage({ ...none, signedIn: d(2), course: d(3) })).toEqual({ stage: "COURSE", since: d(3) });
    expect(pipelineStage({ ...none, signedIn: d(2), course: d(3), assignment: d(4), slotsOpen: d(5), booked: d(6) })).toEqual({
      stage: "BOOKED",
      since: d(6),
    });
  });

  it("counts a step done out of order", () => {
    expect(pipelineStage({ ...none, signedIn: d(2), course: d(3), assignment: d(4), marksSubmitted: d(9) }).stage).toBe("MARKS_SUBMITTED");
  });
});

describe("daysSince", () => {
  it("counts whole days and never goes negative", () => {
    expect(daysSince(d(1), new Date(Date.UTC(2026, 10, 4, 12)))).toBe(3);
    expect(daysSince(d(5), d(4))).toBe(0);
  });
});

describe("outreachEmail", () => {
  const ctx = { name: "Ayesha Khan", sender: "Saeed", appUrl: "https://uniflow.example.edu" };

  it("has a template for every stage, greeting by first name and signed by the sender", () => {
    for (const stage of PIPELINE_STAGES) {
      const e = outreachEmail(stage, ctx);
      expect(e.subject).not.toBe("");
      expect(e.body.startsWith("Hi Ayesha,\n\n")).toBe(true);
      expect(e.body.endsWith("Thanks,\nSaeed")).toBe(true);
    }
  });

  it("links to the app where the next step is", () => {
    expect(outreachEmail("SIGNED_IN", ctx).body).toContain("https://uniflow.example.edu/courses/new");
  });
});

describe("gmailComposeUrl", () => {
  it("fills recipient, subject and body, encoded", () => {
    const url = new URL(gmailComposeUrl("ta@uni.edu", { subject: "Hi & welcome", body: "Line 1\nLine 2" }));
    expect(url.origin + url.pathname).toBe("https://mail.google.com/mail/");
    expect(url.searchParams.get("view")).toBe("cm");
    expect(url.searchParams.get("to")).toBe("ta@uni.edu");
    expect(url.searchParams.get("su")).toBe("Hi & welcome");
    expect(url.searchParams.get("body")).toBe("Line 1\nLine 2");
  });
});
