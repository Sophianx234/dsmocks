import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover D smocks — authentic handwoven Ghanaian smocks, contemporary silhouettes, careers, corporate orders, and investor information.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="w-full flex-1 bg-background text-foreground">
      <section className="mx-auto w-full max-w-[960px] px-6 py-16 sm:px-10 sm:py-24">
        <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-primary uppercase">
          Our Heritage
        </p>
        <h1 className="mt-3 font-serif text-[42px] leading-[1.08] tracking-[-0.01em] text-[#181d25] sm:text-[56px]">
          About D smocks
        </h1>
        <p className="mt-5 max-w-[66ch] text-[15.5px] leading-[1.75] text-muted-foreground">
          D smocks brings the artistry of Northern Ghanaian handloom weaving into everyday
          contemporary wardrobes. Every garment begins with narrow cotton strips woven by
          skilled artisans, carefully joined and embroidered for structure, breathability,
          and lasting character.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <div className="border border-[#e6eaf0] bg-surface p-6 rounded-[4px]">
            <p className="font-mono text-[11px] text-primary uppercase">Craft</p>
            <h2 className="mt-2 text-[15px] font-semibold text-[#181d25]">
              Handloom Authentic
            </h2>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-muted-foreground">
              Traditional fugu strips woven in small batches for enduring texture and color depth.
            </p>
          </div>
          <div className="border border-[#e6eaf0] bg-surface p-6 rounded-[4px]">
            <p className="font-mono text-[11px] text-primary uppercase">Design</p>
            <h2 className="mt-2 text-[15px] font-semibold text-[#181d25]">
              Tailored for Today
            </h2>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-muted-foreground">
              Clean silhouettes across men&apos;s smocks, women&apos;s dresses, bags, and kufi caps.
            </p>
          </div>
          <div className="border border-[#e6eaf0] bg-surface p-6 rounded-[4px]">
            <p className="font-mono text-[11px] text-primary uppercase">Community</p>
            <h2 className="mt-2 text-[15px] font-semibold text-[#181d25]">
              Artisan Partnerships
            </h2>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-muted-foreground">
              Working directly with weavers and tailors across Ghana to sustain generational skill.
            </p>
          </div>
        </div>

        <div className="mt-14 space-y-6">
          <section
            id="careers"
            className="scroll-mt-24 border border-[#e6eaf0] bg-surface p-6 sm:p-8 rounded-[4px]"
          >
            <h2 className="font-serif text-[30px] leading-[1.15] text-[#181d25]">
              Careers
            </h2>
            <p className="mt-3 max-w-[65ch] text-[14.5px] leading-[1.7] text-muted-foreground">
              We are always pleased to meet thoughtful tailors, textile merchandisers,
              dispatch coordinators, and digital craftspeople who care deeply about Ghanaian
              fashion and customer experience.
            </p>
          </section>

          <section
            id="corporate"
            className="scroll-mt-24 border border-[#e6eaf0] bg-surface p-6 sm:p-8 rounded-[4px]"
          >
            <h2 className="font-serif text-[30px] leading-[1.15] text-[#181d25]">
              Corporate &amp; Bulk Orders
            </h2>
            <p className="mt-3 max-w-[65ch] text-[14.5px] leading-[1.7] text-muted-foreground">
              D smocks partners with institutions, wedding parties, and cultural organizations
              for coordinated group attire, executive gifting, and custom seasonal weaves.
            </p>
          </section>

          <section
            id="investors"
            className="scroll-mt-24 border border-[#e6eaf0] bg-surface p-6 sm:p-8 rounded-[4px]"
          >
            <h2 className="font-serif text-[30px] leading-[1.15] text-[#181d25]">
              Investors
            </h2>
            <p className="mt-3 max-w-[65ch] text-[14.5px] leading-[1.7] text-muted-foreground">
              We are building a resilient, modern African heritage apparel house grounded in
              transparent local sourcing and direct-to-customer craft.
            </p>
          </section>
        </div>

        <div className="mt-10">
          <Link
            href="/shop"
            className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-6 text-[13px] font-medium text-primary-foreground transition-opacity duration-150 hover:opacity-90"
          >
            Explore the Collection
          </Link>
        </div>
      </section>
    </main>
  );
}
