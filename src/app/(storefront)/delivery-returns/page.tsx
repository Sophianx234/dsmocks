import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Delivery & Returns",
  description:
    "Delivery timelines to different regions within Ghana , Premier Delivery options, and our returns and exchanges policy.",
  alternates: { canonical: "/delivery-returns" },
};

const DELIVERY_TIERS = [
  {
    region: "Greater Accra",
    window: "1 – 2 business days",
    detail: "Direct rider dispatch from our studio with live phone confirmation.",
  },
  {
    region: "Ashanti, Central & Eastern Regions",
    window: "2 – 3 business days",
    detail: "Reliable intercity courier delivery to your home, office, or parcel desk.",
  },
  {
    region: "Northern, Savanna, Upper East & Other Regions",
    window: "3 – 5 business days",
    detail: "Tracked regional dispatch covering all 16 regions of Ghana.",
  },
] as const;

export default function DeliveryReturnsPage() {
  return (
    <main className="w-full flex-1 bg-background text-foreground">
      <section className="mx-auto w-full max-w-[960px] px-6 py-16 sm:px-10 sm:py-24">
        <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-primary uppercase">
          Help &amp; Information
        </p>
        <h1 className="mt-3 font-serif text-[42px] leading-[1.08] tracking-[-0.01em] text-[#181d25] sm:text-[56px]">
          Delivery &amp; Returns
        </h1>
        <p className="mt-4 max-w-[62ch] text-[15px] leading-[1.7] text-muted-foreground">
          Every D smocks garment is carefully pressed, folded, and dispatched from Ghana.
          Exact delivery fees are calculated automatically at checkout based on your region.
        </p>

        {/* Regional Delivery Table */}
        <div className="mt-12 border border-[#e6eaf0] bg-surface rounded-[4px]">
          <div className="border-b border-[#e6eaf0] px-6 py-4">
            <h2 className="text-[12px] font-bold tracking-[0.08em] text-[#181d25] uppercase">
              Standard Regional Delivery
            </h2>
          </div>
          <div className="divide-y divide-[#eceff4]">
            {DELIVERY_TIERS.map((tier) => (
              <div
                key={tier.region}
                className="flex flex-col gap-2 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-[15px] font-medium text-[#181d25]">
                    {tier.region}
                  </p>
                  <p className="mt-1 text-[13.5px] text-muted-foreground">
                    {tier.detail}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[12.5px] text-primary tabular-nums">
                  {tier.window}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Premier Delivery */}
        <section
          id="express"
          className="mt-12 scroll-mt-24 border border-[#e6eaf0] bg-surface p-6 sm:p-8 rounded-[4px]"
        >
          <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-primary uppercase">
            Priority Service
          </p>
          <h2 className="mt-2 font-serif text-[32px] leading-[1.15] text-[#181d25]">
            Premier Delivery
          </h2>
          <p className="mt-3 max-w-[65ch] text-[14.5px] leading-[1.7] text-muted-foreground">
            Need your smock for an upcoming ceremony, festival, or travel date? Orders placed
            before <span className="font-mono text-[#181d25]">2:00 PM GMT</span> within
            Greater Accra qualify for prioritized next-business-day dispatch. Our courier team
            will call the phone number provided at checkout before arrival.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-medium text-primary-foreground transition-opacity duration-150 hover:opacity-90"
            >
              Shop Collection
            </Link>
            <Link
              href="/orders"
              className="inline-flex h-10 items-center justify-center rounded-[3px] border border-[#dce1e8] bg-surface px-5 text-[13px] font-medium text-[#181d25] transition-colors duration-150 hover:border-primary hover:text-primary"
            >
              Track an Order
            </Link>
          </div>
        </section>

        {/* Returns & Exchanges */}
        <section className="mt-12 border-t border-[#e6eaf0] pt-10">
          <h2 className="font-serif text-[32px] leading-[1.15] text-[#181d25]">
            Returns &amp; Exchanges
          </h2>
          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            <div className="border border-[#e6eaf0] bg-surface p-6 rounded-[4px]">
              <h3 className="text-[14px] font-semibold text-[#181d25]">
                7-Day Exchange Window
              </h3>
              <p className="mt-2 text-[14px] leading-[1.65] text-muted-foreground">
                Unworn garments in original condition with tags intact may be exchanged for a
                different size or style within 7 days of delivery.
              </p>
            </div>
            <div className="border border-[#e6eaf0] bg-surface p-6 rounded-[4px]">
              <h3 className="text-[14px] font-semibold text-[#181d25]">
                Bespoke &amp; Handloom Note
              </h3>
              <p className="mt-2 text-[14px] leading-[1.65] text-muted-foreground">
                Because each fugu strip is woven on traditional looms, subtle variations in
                thread texture and dye tone are natural marks of authentic craftsmanship.
              </p>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
