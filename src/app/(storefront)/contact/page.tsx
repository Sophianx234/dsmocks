import type { Metadata } from "next";
import Link from "next/link";
import {
  MdLocationOn,
  MdMailOutline,
  MdPhone,
  MdSchedule,
} from "react-icons/md";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Reach the D smocks team for sizing guidance, order tracking, delivery inquiries, and corporate orders.",
  alternates: { canonical: "/contact" },
};

const CONTACT_DETAILS = [
  {
    label: "Email",
    value: "support@dsmocks.com",
    note: "Replies within one business day.",
    Icon: MdMailOutline,
  },
  {
    label: "Phone / WhatsApp",
    value: "020 000 0000",
    note: "Order updates, dispatch, and sizing help.",
    Icon: MdPhone,
  },
  {
    label: "Studio Location",
    value: "Accra, Ghana",
    note: "Dispatching nationwide across all 16 regions.",
    Icon: MdLocationOn,
  },
  {
    label: "Support Hours",
    value: "Mon – Sat · 8:00 AM – 6:00 PM GMT",
    note: "Orders before 2:00 PM GMT dispatch next business day.",
    Icon: MdSchedule,
  },
] as const;

export default function ContactPage() {
  return (
    <main className="w-full flex-1 bg-background text-foreground">
      <section className="mx-auto w-full max-w-[880px] px-6 py-16 sm:px-10 sm:py-24">
        <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-primary uppercase">
          Support
        </p>
        <h1 className="mt-3 font-serif text-[38px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#181d25] sm:text-[48px]">
          Contact D smocks
        </h1>
        <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.7] text-muted-foreground">
          Have a question about sizing, your payment, Ghana-wide delivery, or a
          custom group order? Reach our team directly using any channel below.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {CONTACT_DETAILS.map(({ label, value, note, Icon }) => (
            <div
              key={label}
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <span className="inline-flex size-9 items-center justify-center rounded-[3px] bg-primary/10 text-primary">
                <Icon className="size-4.5" />
              </span>
              <p className="mt-4 font-mono text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                {label}
              </p>
              <p className="mt-1 text-[16px] font-semibold text-[#181d25]">
                {value}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                {note}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-5">
          <div>
            <p className="text-[14.5px] font-semibold text-[#181d25]">
              Checking on an existing order?
            </p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Verify your email with a quick 6-digit code to see live delivery
              status.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/orders"
              className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
            >
              Track Orders
            </Link>
            <Link
              href="/faqs"
              className="inline-flex h-10 items-center justify-center rounded-[3px] border border-[#dce1ea] bg-surface px-5 text-[13px] font-semibold text-[#181d25] transition-colors hover:border-primary hover:text-primary"
            >
              Read FAQs
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
