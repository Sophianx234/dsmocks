"use client";

import { Fragment } from "react";
import { useLanguage } from "@/components/language-provider";

function FreeShippingIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Gift ribbon bow on top of cargo box */}
      <path
        d="M17.25 17.5C12.8 17.5 11.2 13.4 13.5 11.6C15.5 10.1 17.25 13.5 17.25 17.5Z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.25 17.5C21.7 17.5 23.3 13.4 21 11.6C19 10.1 17.25 13.5 17.25 17.5Z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Truck cargo box */}
      <path
        d="M10.1 33.5H6.6C5.99 33.5 5.5 33.01 5.5 32.4V18.6C5.5 17.99 5.99 17.5 6.6 17.5H27.9C28.51 17.5 29 17.99 29 18.6V33.5H16.9"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Truck cab & windshield */}
      <path
        d="M29 21.5H36.2L42.2 27.8V32.4C42.2 33.01 41.71 33.5 41.1 33.5H38.9"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M29 33.5H32.1"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M32.5 21.5V27.5H41.8"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Wheels */}
      <circle cx="13.5" cy="34.5" r="3.4" strokeWidth="2.1" />
      <circle cx="35.5" cy="34.5" r="3.4" strokeWidth="2.1" />

      {/* "FREE" lettering inside cargo box */}
      <path
        d="M9.2 28.1V23.2H12.1M9.2 25.6H11.5M13.8 28.1V23.2H15.9C16.8 23.2 17.3 23.7 17.3 24.5C17.3 25.3 16.8 25.8 15.9 25.8H13.8M15.8 25.8L17.3 28.1M21.7 23.2H19.1V28.1H21.7M19.1 25.65H21.2M26.1 23.2H23.5V28.1H26.1M23.5 25.65H25.6"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Support24Icon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Solid left-to-top circular arrow arc */}
      <path
        d="M31.5 37A15 15 0 1 1 24.6 9"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {/* Top right-pointing arrowhead */}
      <path
        d="M21.4 5.8L25.4 9L21.4 12.2"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Dotted right arc */}
      <circle cx="33.64" cy="12.51" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="37.81" cy="18.14" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="38.96" cy="25.05" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="36.86" cy="31.73" r="1.35" fill="currentColor" stroke="none" />

      {/* Centered "24" */}
      <path
        d="M17.2 21.1C17.2 19.3 18.6 18.3 20.3 18.3C22 18.3 23.2 19.3 23.2 20.8C23.2 22.1 22.2 23.1 17.2 27.5H23.4"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M29.4 27.5V18.3L25.1 24.6H31.1"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MoneyReturnIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Inner coin circle */}
      <circle cx="24" cy="24" r="9.8" strokeWidth="2.1" />

      {/* Dollar sign inside coin */}
      <path
        d="M24 17.8V30.2"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M26.7 20.5C26.7 19.2 25.5 18.5 24 18.5C22.4 18.5 21.3 19.3 21.3 20.5C21.3 21.9 22.5 22.4 24 22.9C25.5 23.4 26.7 24 26.7 25.5C26.7 26.8 25.5 27.6 24 27.6C22.4 27.6 21.2 26.8 21.2 25.5"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Outer circular return arrow */}
      <path
        d="M9.9 18.3A15.2 15.2 0 1 1 13.25 34.75"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M17.5 35.1L13.1 34.6L13.6 39"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ServiceHighlights() {
  const { t } = useLanguage();
  const highlights = [
    {
      title: t.services.freeShippingTitle,
      description: t.services.freeShippingDesc,
      Icon: FreeShippingIcon,
    },
    {
      title: t.services.supportTitle,
      description: t.services.supportDesc,
      Icon: Support24Icon,
    },
    {
      title: t.services.returnTitle,
      description: t.services.returnDesc,
      Icon: MoneyReturnIcon,
    },
  ] as const;

  return (
    <section
      aria-label="Store guarantees"
      className="mx-auto w-full max-w-[980px] py-8 sm:py-12"
    >
      <div className="flex flex-col items-center gap-8 md:flex-row md:items-center md:justify-between md:gap-0">
        {highlights.map(({ title, description, Icon }, index) => (
          <Fragment key={title}>
            <div className="group flex flex-1 flex-col items-center px-4 text-center sm:px-6">
              <Icon className="size-11 text-[#1c2026] transition-colors duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary" />
              <h2 className="mt-3.5 text-[15.5px] font-medium tracking-[-0.01em] text-foreground">
                {title}
              </h2>
              <p className="mt-1.5 max-w-[230px] text-[13px] leading-[1.6] text-muted-foreground">
                {description}
              </p>
            </div>

            {index < highlights.length - 1 && (
              <div
                aria-hidden="true"
                className="hidden h-11 w-px shrink-0 bg-[#dfe3eb] md:block"
              />
            )}
          </Fragment>
        ))}
      </div>
    </section>
  );
}
