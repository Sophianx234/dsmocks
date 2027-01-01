"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  MdCheck,
  MdHelpOutline,
  MdKeyboardArrowDown,
} from "react-icons/md";
import type { SelectedMapAddress } from "@/components/delivery-map";
import {
  getCartServerSnapshot,
  isItemInCart,
  loadCartItems,
  subscribeCartStore,
} from "@/data/cart-store";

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

interface SavedCheckoutDraft {
  email?: string;
  emailOffers?: boolean;
  country?: string;
  firstName?: string;
  lastName?: string;
  address?: string;
  apartment?: string;
  city?: string;
  regionState?: string;
  postalCode?: string;
  phone?: string;
  saveInfo?: boolean;
  textOffers?: boolean;
  shippingMethod?: "standard" | "express";
  billingMode?: "same" | "different";
  billingAddress?: string;
  billingCity?: string;
  billingPostal?: string;
  deliveryNote?: string;
  lat?: number;
  lng?: number;
}

const CHECKOUT_DRAFT_KEY = "dsmocks_checkout_draft_v1";
const SAVED_CHECKOUT_PROFILE_KEY = "dsmocks_saved_checkout_profile_v1";
let cachedDraftRaw: string | null = null;
let cachedDraftParsed: SavedCheckoutDraft | null = null;

function subscribeCheckoutDraft() {
  return () => {};
}

function getCheckoutDraftServerSnapshot(): SavedCheckoutDraft | null {
  return null;
}

function loadCheckoutDraftSnapshot(): SavedCheckoutDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const sessionRaw = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    const localRaw = window.localStorage.getItem(SAVED_CHECKOUT_PROFILE_KEY);
    const combinedKey = `${sessionRaw ?? ""}::${localRaw ?? ""}`;
    if (combinedKey === cachedDraftRaw) return cachedDraftParsed;
    cachedDraftRaw = combinedKey;

    const sessionParsed = sessionRaw
      ? (JSON.parse(sessionRaw) as SavedCheckoutDraft)
      : null;
    const localParsed = localRaw
      ? (JSON.parse(localRaw) as SavedCheckoutDraft)
      : null;

    if (!sessionParsed && !localParsed) {
      cachedDraftParsed = null;
      return null;
    }

    cachedDraftParsed = {
      ...(localParsed ?? {}),
      ...(sessionParsed ?? {}),
      saveInfo:
        typeof sessionParsed?.saveInfo === "boolean"
          ? sessionParsed.saveInfo
          : Boolean(localParsed),
    };
    return cachedDraftParsed;
  } catch {
    return null;
  }
}

function writeSavedCheckoutProfile(profile: SavedCheckoutDraft | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!profile) {
      window.localStorage.removeItem(SAVED_CHECKOUT_PROFILE_KEY);
      return;
    }
    window.localStorage.setItem(
      SAVED_CHECKOUT_PROFILE_KEY,
      JSON.stringify(profile),
    );
  } catch {
    // Ignore localStorage quota/permission errors
  }
}

export function CheckoutView() {
  const savedDraft = useSyncExternalStore(
    subscribeCheckoutDraft,
    loadCheckoutDraftSnapshot,
    getCheckoutDraftServerSnapshot,
  );

  return (
    <CheckoutViewForm
      key={savedDraft ? "restored-draft" : "fresh-checkout"}
      initialDraft={savedDraft}
    />
  );
}

function CheckoutViewForm({
  initialDraft,
}: {
  initialDraft: SavedCheckoutDraft | null;
}) {
  const cartItems = useSyncExternalStore(
    subscribeCartStore,
    loadCartItems,
    getCartServerSnapshot,
  );
  const checkoutItems = useMemo(() => {
    const activeCartItems = cartItems.filter(isItemInCart);
    const selected = activeCartItems.filter((item) => item.selected);
    if (selected.length > 0) return selected;
    if (activeCartItems.length > 0) return [activeCartItems[0]];
    return [
      {
        id: "fallback-batakari",
        productId: "midnight-woven-batakari",
        tag: "HERITAGE",
        title: "Midnight Woven Batakari",
        image: "/imgs/products/p-3.jpg",
        color: "Indigo" as const,
        size: "L" as const,
        unitPrice: 77.98,
        quantity: 1,
        selected: true,
        saved: false,
      },
    ];
  }, [cartItems]);
  const [email, setEmail] = useState(() => initialDraft?.email ?? "");
  const [emailOffers, setEmailOffers] = useState(
    () => Boolean(initialDraft?.emailOffers),
  );

  const [country, setCountry] = useState(
    () => initialDraft?.country ?? "Ghana",
  );
  const [detectedCountry, setDetectedCountry] = useState<string | null>(null);
  const [detectedRegion, setDetectedRegion] = useState<string | null>(null);
  const [firstName, setFirstName] = useState(
    () => initialDraft?.firstName ?? "",
  );
  const [lastName, setLastName] = useState(() => initialDraft?.lastName ?? "");
  const [address, setAddress] = useState(() => initialDraft?.address ?? "");
  const [apartment, setApartment] = useState(
    () => initialDraft?.apartment ?? "",
  );
  const [city, setCity] = useState(() => initialDraft?.city ?? "");
  const [regionState, setRegionState] = useState(
    () => initialDraft?.regionState ?? "",
  );
  const [postalCode, setPostalCode] = useState(
    () => initialDraft?.postalCode ?? "",
  );
  const [phone, setPhone] = useState(() => initialDraft?.phone ?? "");
  const [authUser, setAuthUser] = useState<{
    id: string;
    fullName: string;
    email: string;
    phone: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            authenticated?: boolean;
            user?: {
              id: string;
              fullName: string;
              email: string;
              phone: string;
            } | null;
          } | null,
        ) => {
          if (cancelled || !payload?.authenticated || !payload.user) return;
          const user = payload.user;
          setAuthUser(user);
          setEmail((prev) => (prev.trim() ? prev : user.email));
          const nameParts = user.fullName.trim().split(/\s+/).filter(Boolean);
          const inferredFirst = nameParts[0] || "";
          const inferredLast = nameParts.slice(1).join(" ");
          if (inferredFirst) {
            setFirstName((prev) => (prev.trim() ? prev : inferredFirst));
          }
          if (inferredLast) {
            setLastName((prev) => (prev.trim() ? prev : inferredLast));
          }
          if (user.phone?.trim()) {
            setPhone((prev) => (prev.trim() ? prev : user.phone.trim()));
          }
        },
      )
      .catch(() => {
        // Ignore network errors silently on checkout
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [saveInfo, setSaveInfo] = useState(() => Boolean(initialDraft?.saveInfo));
  const [textOffers, setTextOffers] = useState(
    () => Boolean(initialDraft?.textOffers),
  );

  const [shippingMethod, setShippingMethod] = useState<"standard" | "express">(
    () => initialDraft?.shippingMethod ?? "standard",
  );
  const [billingMode, setBillingMode] = useState<"same" | "different">(
    () => initialDraft?.billingMode ?? "same",
  );
  const [billingAddress, setBillingAddress] = useState(
    () => initialDraft?.billingAddress ?? "",
  );
  const [billingCity, setBillingCity] = useState(
    () => initialDraft?.billingCity ?? "",
  );
  const [billingPostal, setBillingPostal] = useState(
    () => initialDraft?.billingPostal ?? "",
  );

  const [isNoteOpen, setIsNoteOpen] = useState(() =>
    Boolean(initialDraft?.deliveryNote),
  );
  const [deliveryNote, setDeliveryNote] = useState(
    () => initialDraft?.deliveryNote ?? "",
  );

  const [activeTooltip, setActiveTooltip] = useState<"email" | "phone" | null>(
    null,
  );
  const [showValidationHint, setShowValidationHint] = useState(false);
  const [deliveryCoords, setDeliveryCoords] = useState<{
    lat: number;
    lng: number;
  }>(() => ({
    lat: typeof initialDraft?.lat === "number" ? initialDraft.lat : 5.6037,
    lng: typeof initialDraft?.lng === "number" ? initialDraft.lng : -0.187,
  }));
  const [isRedirectingPaystack, setIsRedirectingPaystack] = useState(false);
  const [paystackError, setPaystackError] = useState<string | null>(null);
  const [deliveryRegions, setDeliveryRegions] = useState<
    Array<{
      id: string;
      region: string;
      fee: number;
      estimatedTime: string;
      active: boolean;
    }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/delivery", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            regions?: Array<{
              id: string;
              region: string;
              fee: number;
              estimatedTime: string;
              active: boolean;
            }>;
          } | null,
        ) => {
          if (!cancelled && Array.isArray(payload?.regions)) {
            setDeliveryRegions(payload.regions.filter((r) => r.active));
          }
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
    phone.trim().length >= 7 &&
    hasAddressForShipping &&
    (billingMode === "same" ||
      (billingAddress.trim().length > 0 && billingCity.trim().length > 0));

  const subtotal = useMemo(
    () =>
      Number(
        checkoutItems
          .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
          .toFixed(2),
      ),
    [checkoutItems],
  );
  const matchedDeliveryRegion = useMemo(() => {
    if (deliveryRegions.length === 0) return null;
    const targetRegion = regionState.trim().toLowerCase();
    const targetCity = city.trim().toLowerCase();
    if (targetRegion) {
      const exact = deliveryRegions.find(
        (r) =>
          targetRegion.includes(r.region.toLowerCase()) ||
          r.region.toLowerCase().includes(targetRegion),
      );
      if (exact) return exact;
    }
    if (targetCity) {
      const byCity = deliveryRegions.find((r) =>
        targetCity.includes(r.region.toLowerCase()),
      );
      if (byCity) return byCity;
    }
    return null;
  }, [deliveryRegions, regionState, city]);

  const shippingCost = useMemo(() => {
    if (!hasAddressForShipping) return null;
    if (matchedDeliveryRegion) return matchedDeliveryRegion.fee;
    return shippingMethod === "express" ? 12.0 : 0.0;
  }, [hasAddressForShipping, matchedDeliveryRegion, shippingMethod]);

  const taxes = 0.0;
  const total = Number((subtotal + (shippingCost ?? 0) + taxes).toFixed(2));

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
      if (
        typeof selection.lat === "number" &&
        typeof selection.lng === "number"
      ) {
        setDeliveryCoords({ lat: selection.lat, lng: selection.lng });
      }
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

  // Keep saved checkout profile synced in localStorage whenever "Save this information for next time" is checked
  useEffect(() => {
    if (!saveInfo) {
      writeSavedCheckoutProfile(null);
      return;
    }
    writeSavedCheckoutProfile({
      email: email.trim(),
      emailOffers,
      country,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      address: address.trim(),
      apartment: apartment.trim(),
      city: city.trim(),
      regionState,
      postalCode: postalCode.trim(),
      phone: phone.trim(),
      saveInfo: true,
      textOffers,
      shippingMethod,
      billingMode,
      billingAddress: billingAddress.trim(),
      billingCity: billingCity.trim(),
      billingPostal: billingPostal.trim(),
      lat: deliveryCoords.lat,
      lng: deliveryCoords.lng,
    });
  }, [
    saveInfo,
    email,
    emailOffers,
    country,
    firstName,
    lastName,
    address,
    apartment,
    city,
    regionState,
    postalCode,
    phone,
    textOffers,
    shippingMethod,
    billingMode,
    billingAddress,
    billingCity,
    billingPostal,
    deliveryCoords.lat,
    deliveryCoords.lng,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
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
    setPaystackError(null);
    setIsRedirectingPaystack(true);

    // Save checkout draft in sessionStorage so returning from Paystack preserves every field
    const draftPayload: SavedCheckoutDraft = {
      email: email.trim(),
      emailOffers,
      country,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      address: address.trim(),
      apartment: apartment.trim(),
      city: city.trim(),
      regionState,
      postalCode: postalCode.trim(),
      phone: phone.trim(),
      saveInfo,
      textOffers,
      shippingMethod,
      billingMode,
      billingAddress: billingAddress.trim(),
      billingCity: billingCity.trim(),
      billingPostal: billingPostal.trim(),
      deliveryNote: deliveryNote.trim(),
      lat: deliveryCoords.lat,
      lng: deliveryCoords.lng,
    };

    try {
      window.sessionStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify(draftPayload),
      );
    } catch {
      // Ignore sessionStorage errors
    }

    if (saveInfo) {
      writeSavedCheckoutProfile({
        ...draftPayload,
        deliveryNote: undefined,
      });
    } else {
      writeSavedCheckoutProfile(null);
    }

    try {
      const response = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          apartment: apartment.trim(),
          city: city.trim(),
          region: regionState,
          country,
          postalCode: postalCode.trim(),
          deliveryLat: deliveryCoords.lat,
          deliveryLng: deliveryCoords.lng,
          deliveryNote: deliveryNote.trim(),
          shippingMethod,
          subtotal,
          shippingFee: shippingCost ?? 0,
          total,
          items: checkoutItems.map((item) => ({
            productId: item.productId,
            title: item.title,
            image: item.image,
            size: item.size,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        authorizationUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.authorizationUrl) {
        setPaystackError(
          payload.error ||
            "Could not open Paystack Payment Screen. Please verify your internet connection and try again.",
        );
        setIsRedirectingPaystack(false);
        return;
      }

      // Redirect directly to Paystack's Hosted Payment Screen
      window.location.assign(payload.authorizationUrl);
    } catch {
      setPaystackError(
        "Unable to reach the Paystack gateway right now. Please try again.",
      );
      setIsRedirectingPaystack(false);
    }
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
              src="/imgs/logo-v2.png"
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
              {paystackError && (
                <div
                  role="alert"
                  className="mb-7 rounded-[4px] border border-[#f8caca] bg-[#fff5f5] p-4 text-[13px] text-[#b91c1c]"
                >
                  <p className="font-semibold">Payment initialization error</p>
                  <p className="mt-1 text-[12.5px]">{paystackError}</p>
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
                  {!authUser && (
                    <Link
                      href="/login?next=/checkout"
                      onClick={() => {
                        try {
                          window.sessionStorage.setItem(
                            CHECKOUT_DRAFT_KEY,
                            JSON.stringify({
                              email,
                              emailOffers,
                              country,
                              firstName,
                              lastName,
                              address,
                              apartment,
                              city,
                              postalCode,
                              phone,
                              saveInfo,
                              textOffers,
                              shippingMethod,
                              deliveryNote,
                              selectedPin,
                            }),
                          );
                        } catch {
                          // Ignore storage errors
                        }
                      }}
                      className="text-[13px] font-medium text-primary underline underline-offset-3 transition-opacity duration-150 hover:opacity-80"
                    >
                      Sign in
                    </Link>
                  )}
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
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="020 000 0000"
                      aria-label="Phone"
                      className={`h-12 w-full rounded-[3px] border bg-surface pr-10 pl-3.5 text-[13.5px] text-[#141820] placeholder:text-[#7c8594] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none ${
                        showValidationHint && phone.trim().length < 7
                          ? "border-[#d9383a]"
                          : "border-[#d6dce6]"
                      }`}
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
                    Enter your address and region to see your delivery fee.
                  </p>
                ) : matchedDeliveryRegion ? (
                  <div className="mt-3 flex items-center justify-between rounded-[4px] border border-primary bg-primary/[0.04] px-4 py-3.5 text-[13px]">
                    <span className="flex items-center gap-3">
                      <span className="size-4 shrink-0 rounded-full border-[5px] border-primary bg-white" />
                      <span>
                        <strong className="font-medium text-[#141820]">
                          {matchedDeliveryRegion.region} Delivery
                        </strong>
                        <span className="block text-[12px] text-[#6d7685]">
                          {matchedDeliveryRegion.estimatedTime}
                        </span>
                      </span>
                    </span>
                    <span className="font-mono text-[12.5px] font-semibold text-[#141820] tabular-nums">
                      {matchedDeliveryRegion.fee === 0
                        ? "Free"
                        : `GHS ${matchedDeliveryRegion.fee.toFixed(2)}`}
                    </span>
                  </div>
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
                  disabled={isRedirectingPaystack}
                  className={`inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-[3px] text-[14.5px] font-semibold text-primary-foreground transition-[transform,background-color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:cursor-wait disabled:opacity-75 ${
                    isFormComplete
                      ? "bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                      : "bg-primary/55 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary/70"
                  }`}
                >
                  {isRedirectingPaystack
                    ? "Redirecting to Paystack..."
                    : "Pay now"}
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
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Privacy policy
              </Link>
              <Link
                href="/refund-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Refund policy
              </Link>
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-3 transition-colors duration-150 hover:text-primary"
              >
                Terms of service
              </Link>
              <Link
                href="/contact"
                target="_blank"
                rel="noopener noreferrer"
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
              {/* Line Item Rows from Active Bag */}
              <div className="flex flex-col gap-4">
                {checkoutItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="relative shrink-0">
                        <div className="size-16 overflow-hidden rounded-[3px] border border-[#dfe4ed] bg-[#eeeeef]">
                          <Image
                            src={item.image}
                            alt={item.title}
                            width={140}
                            height={140}
                            sizes="64px"
                            unoptimized={
                              item.image.startsWith("blob:") ||
                              item.image.startsWith("/api/media/")
                            }
                            className="h-full w-full object-cover object-center"
                          />
                        </div>
                        <span
                          aria-label={`Quantity ${item.quantity}`}
                          className="absolute -top-2 -right-2 inline-flex size-5 items-center justify-center rounded-[3px] bg-[#666d78] font-mono text-[11px] font-semibold text-white shadow-xs"
                        >
                          {item.quantity}
                        </span>
                      </div>

                      <div className="flex flex-col">
                        <span className="line-clamp-1 text-[13px] font-medium tracking-[0.01em] text-[#141820] uppercase">
                          {item.title}
                        </span>
                        <span className="mt-0.5 text-[12px] text-[#6d7685]">
                          {item.size}-{item.color}
                        </span>
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-[13.5px] font-medium text-[#141820] tabular-nums">
                      £{(item.unitPrice * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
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
