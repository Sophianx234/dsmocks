import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How D smocks collects, uses, and protects your personal information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="w-full flex-1 bg-background text-foreground">
      <article className="mx-auto w-full max-w-[800px] px-6 py-16 sm:px-10 sm:py-24">
        <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-primary uppercase">
          Legal
        </p>
        <h1 className="mt-3 font-serif text-[42px] leading-[1.08] tracking-[-0.01em] text-[#181d25] sm:text-[52px]">
          Privacy Policy
        </h1>
        <p className="mt-3 font-mono text-[12px] text-muted-foreground">
          Last updated: December 2026
        </p>

        <div className="mt-10 space-y-8 border border-[#e6eaf0] bg-surface p-6 sm:p-10 rounded-[4px] text-[14.5px] leading-[1.75] text-muted-foreground">
          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              1. Information We Collect
            </h2>
            <p className="mt-2">
              When you create an account, place an order, or save items to your bag and
              wishlist, we collect your name, email address, phone number, and delivery
              address/location pin needed to fulfill your order.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              2. How We Use Your Information
            </h2>
            <p className="mt-2">
              We use your information to process payments via Paystack, dispatch deliveries
              across Ghana, send order confirmations and verification codes, and keep your
              shopping bag and wishlist synced across devices.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              3. Payment Security
            </h2>
            <p className="mt-2">
              D smocks does not store your full card details or Mobile Money PINs. All
              transactions are encrypted and processed directly by Paystack.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              4. Data Protection &amp; Sharing
            </h2>
            <p className="mt-2">
              We do not sell your personal information. We only share essential delivery
              details (name, phone number, and drop-off location) with our dispatch riders
              and courier partners to complete your order.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
