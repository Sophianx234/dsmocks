"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { MdErrorOutline, MdRefresh } from "react-icons/md";
import {
  persistVerifiedOrderToClientStores,
  type VerifiedSuccessOrderData,
} from "@/components/payment-success-view";

type VerifyApiPayload = Partial<VerifiedSuccessOrderData> & {
  ok: boolean;
  paid: boolean;
  error?: string;
};

export function CheckoutVerifyView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reference =
    searchParams.get("reference")?.trim() ||
    searchParams.get("trxref")?.trim() ||
    "";

  const [verifyState, setVerifyState] = useState<{
    loading: boolean;
    failedMessage: string | null;
  }>({
    loading: Boolean(reference),
    failedMessage: null,
  });

  useEffect(() => {
    if (!reference) return;

    let cancelled = false;
    void fetch(
      `/api/paystack/verify?reference=${encodeURIComponent(reference)}`,
      { cache: "no-store" },
    )
      .then((res) => res.json())
      .then((data: VerifyApiPayload) => {
        if (cancelled) return;

        if (data.ok && data.paid && data.orderNumber) {
          const verifiedOrder: VerifiedSuccessOrderData = {
            ok: true,
            paid: true,
            status: data.status || "success",
            gatewayResponse: data.gatewayResponse || "Approved",
            reference: data.reference || reference,
            paymentId: data.paymentId,
            orderId: data.orderId || `ord-${reference}`,
            orderNumber: data.orderNumber,
            amountMajor: Number(data.amountMajor ?? data.total ?? 0),
            currency: data.currency || "GHS",
            channel: data.channel || "card",
            paymentMethodLabel:
              data.paymentMethodLabel || "Paystack •• 4821",
            paidAt: data.paidAt || new Date().toISOString(),
            persistedToD1: data.persistedToD1,
            customer: data.customer || {
              name: "D smocks Shopper",
              email: "",
              phone: "",
            },
            deliveryPin: data.deliveryPin || {
              address: "Cantonments",
              city: "Accra",
              region: "Greater Accra",
              country: "Ghana",
              postalCode: "",
              lat: 5.6037,
              lng: -0.187,
              landmarkNote: "",
            },
            items: data.items || [],
            subtotal: Number(data.subtotal ?? data.total ?? 0),
            shippingFee: Number(data.shippingFee ?? 0),
            total: Number(data.total ?? data.amountMajor ?? 0),
          };

          // Sync cart + admin order store, then navigate directly to the dedicated Payment Successful page
          persistVerifiedOrderToClientStores(verifiedOrder);
          router.replace(
            `/checkout/success?reference=${encodeURIComponent(verifiedOrder.reference)}&order=${encodeURIComponent(verifiedOrder.orderNumber)}`,
          );
          return;
        }

        setVerifyState({
          loading: false,
          failedMessage:
            data.gatewayResponse ||
            data.error ||
            "Your transaction was cancelled or declined on the Paystack screen. Your checkout details are still saved.",
        });
      })
      .catch(() => {
        if (cancelled) return;
        setVerifyState({
          loading: false,
          failedMessage:
            "Network error while confirming transaction status with Paystack.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [reference, router]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Minimalist Top Header */}
      <header className="w-full border-b border-[#e5e9f0] bg-surface">
        <div className="mx-auto flex h-[74px] w-full max-w-[960px] items-center justify-between px-6 sm:px-10">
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
            href="/shop"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Return to Shop
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[600px] flex-1 flex-col justify-center px-6 py-12 sm:px-10">
        {!reference ? (
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-7 text-center sm:p-9">
            <MdErrorOutline className="mx-auto size-11 text-[#d9483b]" />
            <h1 className="mt-3 font-serif text-2xl text-[#141820] sm:text-3xl">
              Missing Payment Reference
            </h1>
            <p className="mt-2 text-[13.5px] text-[#5c6574]">
              No Paystack transaction reference was found in this URL.
            </p>
            <Link
              href="/checkout"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-[3px] bg-primary px-6 text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
            >
              Return to Checkout
            </Link>
          </div>
        ) : verifyState.loading ? (
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-8 text-center sm:p-10">
            <MdRefresh className="mx-auto size-9 animate-spin text-primary" />
            <h1 className="mt-4 font-serif text-2xl text-[#141820] sm:text-3xl">
              Confirming Paystack Payment...
            </h1>
            <p className="mt-2 font-mono text-[12px] text-[#6d7685]">
              Reference: {reference}
            </p>
          </div>
        ) : (
          <div className="rounded-[4px] border border-[#f8caca] bg-surface p-7 text-center sm:p-9">
            <MdErrorOutline className="mx-auto size-11 text-[#c83232]" />
            <h1 className="mt-3 font-serif text-2xl text-[#141820] sm:text-3xl">
              Payment Was Not Completed
            </h1>
            <p className="mt-2 text-[13.5px] text-[#5c6574]">
              {verifyState.failedMessage}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/checkout"
                className="inline-flex h-11 items-center justify-center rounded-[3px] bg-primary px-6 text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
              >
                Try Payment Again
              </Link>
              <Link
                href="/cart"
                className="inline-flex h-11 items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface px-5 text-[13px] font-semibold text-[#2b313b] hover:border-primary hover:text-primary"
              >
                Return to Cart
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
