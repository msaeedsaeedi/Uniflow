import Link from "next/link";
import { resendInviteAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { PublicSubmit } from "@/components/public/public-submit";
import { PublicHeading } from "@/components/public/public-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SUPPORT_EMAIL, supportMailto } from "@/lib/site";

export const metadata = { title: "Get a new invite" };

export default function ResendInvitePage() {
  return (
    <>
      <PublicHeading title="Didn't get your invite?" center />
      <Card>
        <CardContent>
          <p className="mb-5 text-[var(--text-2)]">
            Search your inbox and spam for &ldquo;Uniflow&rdquo; first. Otherwise, enter the email your TA or instructor used and we&apos;ll send a new
            link.
          </p>
          <ActionForm action={resendInviteAction} className="space-y-4" resetOnSuccess>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
            </div>
            <PublicSubmit>Send a new invite</PublicSubmit>
          </ActionForm>
          <p className="mt-4 text-[13px] leading-relaxed text-[var(--text-3)]">
            Nothing arrives? Your address may not be on the course yet: ask your TA or instructor, or email{" "}
            <a href={supportMailto("Invite problem")} className="text-[var(--text-2)] underline underline-offset-2">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
          <Link href="/login" className="mt-2 flex min-h-11 w-full items-center justify-center rounded-full text-sm text-[var(--text-2)] transition-colors hover:bg-white/[0.04] hover:text-[var(--text)]">
            Back to sign in
          </Link>
        </CardContent>
      </Card>
    </>
  );
}
