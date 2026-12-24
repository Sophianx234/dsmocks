import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInviteView } from "@/components/accept-invite-view";

export const metadata: Metadata = {
  title: "Accept Team Invitation | D smocks",
  description: "Set up your D smocks admin team account.",
};

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background font-mono text-[13px] text-muted-foreground">
          Loading invitation...
        </div>
      }
    >
      <AcceptInviteView />
    </Suspense>
  );
}
