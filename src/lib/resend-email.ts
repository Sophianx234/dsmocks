import { Resend } from "resend";
import { getCloudflareEnv } from "@/db";
import { AdminOtpEmailTemplate } from "@/emails/admin-otp-email";
import { GuestOrderOtpEmailTemplate } from "@/emails/guest-order-otp-email";
import {
  OrderReceiptEmailTemplate,
  type ReceiptLineItem,
} from "@/emails/order-receipt-email";
import { PasswordResetOtpEmailTemplate } from "@/emails/password-reset-otp-email";
import { TeamInviteEmailTemplate } from "@/emails/team-invite-email";
import { VerifyEmailTemplate } from "@/emails/verify-email";
import { WelcomeEmailTemplate } from "@/emails/welcome-email";

export interface EmailSendResult {
  sent: boolean;
  id?: string;
  error?: string;
}

const DEFAULT_FROM_ADDRESS = "D smocks <onboarding@resend.dev>";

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

export async function sendVerificationEmail(params: {
  to: string;
  fullName: string;
  verifyUrl: string;
  appUrl: string;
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
      subject: "Verify your D smocks account",
      react: VerifyEmailTemplate({
        fullName: params.fullName,
        verifyUrl: params.verifyUrl,
        appUrl: params.appUrl,
      }),
    });

    if (error) {
      return {
        sent: false,
        error: error.message || "Resend rejected the verification email.",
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
          : "Unexpected error sending verification email.",
    };
  }
}

export async function sendWelcomeEmail(params: {
  to: string;
  fullName: string;
  appUrl: string;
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
      subject: "Welcome to D smocks",
      react: WelcomeEmailTemplate({
        fullName: params.fullName,
        appUrl: params.appUrl,
      }),
    });

    if (error) {
      return {
        sent: false,
        error: error.message || "Resend rejected the welcome email.",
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
          : "Unexpected error sending welcome email.",
    };
  }
}

export async function sendAdminOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  expiresMinutes?: number;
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
      subject: `${params.otpCode} is your D smocks admin sign-in code`,
      react: AdminOtpEmailTemplate({
        fullName: params.fullName,
        otpCode: params.otpCode,
        expiresMinutes: params.expiresMinutes ?? 10,
      }),
    });

    if (error) {
      return {
        sent: false,
        error: error.message || "Resend rejected the admin OTP email.",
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
          : "Unexpected error sending admin OTP email.",
    };
  }
}

export async function sendPasswordResetOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  expiresMinutes?: number;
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
      subject: `${params.otpCode} is your D smocks password reset code`,
      react: PasswordResetOtpEmailTemplate({
        fullName: params.fullName,
        otpCode: params.otpCode,
        expiresMinutes: params.expiresMinutes ?? 15,
      }),
    });

    if (error) {
      return {
        sent: false,
        error: error.message || "Resend rejected the password reset OTP email.",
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
          : "Unexpected error sending password reset OTP email.",
    };
  }
}

export async function sendTeamInviteEmail(params: {
  to: string;
  inviteeName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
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
      subject: `Invitation to join D smocks Admin (${params.role})`,
      react: TeamInviteEmailTemplate({
        inviteeName: params.inviteeName,
        inviterName: params.inviterName,
        role: params.role,
        acceptUrl: params.acceptUrl,
      }),
    });

    if (error) {
      return {
        sent: false,
        error: error.message || "Resend rejected the team invitation email.",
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
          : "Unexpected error sending team invitation email.",
    };
  }
}

export async function sendGuestOrderOtpEmail(params: {
  to: string;
  otpCode: string;
  expiresMinutes?: number;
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
      subject: `${params.otpCode} is your D smocks order tracking code`,
      react: GuestOrderOtpEmailTemplate({
        otpCode: params.otpCode,
        expiresMinutes: params.expiresMinutes ?? 10,
      }),
    });

    if (error) {
      return {
        sent: false,
        error: error.message || "Resend rejected the order tracking OTP email.",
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
          : "Unexpected error sending order tracking OTP email.",
    };
  }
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
      subject: `Order ${params.orderNumber} confirmed — D smocks`,
      react: OrderReceiptEmailTemplate({
        customerName: params.customerName,
        orderNumber: params.orderNumber,
        currency: params.currency,
        subtotal: params.subtotal,
        shippingFee: params.shippingFee,
        total: params.total,
        deliveryAddress: params.deliveryAddress,
        items: params.items,
        trackUrl: params.trackUrl,
      }),
    });

    if (error) {
      return {
        sent: false,
        error: error.message || "Resend rejected the order receipt email.",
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
          : "Unexpected error sending order receipt email.",
    };
  }
}
