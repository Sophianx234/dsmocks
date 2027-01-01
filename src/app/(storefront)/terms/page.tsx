import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms and conditions governing the use of the D smocks online store.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main className="w-full flex-1 bg-background text-foreground">
      <article className="mx-auto w-full max-w-[800px] px-6 py-16 sm:px-10 sm:py-24">
        <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-primary uppercase">
          Legal
        </p>
        <h1 className="mt-3 font-serif text-[42px] leading-[1.08] tracking-[-0.01em] text-[#181d25] sm:text-[52px]">
          Terms of Use
        </h1>
        <p className="mt-3 font-mono text-[12px] text-muted-foreground">
          Last updated: December 2026
        </p>

        <div className="mt-10 space-y-8 border border-[#e6eaf0] bg-surface p-6 sm:p-10 rounded-[4px] text-[14.5px] leading-[1.75] text-muted-foreground">
          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              1. Orders &amp; Availability
            </h2>
            <p className="mt-2">
              All orders placed on D smocks are subject to stock availability and payment
              confirmation. Prices are displayed in Ghana Cedis (GHS) at checkout unless
              otherwise indicated.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              2. Handcrafted Garments
            </h2>
            <p className="mt-2">
              Our smocks and accessories are made from handwoven strips. Slight variations in
              pattern alignment, weave tension, or shade are authentic characteristics of
              handloom production and not defects.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              3. Delivery &amp; Accuracy
            </h2>
            <p className="mt-2">
              Customers are responsible for providing an accurate phone number and delivery
              location at checkout. Delivery windows are estimates and may vary due to weather
              or intercity courier schedules.
            </p>
          </section>

          <section>
            <h2 className="text-[16px] font-semibold text-[#181d25]">
              4. Account Security
            </h2>
            <p className="mt-2">
              You are responsible for maintaining the confidentiality of your account
              credentials and for all activity conducted under your signed-in session.
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
