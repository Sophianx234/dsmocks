"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  MdCheck,
  MdHelpOutline,
  MdKeyboardArrowDown,
} from "react-icons/md";
import type { SelectedMapAddress } from "@/components/delivery-map";

const DeliveryMap = dynamic(() => import("@/components/delivery-map"), {
  ssr: false,
  loading: () => (
    <div className="mb-3.5 flex h-[346px] w-full items-center justify-center rounded-[4px] border border-[#d6dce6] bg-[#eef1f6] font-mono text-[12px] text-muted-foreground sm:h-[371px]">
      Loading interactive map...
    </div>
  ),
});

const REGIONS_BY_COUNTRY: Record<string, readonly string[]> = {
  Ghana: [
    "Greater Accra",
    "Northern (Tamale)",
    "Upper East (Bolgatanga)",
    "Ashanti",
    "Western",
    "Eastern",
    "Volta",
    "Central",
  ],
  Nigeria: ["Lagos", "Abuja (FCT)", "Rivers", "Kano", "Oyo", "Enugu"],
  "United Kingdom": [
    "Greater London",
    "West Midlands",
    "Greater Manchester",
    "West Yorkshire",
    "Scotland",
  ],
  "United States": [
    "New York",
    "California",
    "Texas",
    "Georgia",
    "Maryland",
    "Illinois",
  ],
};

function OutlineBagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6.2 7.5H17.8L18.8 20H5.2L6.2 7.5Z"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9 7.5V6C9 4.34 10.34 3 12 3C13.66 3 15 4.34 15 6V7.5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckoutView() {
  const [email, setEmail] = useState("");
  const [emailOffers, setEmailOffers] = useState(false);

  const [country, setCountry] = useState("Ghana");
  const [detectedCountry, setDetectedCountry] = useState<string | null>(null);
  const [detectedRegion, setDetectedRegion] = useState<string | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [apartment, setApartment] = useState("");
  const [city, setCity] = useState("");
  const [regionState, setRegionState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [phone, setPhone] = useState("");

  const [saveInfo, setSaveInfo] = useState(false);
  const [textOffers, setTextOffers] = useState(false);

  const [shippingMethod, setShippingMethod] = useState<"standard" | "express">(
    "standard",
  );
  const [billingMode, setBillingMode] = useState<"same" | "different">("same");
  const [billingAddress, setBillingAddress] = useState("");
  const [billingCity, setBillingCity] = useState("");
  const [billingPostal, setBillingPostal] = useState("");

  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [deliveryNote, setDeliveryNote] = useState("");

  const [activeTooltip, setActiveTooltip] = useState<"email" | "phone" | null>(
    null,
  );
  const [showValidationHint, setShowValidationHint] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);

  const hasAddressForShipping =
    address.trim().length >= 3 && city.trim().length >= 2;

  const isFormComplete =
    email.trim().includes("@") &&
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    hasAddressForShipping &&
    (billingMode === "same" ||
      (billingAddress.trim().length > 0 && billingCity.trim().length > 0));

  const subtotal = 77.98;
  const shippingCost = useMemo(() => {
    if (!hasAddressForShipping) return null;
    return shippingMethod === "express" ? 12.0 : 0.0;
  }, [hasAddressForShipping, shippingMethod]);

  const taxes = 0.0;
  const total = subtotal + (shippingCost ?? 0) + taxes;

  const countryOptions = useMemo(() => {
    const base = Object.keys(REGIONS_BY_COUNTRY);
    if (detectedCountry && !base.includes(detectedCountry)) {
      return [detectedCountry, ...base];
    }
    return base;
  }, [detectedCountry]);

  const stateOptions = useMemo(() => {
    const base = [...(REGIONS_BY_COUNTRY[country] ?? [])];
    if (detectedRegion && !base.includes(detectedRegion)) {
      return [detectedRegion, ...base];
    }
    return base;
  }, [country, detectedRegion]);

  const handleMapAddressSelect = useCallback(
    (selection: SelectedMapAddress) => {
      if (selection.address) {
        setAddress(selection.address);
      }
      if (selection.city) {
        setCity(selection.city);
      }
      if (selection.postalCode) {
        setPostalCode(selection.postalCode);
      }

      let activeCountry = country;
      if (selection.country) {
        const matchedCountry = Object.keys(REGIONS_BY_COUNTRY).find(
          (c) => c.toLowerCase() === selection.country.toLowerCase(),
        );
        if (matchedCountry) {
          activeCountry = matchedCountry;
          setCountry(matchedCountry);
        } else {
          activeCountry = selection.country;
          setDetectedCountry(selection.country);
          setCountry(selection.country);
        }
      }

      if (selection.region) {
        const knownRegions = REGIONS_BY_COUNTRY[activeCountry] ?? [];
        const cleanRegion = selection.region
          .replace(/\s+Region$/i, "")
          .replace(/\s+State$/i, "")
          .trim();
        const matchedRegion = knownRegions.find(
          (r) =>
            r.toLowerCase().includes(cleanRegion.toLowerCase()) ||
            cleanRegion.toLowerCase().includes(r.toLowerCase()),
        );
        if (matchedRegion) {
          setRegionState(matchedRegion);
        } else {
          setDetectedRegion(selection.region);
          setRegionState(selection.region);
        }
      }
    },
    [country],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormComplete) {
      setShowValidationHint(true);
      if (!email.trim().includes("@")) {
        emailRef.current?.focus();
      } else if (!firstName.trim()) {
        firstNameRef.current?.focus();
      } else if (!lastName.trim()) {
        lastNameRef.current?.focus();
      } else if (address.trim().length < 3) {
        addressRef.current?.focus();
      } else if (city.trim().length < 2) {
        cityRef.current?.focus();
      }
      return;
    }

    setShowValidationHint(false);
    setOrderPlaced(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface text-foreground">
      {/* Top Distraction-Free Checkout Header */}
      <header className="w-full border-b border-[#e5e9f0] bg-surface">
        <div className="mx-auto flex h-[74px] w-full max-w-[1080px] items-center justify-between px-6 sm:px-10">
          <Link
            href="/"
            aria-label="D smocks home"
            className="inline-flex items-center transition-opacity duration-150 hover:opacity-85"
          >
            <Image
              src="/imgs/logo2.png"
              alt="D smocks"
              width={1532}
              height={320}
              loading="eager"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <Link
            href="/cart"
            aria-label="Return to shopping bag"
            className="inline-flex size-9 items-center justify-center rounded-[3px] text-[#141820] transition-colors duration-150 ease-[var(--ease-out)] hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <OutlineBagIcon className="size-[21px]" />
          </Link>
        </div>
      </header>

      {/* Full-Bleed Two-Tone Checkout Split */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[54%_46%]">
        {/* Left White Form Column */}
        <div className="flex justify-center bg-surface lg:justify-end">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex w-full max-w-[580px] flex-col justify-between px-6 pt-8 pb-10 sm:px-10 lg:py-10 lg:pr-11 lg:pl-10"
          >
            <div>
              {orderPlaced && (
                <div
                  role="status"
                  className="mb-7 rounded-[4px] border border-[#34a874]/45 bg-[#eefaf4] p-4 text-[13px] text-[#1b6e47]"
                >
                  <p className="font-semibold">
                    Order #DSM-20264 ready for Paystack authorization
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#238155]">
                    Confirmation details have been prepared for{" "}
                    <span className="font-mono font-medium">{email}</span>.
                  </p>
                </div>
              )}

              {/* 1. Contact */}
              <section aria-labelledby="checkout-contact-heading">
                <div className="flex items-baseline justify-between gap-4">
                  <h1
                    id="checkout-contact-heading"
                    className="text-[19px] font-semibold tracking-[-0.015em] text-[#141820]"
                  >
                    Contact
                  </h1>
                  <Link
                    href="/login"
                    className="text-[13px] font-medium text-primary underline underline-offset-3 transition-opacity duration-150 hover:opacity-80"
                  >
                    Sign in
                  </Link>
                </div>

                {/* Email Input with ? Help Icon */}
                <div className="relative mt-3.5">
                  <input
                    ref={emailRef}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    aria-label="Email"
                    required
                    className={`h-12 w-full rounded-[3px] border bg-surface pr-10 pl-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none ${
                      showValidationHint && !email.trim().includes("@")
                        ? "border-[#d9383a]"
                        : "border-[#d6dce6]"
                    }`}
                  />

                  <button
                    type="button"
                    aria-label="Email usage info"
                    onClick={() =>
                      setActiveTooltip((prev) =>
                        prev === "email" ? null : "email",
                      )
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#7c8594] transition-colors duration-150 hover:text-primary"
                  >
                    <MdHelpOutline className="size-[18px]" />
                  </button>

                  {activeTooltip === "email" && (
                    <div
                      role="tooltip"
                      className="absolute top-full right-0 z-30 mt-1.5 w-64 rounded-[4px] bg-[#181d25] px-3 py-2 text-[11.5px] leading-relaxed text-white shadow-lg"
                    >
                      We&apos;ll send your D smocks order confirmation and
                      dispatch tracking updates to this email.
                    </div>
                  )}
                </div>

                {/* Email Offers Checkbox */}
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2.5 select-none">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={emailOffers}
                    onClick={() => setEmailOffers((prev) => !prev)}
                    className={`inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-colors duration-150 ${
                      emailOffers
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-[#c7ceda] bg-surface hover:border-primary"
                    }`}
                  >
                    {emailOffers && <MdCheck className="size-3" />}
                  </button>
                  <span className="text-[13px] text-[#1f242d]">
                    Email me with news and offers
                  </span>
                </label>
              </section>

              {/* 2. Delivery */}
              <section
                aria-labelledby="checkout-delivery-heading"
                className="mt-8"
              >
                <h2
                  id="checkout-delivery-heading"
                  className="text-[19px] font-semibold tracking-[-0.015em] text-[#141820]"
                >
                  Delivery
                </h2>

                <div className="mt-3.5">
                  <DeliveryMap onAddressSelect={handleMapAddressSelect} />
                </div>

                <div className="flex flex-col gap-3">
                  {/* Country/Region Floating-Label Select */}
                  <div className="relative rounded-[3px] border border-[#d6dce6] bg-surface transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                    <label
                      htmlFor="checkout-country"
                      className="pointer-events-none block px-3.5 pt-2 text-[11px] leading-none text-[#6d7685]"
                    >
                      Country/Region
                    </label>
                    <select
                      id="checkout-country"
                      value={country}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        setRegionState("");
                      }}
                      className="h-7 w-full cursor-pointer appearance-none bg-transparent pr-9 pb-1.5 pl-3.5 text-[13.5px] font-medium text-[#141820] focus:outline-none"
                    >
                      {countryOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-[#5c6574]" />
                  </div>

                  {/* First Name & Last Name */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      ref={firstNameRef}
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                      aria-label="First name"
                      required
                      className={`h-12 w-full rounded-[3px] border bg-surface px-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none ${
                        showValidationHint && !firstName.trim()
                          ? "border-[#d9383a]"
                          : "border-[#d6dce6]"
                      }`}
                    />
                    <input
                      ref={lastNameRef}
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last name"
                      aria-label="Last name"
                      required
                      className={`h-12 w-full rounded-[3px] border bg-surface px-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none ${
                        showValidationHint && !lastName.trim()
                          ? "border-[#d9383a]"
                          : "border-[#d6dce6]"
                      }`}
                    />
                  </div>

                  {/* Address */}
                  <input
                    ref={addressRef}
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Address"
                    aria-label="Address"
                    required
                    className={`h-12 w-full rounded-[3px] border bg-surface px-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none ${
                      showValidationHint && address.trim().length < 3
                        ? "border-[#d9383a]"
                        : "border-[#d6dce6]"
                    }`}
                  />

                  {/* Apartment, suite, etc. (optional) */}
                  <input
                    type="text"
                    value={apartment}
                    onChange={(e) => setApartment(e.target.value)}
                    placeholder="Apartment, suite, etc. (optional)"
                    aria-label="Apartment, suite, etc. (optional)"
                    className="h-12 w-full rounded-[3px] border border-[#d6dce6] bg-surface px-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />

                  {/* City | State | Postal code (optional) */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      ref={cityRef}
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      aria-label="City"
                      required
                      className={`h-12 w-full rounded-[3px] border bg-surface px-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none ${
                        showValidationHint && city.trim().length < 2
                          ? "border-[#d9383a]"
                          : "border-[#d6dce6]"
                      }`}
                    />

                    <div className="relative rounded-[3px] border border-[#d6dce6] bg-surface transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                      <label
                        htmlFor="checkout-state"
                        className="pointer-events-none block px-3 pt-2 text-[10.5px] leading-none text-[#6d7685]"
                      >
                        State
                      </label>
                      <select
                        id="checkout-state"
                        value={regionState}
                        onChange={(e) => setRegionState(e.target.value)}
                        className="h-7 w-full cursor-pointer appearance-none bg-transparent pr-7 pb-1 pl-3 text-[13px] font-medium text-[#141820] focus:outline-none"
                      >
                        <option value="">Select state</option>
                        {stateOptions.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#5c6574]" />
                    </div>

                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="Postal code (optional)"
                      aria-label="Postal code (optional)"
                      className="h-12 w-full rounded-[3px] border border-[#d6dce6] bg-surface px-3.5 text-[13px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>

                  {/* Phone Input with ? Help Icon */}
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone"
                      aria-label="Phone"
                      className="h-12 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-10 pl-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />

                    <button
                      type="button"
                      aria-label="Phone usage info"
                      onClick={() =>
                        setActiveTooltip((prev) =>
                          prev === "phone" ? null : "phone",
                        )
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#7c8594] transition-colors duration-150 hover:text-primary"
                    >
                      <MdHelpOutline className="size-[18px]" />
                    </button>

                    {activeTooltip === "phone" && (
                      <div
                        role="tooltip"
                        className="absolute top-full right-0 z-30 mt-1.5 w-64 rounded-[4px] bg-[#181d25] px-3 py-2 text-[11.5px] leading-relaxed text-white shadow-lg"
                      >
                        In case our dispatch courier needs to contact you about
                        your delivery.
                      </div>
                    )}
                  </div>
                </div>

                {/* Delivery Checkboxes */}
                <div className="mt-3.5 flex flex-col gap-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={saveInfo}
                      onClick={() => setSaveInfo((prev) => !prev)}
                      className={`inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-colors duration-150 ${
                        saveInfo
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-[#c7ceda] bg-surface hover:border-primary"
                      }`}
                    >
                      {saveInfo && <MdCheck className="size-3" />}
                    </button>
                    <span className="text-[13px] text-[#1f242d]">
                      Save this information for next time
                    </span>
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={textOffers}
                      onClick={() => setTextOffers((prev) => !prev)}
                      className={`inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-colors duration-150 ${
                        textOffers
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-[#c7ceda] bg-surface hover:border-primary"
                      }`}
                    >
                      {textOffers && <MdCheck className="size-3" />}
                    </button>
                    <span className="text-[13px] text-[#1f242d]">
                      Text me with news and offers
                    </span>
                  </label>
                </div>
              </section>

              {/* 3. Shipping method */}
              <section
                aria-labelledby="checkout-shipping-heading"
                className="mt-8"
              >
                <h2
                  id="checkout-shipping-heading"
                  className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]"
                >
                  Shipping method
                </h2>

                {!hasAddressForShipping ? (
                  <p className="mt-2.5 text-[13px] text-[#6d7685]">
                    Enter your address to see available shipping methods.
                  </p>
                ) : (
                  <div
                    role="radiogroup"
                    aria-label="Shipping method"
                    className="mt-3 overflow-hidden rounded-[4px] border border-[#d6dce6] bg-surface"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={shippingMethod === "standard"}
                      onClick={() => setShippingMethod("standard")}
                      className={`flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left text-[13px] transition-colors ${
                        shippingMethod === "standard"
                          ? "bg-primary/[0.04] ring-1 ring-primary ring-inset"
                          : "hover:bg-background/60"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`size-4 shrink-0 rounded-full ${
                            shippingMethod === "standard"
                              ? "border-[5px] border-primary bg-white"
                              : "border border-[#c5ccd8] bg-white"
                          }`}
                        />
                        <span>
                          <strong className="font-medium text-[#141820]">
                            Standard Atelier Delivery
                          </strong>
                          <span className="block text-[12px] text-[#6d7685]">
                            3–5 business days
                          </span>
                        </span>
                      </span>
                      <span className="font-mono text-[12.5px] font-semibold text-[#141820]">
                        Free
                      </span>
                    </button>

                    <button
                      type="button"
                      role="radio"
                      aria-checked={shippingMethod === "express"}
                      onClick={() => setShippingMethod("express")}
                      className={`flex w-full cursor-pointer items-center justify-between border-t border-[#e3e7ef] px-4 py-3.5 text-left text-[13px] transition-colors ${
                        shippingMethod === "express"
                          ? "bg-primary/[0.04] ring-1 ring-primary ring-inset"
                          : "hover:bg-background/60"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`size-4 shrink-0 rounded-full ${
                            shippingMethod === "express"
                              ? "border-[5px] border-primary bg-white"
                              : "border border-[#c5ccd8] bg-white"
                          }`}
                        />
                        <span>
                          <strong className="font-medium text-[#141820]">
                            Express Priority Courier
                          </strong>
                          <span className="block text-[12px] text-[#6d7685]">
                            1–2 business days
                          </span>
                        </span>
                      </span>
                      <span className="font-mono text-[12.5px] font-semibold text-[#141820]">
                        £12.00
                      </span>
                    </button>
                  </div>
                )}
              </section>

              {/* 4. Payment */}
              <section
                aria-labelledby="checkout-payment-heading"
                className="mt-8"
              >
                <h2
                  id="checkout-payment-heading"
                  className="text-[19px] font-semibold tracking-[-0.015em] text-[#141820]"
                >
                  Payment
                </h2>
                <p className="mt-1 text-[13px] text-[#6d7685]">
                  All transactions are secure and encrypted.
                </p>

                <div className="mt-3.5 flex items-start justify-between gap-4 rounded-[4px] border border-primary bg-primary/[0.035] p-4">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1 inline-flex size-4.5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-primary bg-white"
                    >
                      <span className="size-2 rounded-full bg-primary" />
                    </span>

                    <div>
                      <p className="text-[13.5px] font-semibold text-[#141820]">
                        Paystack
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-[#4a5260]">
                        You&apos;ll be redirected to Paystack to complete your
                        purchase
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 text-[12px] font-bold tracking-[-0.01em] text-[#0997c9]">
                    Paystack
                  </span>
                </div>
              </section>

              {/* 5. Billing address */}
              <section
                aria-labelledby="checkout-billing-heading"
                className="mt-8"
              >
                <h2
                  id="checkout-billing-heading"
                  className="text-[18px] font-semibold tracking-[-0.015em] text-[#141820]"
                >
                  Billing address
                </h2>

                <div
                  role="radiogroup"
                  aria-label="Billing address preference"
                  className="mt-3.5 overflow-hidden rounded-[4px] border border-[#d6dce6] bg-surface"
                >
                  {/* Option 1: Same as shipping address */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={billingMode === "same"}
                    onClick={() => setBillingMode("same")}
                    className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left text-[13.5px] transition-colors ${
                      billingMode === "same"
                        ? "bg-primary/[0.04] font-medium text-[#141820] ring-1 ring-primary ring-inset"
                        : "text-[#2b313b] hover:bg-background/60"
                    }`}
                  >
                    <span
                      className={`inline-flex size-4.5 shrink-0 items-center justify-center rounded-full ${
                        billingMode === "same"
                          ? "border-[1.5px] border-primary bg-white"
                          : "border border-[#c5ccd8] bg-white"
                      }`}
                    >
                      {billingMode === "same" && (
                        <span className="size-2 rounded-full bg-primary" />
                      )}
                    </span>
                    <span>Same as shipping address</span>
                  </button>

                  {/* Option 2: Use a different billing address */}
                  <div className="border-t border-[#e3e7ef]">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={billingMode === "different"}
                      onClick={() => setBillingMode("different")}
                      className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left text-[13.5px] transition-colors ${
                        billingMode === "different"
                          ? "bg-primary/[0.04] font-medium text-[#141820] ring-1 ring-primary ring-inset"
                          : "text-[#2b313b] hover:bg-background/60"
                      }`}
                    >
                      <span
                        className={`inline-flex size-4.5 shrink-0 items-center justify-center rounded-full ${
                          billingMode === "different"
                            ? "border-[1.5px] border-primary bg-white"
                            : "border border-[#c5ccd8] bg-white"
                        }`}
                      >
                        {billingMode === "different" && (
                          <span className="size-2 rounded-full bg-primary" />
                        )}
                      </span>
                      <span>Use a different billing address</span>
                    </button>

                    {billingMode === "different" && (
                      <div className="flex flex-col gap-3 border-t border-[#e3e7ef] bg-background/60 p-4">
                        <input
                          type="text"
                          value={billingAddress}
                          onChange={(e) => setBillingAddress(e.target.value)}
                          placeholder="Billing street address"
                          aria-label="Billing street address"
                          className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface px-3.5 text-[13px] text-[#141820] placeholder:text-[#7c8594] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                        />
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            value={billingCity}
                            onChange={(e) => setBillingCity(e.target.value)}
                            placeholder="Billing city"
                            aria-label="Billing city"
                            className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface px-3.5 text-[13px] text-[#141820] placeholder:text-[#7c8594] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                          />
                          <input
                            type="text"
                            value={billingPostal}
                            onChange={(e) => setBillingPostal(e.target.value)}
                            placeholder="Postal code (optional)"
                            aria-label="Billing postal code (optional)"
                            className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface px-3.5 text-[13px] text-[#141820] placeholder:text-[#7c8594] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* 6. Add a delivery note (optional) */}
              <div className="mt-6">
                <button
                  type="button"
                  aria-expanded={isNoteOpen}
                  onClick={() => setIsNoteOpen((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#141820] transition-colors duration-150 hover:text-primary"
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block text-[10px] transition-transform duration-150 ease-[var(--ease-out)] ${
                      isNoteOpen ? "rotate-90" : ""
                    }`}
                  >
                    &#9654;
                  </span>
                  <span>Add a delivery note (optional)</span>
                </button>

                {isNoteOpen && (
                  <textarea
                    rows={3}
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="Gate instructions, preferred delivery window, or gift message..."
                    aria-label="Delivery note"
                    className="mt-2.5 w-full rounded-[3px] border border-[#d6dce6] bg-surface p-3.5 text-[13px] text-[#141820] placeholder:text-[#7c8594] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                )}
              </div>

              {/* 7. Pay now CTA + Dynamic Caption */}
              <div className="mt-6">
                <button
                  type="submit"
                  className={`inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[3px] text-[14.5px] font-semibold text-primary-foreground transition-[transform,background-color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.99] ${
                    isFormComplete
                      ? "bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                      : "bg-primary/55 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/70"
                  }`}
                >
                  Pay now
                </button>

                {!isFormComplete && (
                  <p className="mt-3.5 text-center text-[12px] text-[#6d7685]">
                    Complete your delivery details to continue.
                  </p>
                )}
              </div>
            </div>

            {/* Bottom Compact Checkout Policies */}
            <footer className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#eceff4] pt-4 text-[12px] text-[#5c6574]">
              <Link
                href="#privacy"
                onClick={(e) => e.preventDefault()}
                className="underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Privacy policy
              </Link>
              <Link
                href="#refund"
                onClick={(e) => e.preventDefault()}
                className="underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Refund policy
              </Link>
              <Link
                href="#terms"
                onClick={(e) => e.preventDefault()}
                className="underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Terms of service
              </Link>
              <Link
                href="#contact"
                onClick={(e) => e.preventDefault()}
                className="underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Contact
              </Link>
            </footer>
          </form>
        </div>

        {/* Right Tinted Order Summary Column */}
        <aside
          aria-label="Order summary"
          className="flex justify-center border-t border-[#e5e9f0] bg-background lg:justify-start lg:border-t-0 lg:border-l lg:border-[#e5e9f0]"
        >
          <div className="w-full max-w-[460px] px-6 py-8 sm:px-10 lg:py-10 lg:pr-10 lg:pl-11">
            <div className="lg:sticky lg:top-10">
              {/* Line Item Row */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative shrink-0">
                    <div className="size-16 overflow-hidden rounded-[3px] border border-[#dfe4ed] bg-[#eeeeef]">
                      <Image
                        src="/imgs/products/p-3.jpg"
                        alt="Midnight Woven Batakari"
                        width={140}
                        height={140}
                        sizes="64px"
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                    <span
                      aria-label="Quantity 1"
                      className="absolute -top-2 -right-2 inline-flex size-5 items-center justify-center rounded-[3px] bg-[#666d78] font-mono text-[11px] font-semibold text-white shadow-xs"
                    >
                      1
                    </span>
                  </div>

                  <div className="flex flex-col">
                    <span className="text-[13px] font-medium tracking-[0.01em] text-[#141820] uppercase">
                      MIDNIGHT WOVEN BATAKARI
                    </span>
                    <span className="mt-0.5 text-[12px] text-[#6d7685]">
                      L-Indigo
                    </span>
                  </div>
                </div>

                <span className="shrink-0 font-mono text-[13.5px] font-medium text-[#141820] tabular-nums">
                  £{subtotal.toFixed(2)}
                </span>
              </div>

              {/* Cost Breakdown */}
              <div className="mt-6 flex flex-col gap-2.5 text-[13.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#2b313b]">Subtotal</span>
                  <span className="font-mono font-medium text-[#141820] tabular-nums">
                    £{subtotal.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#2b313b]">Shipping</span>
                  {shippingCost === null ? (
                    <span className="text-[13px] text-[#6d7685]">
                      Calculated at next step
                    </span>
                  ) : (
                    <span className="font-mono font-medium text-[#141820] tabular-nums">
                      {shippingCost === 0
                        ? "Free"
                        : `£${shippingCost.toFixed(2)}`}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#2b313b]">Estimated taxes</span>
                  <span className="font-mono font-medium text-[#141820] tabular-nums">
                    £{taxes.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Total Row */}
              <div className="mt-4 flex items-baseline justify-between pt-2">
                <span className="text-[17px] font-bold text-[#141820]">
                  Total
                </span>

                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[11.5px] font-medium text-[#6d7685] uppercase">
                    GBP
                  </span>
                  <span className="font-mono text-[21px] font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
                    £{total.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Arrival Estimate + Return to Cart */}
              <p className="mt-3 text-[12px] text-[#6d7685]">
                Arrives between 22 Dec 2026 and 27 Dec 2026
              </p>

              <Link
                href="/cart"
                className="mt-3.5 inline-block text-[12.5px] text-[#4a5260] underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Return to cart
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
