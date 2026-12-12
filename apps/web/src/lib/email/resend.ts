import { Resend } from "resend";
import { escapeHtml } from "@/lib/email/html";

export interface AuthEmailPayload {
  to: string;
  fullName: string;
  actionUrl: string;
}

export interface AuthEmailSender {
  sendVerificationEmail(payload: AuthEmailPayload): Promise<void>;
  sendPasswordResetEmail(payload: AuthEmailPayload): Promise<void>;
}

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY environment variable is not set.");
  }
  return new Resend(apiKey);
}

function getFromAddress(): string {
  return process.env.EMAIL_FROM || "onboarding@resend.dev";
}

export const resendAuthEmailSender: AuthEmailSender = {
  async sendVerificationEmail({ to, fullName, actionUrl }) {
    const resend = getResendClient();
    const safeName = escapeHtml(fullName);
    const safeUrl = escapeHtml(actionUrl);
    const { error } = await resend.emails.send({
      from: getFromAddress(),
      to,
      subject: "Verify your UniDesk account",
      html: `
        <div style="font-family: Inter, Arial, sans-serif; color: #0F1014; line-height: 1.6;">
          <h2>Verify your UniDesk email</h2>
          <p>Hi ${safeName},</p>
          <p>Click the link below to verify your email address and activate your UniDesk account. This link expires in 24 hours.</p>
          <p><a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#B8F01E;color:#0F1014;font-weight:600;text-decoration:none;border-radius:8px;">Verify email</a></p>
          <p>If the button doesn't work, copy and paste this URL into your browser:</p>
          <p>${safeUrl}</p>
        </div>
      `,
    });

    if (error) {
      throw new Error(`Failed to send verification email: ${error.message}`);
    }
  },

  async sendPasswordResetEmail({ to, fullName, actionUrl }) {
    const resend = getResendClient();
    const safeName = escapeHtml(fullName);
    const safeUrl = escapeHtml(actionUrl);
    const { error } = await resend.emails.send({
      from: getFromAddress(),
      to,
      subject: "Reset your UniDesk password",
      html: `
        <div style="font-family: Inter, Arial, sans-serif; color: #0F1014; line-height: 1.6;">
          <h2>Reset your UniDesk password</h2>
          <p>Hi ${safeName},</p>
          <p>We received a request to reset your UniDesk password. This link expires in 1 hour.</p>
          <p><a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#B8F01E;color:#0F1014;font-weight:600;text-decoration:none;border-radius:8px;">Reset password</a></p>
          <p>If you didn't request this, you can safely ignore this email.</p>
          <p>${safeUrl}</p>
        </div>
      `,
    });

    if (error) {
      throw new Error(`Failed to send password reset email: ${error.message}`);
    }
  },
};
