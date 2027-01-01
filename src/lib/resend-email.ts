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
  '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const HEADING_FONT_STACK =
  '"Plus Jakarta Sans", "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const MONO_STACK =
  '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function resolveEmailLogoUrl(): Promise<string> {
  const cfEnv = await getCloudflareEnv();
  const baseUrl =
    cfEnv?.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://dsmocks.com";
  const normalized = baseUrl.replace(/\/+$/, "");
  return `${normalized}/api/media/brand/logo-v2.png`;
}

function renderOtpDigitsGrid(otpCode: string): string {
  const digits = String(otpCode).trim().slice(0, 6).split("");
  const cells = digits
    .map((digit, index) => {
      const spacer =
        index < digits.length - 1
          ? '<td style="width:8px;" aria-hidden="true"></td>'
          : "";
      return `<td align="center" valign="middle" width="46" height="54" style="width:46px;height:54px;background-color:#FFFFFF;border:1.5px solid #D1D5DB;border-radius:10px;text-align:center;vertical-align:middle;"><span style="display:block;font-family:${MONO_STACK};font-size:32px;font-weight:800;color:#111827;line-height:52px;text-align:center;">${escapeHtml(digit)}</span></td>${spacer}`;
    })
    .join("");

  return `<div style="background-color:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:28px 16px;margin:0 0 28px;text-align:center;">
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:separate;">
      <tbody>
        <tr>${cells}</tr>
      </tbody>
    </table>
  </div>`;
}

function wrapEmailLayout(params: {
  logoUrl: string;
  previewText?: string;
  heading: string;
  bodyHtml: string;
}): string {
  const year = new Date().getFullYear();
  const safeLogo = escapeHtml(params.logoUrl);
  const previewBlock = params.previewText
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(params.previewText)}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#FFFFFF;font-family:${FONT_STACK};color:#4B5563;">
  ${previewBlock}
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#FFFFFF;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px;margin:0 auto;padding:48px 24px 64px;text-align:left;">
          <tr>
            <td style="padding-bottom:40px;">
              <img src="${safeLogo}" alt="D smocks" width="150" style="display:block;height:auto;max-width:150px;border:0;outline:none;" />
            </td>
          </tr>
          <tr>
            <td>
              <h1 style="margin:0 0 24px;color:#111827;font-family:${HEADING_FONT_STACK};font-size:24px;font-weight:600;letter-spacing:-0.02em;line-height:1.25;">${params.heading}</h1>
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding-top:32px;">
              <hr style="border:none;border-top:1px solid #E5E7EB;margin:0 0 32px;" />
              <p style="margin:0 0 20px;font-size:13px;line-height:22px;color:#6B7280;">
                Need help? Simply reply to this email to speak with our support team. We&rsquo;re always here for you.
              </p>
              <p style="margin:0;font-size:11px;line-height:18px;color:#A1A1AA;text-transform:uppercase;letter-spacing:0.08em;font-weight:500;">
                &copy; ${year} D smocks<br />Accra, Ghana
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderPrimaryButton(href: string, label: string): string {
  const safeHref = escapeHtml(href);
  return `<p style="margin:28px 0;">
    <a href="${safeHref}" style="display:inline-block;background-color:#111827;color:#FFFFFF;font-size:14px;font-weight:600;padding:12px 24px;border-radius:6px;text-decoration:none;">${escapeHtml(label)}</a>
  </p>`;
}

function formatMoney(amount: number, currency = "GHS"): string {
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
  const logoUrl = `${params.appUrl.replace(/\/+$/, "")}/api/media/brand/logo-v2.png`;
  const safeUrl = escapeHtml(params.verifyUrl);

  const html = wrapEmailLayout({
    logoUrl,
    previewText: "Verify your email address to activate your D smocks account.",
    heading: "Verify your email",
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:26px;color:#4B5563;">Hi ${firstName},</p>
      <p style="margin:0 0 8px;font-size:15px;line-height:26px;color:#4B5563;">
        Please confirm your email address to activate your D smocks account and keep your bag and wishlist synced across devices.
      </p>
      ${renderPrimaryButton(params.verifyUrl, "Verify email address")}
      <p style="margin:0;font-size:13px;line-height:22px;color:#6B7280;">
        If the button doesn&rsquo;t work, copy and paste this link into your browser:<br />
        <a href="${safeUrl}" style="color:#111827;text-decoration:underline;word-break:break-all;">${safeUrl}</a>
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: "Verify your D smocks account",
    html,
    text: `Hi ${params.fullName},\n\nVerify your email address here:\n${params.verifyUrl}`,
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
  const baseUrl = params.appUrl.replace(/\/+$/, "");
  const logoUrl = `${baseUrl}/api/media/brand/logo-v2.png`;
  const shopUrl = `${baseUrl}/shop`;

  const html = wrapEmailLayout({
    logoUrl,
    previewText: "Your D smocks account is ready.",
    heading: "Welcome to D smocks",
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:26px;color:#4B5563;">Hi ${firstName},</p>
      <p style="margin:0 0 8px;font-size:15px;line-height:26px;color:#4B5563;">
        Your email is confirmed and your account is ready. You can now browse our handwoven smocks, track deliveries across Ghana, and save pieces to your wishlist.
      </p>
      ${renderPrimaryButton(shopUrl, "Browse collection")}
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: "Welcome to D smocks",
    html,
    text: `Hi ${params.fullName},\n\nWelcome to D smocks! Your account is ready.\n\nBrowse collection: ${shopUrl}`,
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
  const logoUrl = await resolveEmailLogoUrl();

  const html = wrapEmailLayout({
    logoUrl,
    previewText: `Your D smocks verification code: ${params.otpCode}`,
    heading: "Login verification",
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:26px;color:#4B5563;">Hi ${firstName},</p>
      <p style="margin:0 0 28px;font-size:15px;line-height:26px;color:#4B5563;">
        We detected a login attempt to the D smocks Admin Portal. Enter the 6-digit verification code below to complete your sign-in:
      </p>
      ${renderOtpDigitsGrid(params.otpCode)}
      <p style="margin:0;font-size:15px;line-height:26px;color:#4B5563;">
        This code expires in ${expiresMinutes} minutes. If you did not attempt to log in, please ignore this email or change your password immediately.
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: `${params.otpCode} is your D smocks login code`,
    html,
    text: `Hi ${params.fullName},\n\nYour D smocks admin verification code is: ${params.otpCode}\n\nThis code expires in ${expiresMinutes} minutes.`,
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
  const logoUrl = await resolveEmailLogoUrl();

  const html = wrapEmailLayout({
    logoUrl,
    previewText: `Your D smocks password reset code: ${params.otpCode}`,
    heading: "Reset your password",
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:26px;color:#4B5563;">Hi ${firstName},</p>
      <p style="margin:0 0 28px;font-size:15px;line-height:26px;color:#4B5563;">
        Enter the 6-digit code below to verify your identity and set a new password for your D smocks account:
      </p>
      ${renderOtpDigitsGrid(params.otpCode)}
      <p style="margin:0;font-size:15px;line-height:26px;color:#4B5563;">
        This code expires in ${expiresMinutes} minutes. If you didn&rsquo;t request a password reset, you can safely ignore this email.
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: `${params.otpCode} is your D smocks password reset code`,
    html,
    text: `Hi ${params.fullName},\n\nYour D smocks password reset code is: ${params.otpCode}\n\nThis code expires in ${expiresMinutes} minutes.`,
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
  const logoUrl = await resolveEmailLogoUrl();

  const html = wrapEmailLayout({
    logoUrl,
    previewText: `You've been invited to join D smocks Admin as ${params.role}.`,
    heading: "Team invitation",
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:26px;color:#4B5563;">Hi ${safeInvitee},</p>
      <p style="margin:0 0 8px;font-size:15px;line-height:26px;color:#4B5563;">
        <strong style="color:#111827;">${safeInviter}</strong> invited you to join the D smocks Admin Portal as <strong style="color:#111827;">${safeRole}</strong>.
      </p>
      ${renderPrimaryButton(params.acceptUrl, "Accept invitation")}
      <p style="margin:0;font-size:13px;line-height:22px;color:#6B7280;">
        Or copy and paste this link into your browser:<br />
        <a href="${safeUrl}" style="color:#111827;text-decoration:underline;word-break:break-all;">${safeUrl}</a>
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
  const logoUrl = await resolveEmailLogoUrl();

  const html = wrapEmailLayout({
    logoUrl,
    previewText: `Your D smocks order tracking code: ${params.otpCode}`,
    heading: "Access your orders",
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:26px;color:#4B5563;">Hi there,</p>
      <p style="margin:0 0 28px;font-size:15px;line-height:26px;color:#4B5563;">
        Enter the 6-digit verification code below on the Orders page to view your orders and live delivery status:
      </p>
      ${renderOtpDigitsGrid(params.otpCode)}
      <p style="margin:0;font-size:15px;line-height:26px;color:#4B5563;">
        This code expires in ${expiresMinutes} minutes and can only be used once. If you didn&rsquo;t request this code, you can safely ignore this email.
      </p>
    `,
  });

  return sendResendEmail({
    to: params.to,
    subject: `${params.otpCode} is your D smocks order tracking code`,
    html,
    text: `Your D smocks order tracking verification code is: ${params.otpCode}\n\nThis code expires in ${expiresMinutes} minutes.`,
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
  const safeAddress = escapeHtml(params.deliveryAddress);
  const logoUrl = await resolveEmailLogoUrl();

  const itemRows = params.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #F3F4F6;font-size:14px;color:#111827;">
          ${Number(item.quantity || 1)}&times; ${escapeHtml(item.title)}${item.size ? ` <span style="color:#6B7280;">(${escapeHtml(item.size)})</span>` : ""}
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #F3F4F6;font-size:14px;color:#111827;font-family:${MONO_STACK};white-space:nowrap;">
          ${escapeHtml(formatMoney(item.unitPrice * item.quantity, currency))}
        </td>
      </tr>`,
    )
    .join("");

  const html = wrapEmailLayout({
    logoUrl,
    previewText: `Order ${params.orderNumber} confirmed — thank you for shopping with D smocks.`,
    heading: "Order confirmed",
    bodyHtml: `
      <p style="margin:0 0 20px;font-size:15px;line-height:26px;color:#4B5563;">Hi ${firstName},</p>
      <p style="margin:0 0 8px;font-size:15px;line-height:26px;color:#4B5563;">
        Thank you for your order <strong style="color:#111827;">${safeOrderNum}</strong>. We&rsquo;ve received your payment and are preparing your items for delivery.
      </p>
      ${renderPrimaryButton(params.trackUrl, "Track your order")}
      <div style="background-color:#F9FAFB;border:1px solid #E5E7EB;border-radius:10px;padding:20px;margin:24px 0;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
          <tbody>
            ${itemRows}
            <tr>
              <td style="padding:12px 0 4px;font-size:13px;color:#6B7280;">Subtotal</td>
              <td align="right" style="padding:12px 0 4px;font-size:13px;color:#111827;font-family:${MONO_STACK};">${escapeHtml(formatMoney(params.subtotal, currency))}</td>
            </tr>
            <tr>
              <td style="padding:4px 0;font-size:13px;color:#6B7280;">Delivery</td>
              <td align="right" style="padding:4px 0;font-size:13px;color:#111827;font-family:${MONO_STACK};">${escapeHtml(formatMoney(params.shippingFee, currency))}</td>
            </tr>
            <tr>
              <td style="padding:12px 0 0;border-top:1px solid #E5E7EB;font-size:15px;font-weight:600;color:#111827;">Total paid</td>
              <td align="right" style="padding:12px 0 0;border-top:1px solid #E5E7EB;font-size:15px;font-weight:700;color:#111827;font-family:${MONO_STACK};">${escapeHtml(formatMoney(params.total, currency))}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style="margin:0;font-size:13px;line-height:22px;color:#6B7280;">
        <strong style="color:#111827;">Delivery address:</strong><br />
        ${safeAddress}
      </p>
    `,
  });

  const itemsText = params.items
    .map(
      (i) =>
        `- ${i.quantity}x ${i.title}${i.size ? ` (${i.size})` : ""}: ${formatMoney(i.unitPrice * i.quantity, currency)}`,
    )
    .join("\n");

  return sendResendEmail({
    to: params.to,
    subject: `Order ${params.orderNumber} confirmed — D smocks`,
    html,
    text: `Hi ${params.customerName},\n\nYour order ${params.orderNumber} is confirmed.\n\nItems:\n${itemsText}\n\nTotal paid: ${formatMoney(params.total, currency)}\nDelivery address: ${params.deliveryAddress}\n\nTrack your order: ${params.trackUrl}`,
    label: "order receipt email",
  });
}
