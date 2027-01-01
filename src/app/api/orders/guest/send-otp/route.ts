import { NextResponse } from "next/server";
import { createGuestOrderOtp } from "@/lib/guest-order-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendGuestOrderOtpEmail } from "@/lib/resend-email";
import { listPlacedOrdersFromServer } from "@/lib/server-order-ledger";

export async function POST(request: Request) {
  const limited = checkRateLimit(request, {
    key: "orders:guest-send-otp",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  let body: { email?: string } = {};
  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const email = body.email?.trim().toLowerCase() || "";
  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const { orders } = await listPlacedOrdersFromServer();
  const hasOrders = orders.some(
    (order) =>
      order.customerEmail.trim().toLowerCase() === email &&
      order.paymentStatus === "Paid",
  );

  // Avoid leaking whether an email has orders; still respond cleanly if none exist
  if (!hasOrders) {
    return NextResponse.json({
      ok: true,
      emailSent: false,
      message:
        "If there are paid orders for this email, a 6-digit verification code has been sent.",
    });
  }

  const otpCode = await createGuestOrderOtp(email);
  const emailResult = await sendGuestOrderOtpEmail({
    to: email,
    otpCode,
    expiresMinutes: 10,
  });

  if (!emailResult.sent) {
    return NextResponse.json(
      {
        ok: false,
        error:
          emailResult.error ||
          "Could not send verification code right now. Please try again.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    emailSent: true,
    message:
      "We sent a 6-digit verification code to your email. Enter it below to view your orders.",
  });
}
