/**
 * The get-started checklist a new TA or instructor sees on their dashboard
 * (#208): the four steps between signing in and students booking demos.
 * Pure: the service counts what exists, this decides what to show.
 */

export interface GettingStartedFacts {
  /** The first of their active courses as staff, if any. */
  courseId: string | null;
  /** Its first assignment, if any. */
  assignmentId: string | null;
  hasPublishedSlots: boolean;
  hasStudents: boolean;
}

export interface GettingStartedStep {
  key: "course" | "assignment" | "slots" | "students";
  label: string;
  hint: string;
  done: boolean;
  href: string;
}

/** The steps, in order, or null once they're all done (the checklist disappears). */
export function gettingStarted(f: GettingStartedFacts): GettingStartedStep[] | null {
  const course = f.courseId ? `/courses/${f.courseId}/manage` : "/courses/new";
  const steps: GettingStartedStep[] = [
    { key: "course", label: "Create your course", hint: "Code, title and term. You join it as its TA.", done: Boolean(f.courseId), href: "/courses/new" },
    {
      key: "assignment",
      label: "Add the assignment students will demo",
      hint: "Its marking rubric and when demos can happen.",
      done: Boolean(f.assignmentId),
      href: course,
    },
    {
      key: "slots",
      label: "Open demo slots",
      hint: "Add when you're available, then publish.",
      done: f.hasPublishedSlots,
      href: f.courseId && f.assignmentId ? `/courses/${f.courseId}/manage/assignments/${f.assignmentId}` : course,
    },
    {
      key: "students",
      label: "Add your students",
      hint: "Import the class list; each student gets an invite and can book.",
      done: f.hasStudents,
      href: f.courseId ? `/courses/${f.courseId}/manage/roster` : course,
    },
  ];
  return steps.every((s) => s.done) ? null : steps;
}
