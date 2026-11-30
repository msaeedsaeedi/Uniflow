import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { PublicSubmit } from "@/components/public/public-submit";
import { PublicHeading } from "@/components/public/public-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCurrentUser } from "@/server/auth/session";
import { SUPPORT_EMAIL, supportMailto } from "@/lib/site";

export const metadata = { title: "Sign in" };

/**
 * Two fields and one big action, with "Forgot password?" right under it. Below the card,
 * for people who don't have a password yet: how accounts work, "Didn't get your invite?",
 * and how staff can start using Uniflow (#208).
 */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  return (
    <>
      <PublicHeading title="Sign in" center />
      <Card>
        <CardContent>
          <ActionForm action={loginAction} className="space-y-4">
            <input type="hidden" name="next" value={typeof next === "string" ? next : ""} />
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <PublicSubmit>Sign in</PublicSubmit>
          </ActionForm>
          <Link
            href="/forgot-password"
            className="mt-2 flex min-h-11 w-full items-center justify-center rounded-full text-sm text-[var(--text-2)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text)]"
          >
            Forgot password?
          </Link>
        </CardContent>
      </Card>
      <div className="mx-auto mt-5 max-w-[360px] space-y-2 text-center text-[13px] leading-relaxed text-[var(--text-3)]">
        <p>
          <span className="font-medium text-[var(--text-2)]">New here?</span> Uniflow is invite-only. Your TA or instructor adds you to their course,
          and you get an email from Uniflow to set your password.
        </p>
        <Link href="/resend-invite" className="inline-flex min-h-11 items-center px-2 text-sm text-[var(--text-2)] underline underline-offset-2 hover:text-[var(--text)]">
          Didn&apos;t get your invite?
        </Link>
        <p>
          Teaching a course and want to use Uniflow?{" "}
          <a href={supportMailto("Using Uniflow for my course")} className="text-[var(--text-2)] underline underline-offset-2">
            Email {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </div>
    </>
  );
}
