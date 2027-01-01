import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQs",
  description:
    "Frequently asked questions about D smocks orders, sizing, Paystack payments, delivery, and garment care.",
  alternates: { canonical: "/faqs" },
};

const FAQS = [
  {
    question: "How do I track my order after checkout?",
    answer:
      "Sign in to your account and visit the Orders page to follow each stage of your order — from Order Placed through Picked, Packed, Shipped, and Delivered.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "All online payments are processed securely through Paystack, supporting Mobile Money (MTN MoMo, Telecel Cash, AirtelTigo Money) as well as Visa and Mastercard debit/credit cards.",
  },
  {
    question: "Do you deliver outside Accra?",
    answer:
      "Yes. We deliver across all 16 regions of Ghana. Select your region at checkout to see the exact delivery fee before paying.",
  },
  {
    question: "How should I care for a handwoven smock?",
    answer:
      "Dry cleaning or gentle cold hand-washing with mild soap is recommended to preserve the natural cotton weave and embroidery. Dry flat in the shade and press on a warm setting.",
  },
  {
    question: "How do I choose the right size?",
    answer:
      "Smocks are tailored with a relaxed, breathable silhouette. Check the size selector on each product page, and if you are between sizes we recommend sizing up for a traditional drape.",
  },
  {
    question: "Can I save items and finish checkout on another device?",
    answer:
      "Yes. When you are signed in, both your shopping bag and wishlist stay synced to your account across devices.",
  },
] as const;

export default function FaqsPage() {
  return (
    <main className="w-full flex-1 bg-background text-foreground">
      <section className="mx-auto w-full max-w-[840px] px-6 py-16 sm:px-10 sm:py-24">
        <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-primary uppercase">
          Help &amp; Information
        </p>
        <h1 className="mt-3 font-serif text-[42px] leading-[1.08] tracking-[-0.01em] text-[#181d25] sm:text-[56px]">
          Frequently Asked Questions
        </h1>
        <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.7] text-muted-foreground">
          Answers to common questions about ordering, payments, Ghana-wide delivery, and caring
          for your handloom garments.
        </p>

        <div className="mt-12 divide-y divide-[#e6eaf0] border border-[#e6eaf0] bg-surface rounded-[4px]">
          {FAQS.map((item) => (
            <div key={item.question} className="px-6 py-6 sm:px-8">
              <h2 className="text-[15.5px] font-semibold text-[#181d25]">
                {item.question}
              </h2>
              <p className="mt-2.5 text-[14.5px] leading-[1.7] text-muted-foreground">
                {item.answer}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border border-[#e6eaf0] bg-surface px-6 py-5 rounded-[4px]">
          <div>
            <p className="text-[14.5px] font-medium text-[#181d25]">
              Looking for an existing order?
            </p>
            <p className="mt-0.5 text-[13.5px] text-muted-foreground">
              View live status updates directly from your account.
            </p>
          </div>
          <Link
            href="/orders"
            className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-medium text-primary-foreground transition-opacity duration-150 hover:opacity-90"
          >
            Go to Orders
          </Link>
        </div>
      </section>
    </main>
  );
}
