import { Resend } from "resend";
import { getCloudflareEnv } from "@/db";

export interface EmailSendResult {
  sent: boolean;
  id?: string;
  error?: string;
}

export interface ReceiptLineItem {
  title: string;
  size?: string;
  quantity: number;
  unitPrice: number;
}

const DEFAULT_FROM_ADDRESS = "D smocks <onboarding@resend.dev>";
const FONT_STACK =
  "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MONO_STACK = "'IBM Plex Mono', 'Courier New', monospace";

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapEmailLayout(params: {
  tag: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  footerText?: string;
}): string {
  const footer =
    params.footerText || "D smocks Heritage Atelier &middot; Accra, Ghana";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
</head>
<body style="margin:0;padding:32px 16px;background-color:#f4f6f9;font-family:${FONT_STACK};">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;margin:0 auto;">
    <tr>
      <td style="text-align:center;padding-bottom:20px;">
        <p style="margin:0;color:#141820;font-size:24px;font-weight:700;letter-spacing:-0.03em;line-height:1.1;">D smocks</p>
        <p style="margin:6px 0 0;color:#6d7685;font-family:${MONO_STACK};font-size:10px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;">${escapeHtml(params.tag)}</p>
      </td>
    </tr>
    <tr>
      <td style="background-color:#ffffff;border:1px solid #e5e9f0;border-radius:4px;padding:36px 32px;">
        <p style="margin:0 0 10px;color:#0656BE;font-family:${MONO_STACK};font-size:11px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;">${escapeHtml(params.eyebrow)}</p>
        <h1 style="margin:0 0 14px;color:#141820;font-size:24px;font-weight:600;letter-spacing:-0.025em;line-height:1.2;">${params.heading}</h1>
        ${params.bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="text-align:center;padding-top:20px;">
        <p style="margin:0;color:#7c8594;font-size:11.5px;line-height:1.5;">${footer}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function formatGhs(amount: number, currency = "GHS"): string {
  const prefix = currency === "GHS" ? "GH₵" : `${currency} `;
  return `${prefix}${Number(amount || 0).toFixed(2)}`;
}

async function resolveResendConfig(): Promise<{
  apiKey: string | null;
  fromAddress: string;
}> {
  const cfEnv = await getCloudflareEnv();
  const apiKey =
    cfEnv?.RESEND_API_KEY?.trim() || process.env.RESEND_API_KEY?.trim() || null;
  const fromAddress =
    cfEnv?.RESEND_FROM_EMAIL?.trim() ||
    process.env.RESEND_FROM_EMAIL?.trim() ||
    DEFAULT_FROM_ADDRESS;

  return { apiKey, fromAddress };
}

export async function resolveAuthAppUrl(request: Request): Promise<string> {
  const reqUrl = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";

  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, "");
  }

  if (
    reqUrl.hostname !== "localhost" &&
    reqUrl.hostname !== "127.0.0.1"
  ) {
    return reqUrl.origin.replace(/\/+$/, "");
  }

  const cfEnv = await getCloudflareEnv();
  const configured =
    cfEnv?.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  return reqUrl.origin.replace(/\/+$/, "");
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  label: string;
}): Promise<EmailSendResult> {
  const { apiKey, fromAddress } = await resolveResendConfig();
  if (!apiKey) {
    return {
      sent: false,
      error: "RESEND_API_KEY is not configured.",
    };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    if (error) {
      return {
        sent: false,
        error: error.message || `Resend rejected the ${params.label}.`,
      };
    }

    return {
      sent: true,
      id: data?.id,
    };
  } catch (err) {
    return {
      sent: false,
      error:
        err instanceof Error
          ? err.message
          : `Unexpected error sending ${params.label}.`,
    };
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  fullName: string;
  verifyUrl: string;
  appUrl: string;
}): Promise<EmailSendResult> {
  const firstName = escapeHtml(
    params.fullName.trim().split(/\s+/)[0] || "there",
  );
  const safeUrl = escapeHtml(params.verifyUrl);
  const html = wrapEmailLayout({
    tag: "ACCOUNT VERIFICATION",
    eyebrow: "VERIFY EMAIL",
    heading: `Welcome to D smocks, ${firstName}.`,
    bodyHtml: `
      <p style="margin:0 0 22px;color:#4a5260;font-size:14px;line-height:1.65;">
        Please confirm your email address to activate your D smocks account and keep your shopping bag and wishlist synced across devices.
      </p>
      <p style="margin:0 0 24px;text-align:center;">
        <a href="${safeUrl}" style="display:inline-block;background-color:#0656BE;color:#ffffff;font-size:13.5px;font-weight:600;padding:12px 28px;border-radius:3px;text-decoration:none;">Verify Email Address</a>
      </p>
      <hr style="border:none;border-top:1px solid #eceff4;margin:22px 0 18px;" />
      <p style="margin:0;color:#7c8594;font-size:12px;line-height:1.55;">
        Or copy and paste this link into your browser:<br />
        <a href="${safeUrl}" style="color:#0656BE;word-break:break-all;">${safeUrl}</a>
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: "Verify your D smocks account",
    html,
    text: `Welcome to D smocks, ${params.fullName}.\n\nVerify your email address here:\n${params.verifyUrl}`,
    label: "verification email",
  });
}

export async function sendWelcomeEmail(params: {
  to: string;
  fullName: string;
  appUrl: string;
}): Promise<EmailSendResult> {
  const firstName = escapeHtml(
    params.fullName.trim().split(/\s+/)[0] || "there",
  );
  const shopUrl = escapeHtml(`${params.appUrl.replace(/\/+$/, "")}/shop`);
  const html = wrapEmailLayout({
    tag: "WELCOME",
    eyebrow: "ACCOUNT CONFIRMED",
    heading: `You're all set, ${firstName}.`,
    bodyHtml: `
      <p style="margin:0 0 22px;color:#4a5260;font-size:14px;line-height:1.65;">
        Your email is verified and your D smocks account is ready. Explore our handwoven Ghanaian smocks, dresses, bags, and kufi caps.
      </p>
      <p style="margin:0 0 10px;text-align:center;">
        <a href="${shopUrl}" style="display:inline-block;background-color:#0656BE;color:#ffffff;font-size:13.5px;font-weight:600;padding:12px 28px;border-radius:3px;text-decoration:none;">Explore the Collection</a>
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: "Welcome to D smocks",
    html,
    text: `Welcome to D smocks, ${params.fullName}! Your account is verified.\n\nShop now: ${params.appUrl}/shop`,
    label: "welcome email",
  });
}

export async function sendAdminOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  expiresMinutes?: number;
}): Promise<EmailSendResult> {
  const firstName = escapeHtml(
    params.fullName.trim().split(/\s+/)[0] || "Admin",
  );
  const expiresMinutes = params.expiresMinutes ?? 10;
  const formattedOtp = `${params.otpCode.slice(0, 3)} ${params.otpCode.slice(3, 6)}`;
  const html = wrapEmailLayout({
    tag: "ADMIN SECURITY · 2FA",
    eyebrow: "TWO-FACTOR VERIFICATION",
    heading: `Verify your admin sign-in, ${firstName}.`,
    bodyHtml: `
      <p style="margin:0 0 24px;color:#4a5260;font-size:14px;line-height:1.65;">
        A sign-in attempt was just made to your D smocks Admin Portal account. Enter the 6-digit one-time verification code below to complete your login.
      </p>
      <div style="background-color:#f4f7fc;border:1px solid #d5e2f5;border-radius:4px;margin:0 0 22px;padding:20px 16px;text-align:center;">
        <p style="margin:0 0 8px;color:#0656BE;font-family:${MONO_STACK};font-size:10px;font-weight:600;letter-spacing:0.12em;">ONE-TIME VERIFICATION CODE</p>
        <p style="margin:0;color:#141820;font-family:${MONO_STACK};font-size:34px;font-weight:700;letter-spacing:0.18em;line-height:1.1;">${escapeHtml(formattedOtp)}</p>
      </div>
      <p style="margin:0;color:#4a5260;font-size:13px;line-height:1.55;">
        This code expires in <strong>${expiresMinutes} minutes</strong> and can only be used once. Do not share this code with anyone.
      </p>
      <hr style="border:none;border-top:1px solid #eceff4;margin:24px 0 18px;" />
      <p style="margin:0;color:#7c8594;font-size:12px;line-height:1.55;">
        If you did not attempt to sign in to the D smocks Admin Portal, please change your password immediately to keep your store secure.
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: `${params.otpCode} is your D smocks admin sign-in code`,
    html,
    text: `Your D smocks admin sign-in verification code is ${params.otpCode}. It expires in ${expiresMinutes} minutes.`,
    label: "admin OTP email",
  });
}

export async function sendPasswordResetOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  expiresMinutes?: number;
}): Promise<EmailSendResult> {
  const firstName = escapeHtml(
    params.fullName.trim().split(/\s+/)[0] || "there",
  );
  const expiresMinutes = params.expiresMinutes ?? 15;
  const formattedOtp = `${params.otpCode.slice(0, 3)} ${params.otpCode.slice(3, 6)}`;
  const html = wrapEmailLayout({
    tag: "PASSWORD RESET",
    eyebrow: "ONE-TIME RESET CODE",
    heading: `Reset your password, ${firstName}.`,
    bodyHtml: `
      <p style="margin:0 0 24px;color:#4a5260;font-size:14px;line-height:1.65;">
        Enter the 6-digit code below to verify your identity and set a new password for your D smocks account.
      </p>
      <div style="background-color:#f4f7fc;border:1px solid #d5e2f5;border-radius:4px;margin:0 0 22px;padding:20px 16px;text-align:center;">
        <p style="margin:0 0 8px;color:#0656BE;font-family:${MONO_STACK};font-size:10px;font-weight:600;letter-spacing:0.12em;">RESET VERIFICATION CODE</p>
        <p style="margin:0;color:#141820;font-family:${MONO_STACK};font-size:34px;font-weight:700;letter-spacing:0.18em;line-height:1.1;">${escapeHtml(formattedOtp)}</p>
      </div>
      <p style="margin:0;color:#4a5260;font-size:13px;line-height:1.55;">
        This code expires in <strong>${expiresMinutes} minutes</strong> and can only be used once.
      </p>
      <hr style="border:none;border-top:1px solid #eceff4;margin:24px 0 18px;" />
      <p style="margin:0;color:#7c8594;font-size:12px;line-height:1.55;">
        If you didn't request a password reset, you can safely ignore this email.
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: `${params.otpCode} is your D smocks password reset code`,
    html,
    text: `Your D smocks password reset code is ${params.otpCode}. It expires in ${expiresMinutes} minutes.`,
    label: "password reset OTP email",
  });
}

export async function sendTeamInviteEmail(params: {
  to: string;
  inviteeName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
}): Promise<EmailSendResult> {
  const safeInvitee = escapeHtml(params.inviteeName || "there");
  const safeInviter = escapeHtml(params.inviterName || "Admin");
  const safeRole = escapeHtml(params.role);
  const safeUrl = escapeHtml(params.acceptUrl);

  const html = wrapEmailLayout({
    tag: "TEAM INVITATION",
    eyebrow: "ADMIN PORTAL ACCESS",
    heading: `You're invited to D smocks, ${safeInvitee}.`,
    bodyHtml: `
      <p style="margin:0 0 22px;color:#4a5260;font-size:14px;line-height:1.65;">
        <strong>${safeInviter}</strong> invited you to join the D smocks Admin Portal with the role of <strong>${safeRole}</strong>.
      </p>
      <p style="margin:0 0 24px;text-align:center;">
        <a href="${safeUrl}" style="display:inline-block;background-color:#0656BE;color:#ffffff;font-size:13.5px;font-weight:600;padding:12px 28px;border-radius:3px;text-decoration:none;">Accept Invitation</a>
      </p>
      <hr style="border:none;border-top:1px solid #eceff4;margin:22px 0 18px;" />
      <p style="margin:0;color:#7c8594;font-size:12px;line-height:1.55;">
        Or copy and paste this link into your browser:<br />
        <a href="${safeUrl}" style="color:#0656BE;word-break:break-all;">${safeUrl}</a>
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: `Invitation to join D smocks Admin (${params.role})`,
    html,
    text: `${params.inviterName} invited you to join D smocks Admin as ${params.role}.\n\nAccept here: ${params.acceptUrl}`,
    label: "team invitation email",
  });
}

export async function sendGuestOrderOtpEmail(params: {
  to: string;
  otpCode: string;
  expiresMinutes?: number;
}): Promise<EmailSendResult> {
  const expiresMinutes = params.expiresMinutes ?? 10;
  const formattedOtp = `${params.otpCode.slice(0, 3)} ${params.otpCode.slice(3, 6)}`;
  const html = wrapEmailLayout({
    tag: "ORDER TRACKING",
    eyebrow: "ONE-TIME VERIFICATION",
    heading: "Access your orders",
    bodyHtml: `
      <p style="margin:0 0 24px;color:#4a5260;font-size:14px;line-height:1.65;">
        Enter the 6-digit code below on the Orders page to view your orders and live delivery status&mdash;no order number or password required.
      </p>
      <div style="background-color:#f4f7fc;border:1px solid #d5e2f5;border-radius:4px;margin:0 0 22px;padding:20px 16px;text-align:center;">
        <p style="margin:0 0 8px;color:#0656BE;font-family:${MONO_STACK};font-size:10px;font-weight:600;letter-spacing:0.12em;">VERIFICATION CODE</p>
        <p style="margin:0;color:#141820;font-family:${MONO_STACK};font-size:34px;font-weight:700;letter-spacing:0.18em;line-height:1.1;">${escapeHtml(formattedOtp)}</p>
      </div>
      <p style="margin:0;color:#4a5260;font-size:13px;line-height:1.55;">
        This code expires in <strong>${expiresMinutes} minutes</strong> and can only be used once.
      </p>
      <hr style="border:none;border-top:1px solid #eceff4;margin:24px 0 18px;" />
      <p style="margin:0;color:#7c8594;font-size:12px;line-height:1.55;">
        If you did not request to view orders for this email address, you can safely ignore this message.
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: `${params.otpCode} is your D smocks order tracking code`,
    html,
    text: `Your D smocks order tracking verification code is ${params.otpCode}. It expires in ${expiresMinutes} minutes.`,
    label: "order tracking OTP email",
  });
}

export async function sendOrderReceiptEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  currency?: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  deliveryAddress: string;
  items: ReceiptLineItem[];
  trackUrl: string;
}): Promise<EmailSendResult> {
  const firstName = escapeHtml(
    params.customerName.trim().split(/\s+/)[0] || "there",
  );
  const currency = params.currency || "GHS";
  const safeOrderNum = escapeHtml(params.orderNumber);
  const safeTrackUrl = escapeHtml(params.trackUrl);
  const safeAddress = escapeHtml(params.deliveryAddress);

  const itemsHtml = params.items
    .map(
      (item) => `
      <div style="margin-bottom:8px;">
        <p style="margin:0;color:#141820;font-size:13.5px;font-weight:500;">
          ${Number(item.quantity || 1)}&times; ${escapeHtml(item.title)}${item.size ? ` (${escapeHtml(item.size)})` : ""}
        </p>
        <p style="margin:2px 0 0;color:#4a5260;font-family:${MONO_STACK};font-size:12.5px;">
          ${escapeHtml(formatGhs(item.unitPrice * item.quantity, currency))}
        </p>
      </div>`,
    )
    .join("");

  const html = wrapEmailLayout({
    tag: "ORDER CONFIRMATION",
    eyebrow: "PAYMENT RECEIVED",
    heading: `Thank you, ${firstName}.`,
    bodyHtml: `
      <p style="margin:0 0 22px;color:#4a5260;font-size:14px;line-height:1.65;">
        Your order <strong>${safeOrderNum}</strong> has been confirmed and is now being prepared for dispatch. You can track its live status anytime using the button below&mdash;no password needed.
      </p>
      <p style="margin:0 0 8px;text-align:center;">
        <a href="${safeTrackUrl}" style="display:inline-block;background-color:#0656BE;color:#ffffff;font-size:13.5px;font-weight:600;padding:12px 28px;border-radius:3px;text-decoration:none;">Track Your Order</a>
      </p>
      <hr style="border:none;border-top:1px solid #eceff4;margin:22px 0;" />
      <p style="margin:0 0 10px;color:#6d7685;font-family:${MONO_STACK};font-size:10.5px;font-weight:600;letter-spacing:0.1em;">ITEMS ORDERED</p>
      ${itemsHtml}
      <hr style="border:none;border-top:1px solid #eceff4;margin:22px 0;" />
      <p style="margin:0;color:#6d7685;font-size:13px;">Subtotal: <strong style="color:#141820;font-family:${MONO_STACK};">${escapeHtml(formatGhs(params.subtotal, currency))}</strong></p>
      <p style="margin:6px 0 0;color:#6d7685;font-size:13px;">Delivery: <strong style="color:#141820;font-family:${MONO_STACK};">${escapeHtml(formatGhs(params.shippingFee, currency))}</strong></p>
      <p style="margin:10px 0 0;color:#141820;font-size:14px;font-weight:700;">Total Paid: <span style="color:#0656BE;font-family:${MONO_STACK};font-size:16px;">${escapeHtml(formatGhs(params.total, currency))}</span></p>
      <hr style="border:none;border-top:1px solid #eceff4;margin:22px 0;" />
      <p style="margin:0 0 6px;color:#6d7685;font-family:${MONO_STACK};font-size:10.5px;font-weight:600;letter-spacing:0.1em;">DELIVERY ADDRESS</p>
      <p style="margin:0;color:#4a5260;font-size:13px;line-height:1.55;">${safeAddress}</p>
    `,
  });

  const itemsText = params.items
    .map(
      (i) =>
        `- ${i.quantity}x ${i.title}${i.size ? ` (${i.size})` : ""}: ${formatGhs(i.unitPrice * i.quantity, currency)}`,
    )
    .join("\n");

  return sendResendEmail({
    to: params.to,
    subject: `Order ${params.orderNumber} confirmed — D smocks`,
    html,
    text: `Thank you, ${params.customerName}!\n\nYour order ${params.orderNumber} is confirmed.\n\nItems:\n${itemsText}\n\nTotal Paid: ${formatGhs(params.total, currency)}\nDelivery: ${params.deliveryAddress}\n\nTrack your order: ${params.trackUrl}`,
    label: "order receipt email",
  });
}
