import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInviteView } from "@/components/accept-invite-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Accept Team Invitation",
  description: "Set up your D smocks admin team account.",
  robots: NOINDEX_ROBOTS,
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
