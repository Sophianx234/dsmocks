import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Refund Policy",
  description:
    "Eligibility, timelines, and process for exchanges, returns, and refunds on D smocks orders.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <main className="w-full flex-1 bg-background text-foreground">
      <article className="mx-auto w-full max-w-[800px] px-6 py-16 sm:px-10 sm:py-24">
        <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-primary uppercase">
          Legal
        </p>
        <h1 className="mt-3 font-serif text-[38px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#181d25] sm:text-[48px]">
          Refund Policy
        </h1>
        <p className="mt-3 font-mono text-[12px] text-muted-foreground">
          Last updated: December 2026
        </p>

        <div className="mt-10 space-y-8 rounded-[4px] border border-[#e6eaf0] bg-surface p-6 text-[14.5px] leading-[1.75] text-muted-foreground sm:p-10">
          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              1. 7-Day Return &amp; Exchange Window
            </h2>
            <p className="mt-2">
              If your order isn&apos;t quite the right fit, you may request an
              exchange or refund within <strong>7 days of delivery</strong>.
              Items must be unworn, unwashed, and returned in their original
              condition with tags intact.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              2. Damaged or Incorrect Items
            </h2>
            <p className="mt-2">
              If you receive a damaged garment or the wrong size/style, contact
              us within 48 hours of delivery with your order number and a quick
              photo. We will arrange a priority replacement or full refund at no
              extra delivery cost.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              3. Refund Processing via Paystack
            </h2>
            <p className="mt-2">
              Once a return is received and inspected, approved refunds are
              issued back to your original Paystack payment method (Mobile Money
              or card). Refunds typically reflect within{" "}
              <span className="font-mono text-[#181d25]">3–7 business days</span>{" "}
              depending on your bank or network provider.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              4. Handwoven Craft Note
            </h2>
            <p className="mt-2">
              Traditional fugu cotton strips are woven by hand. Slight natural
              variations in thread density, stripe alignment, or dye shade are
              normal marks of authentic craftsmanship and are not considered
              defects.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
          >
            Contact Support
          </Link>
          <Link
            href="/orders"
            className="inline-flex h-10 items-center justify-center rounded-[3px] border border-[#dce1ea] bg-surface px-5 text-[13px] font-semibold text-[#181d25] transition-colors hover:border-primary hover:text-primary"
          >
            Track an Order
          </Link>
        </div>
      </article>
    </main>
  );
}
