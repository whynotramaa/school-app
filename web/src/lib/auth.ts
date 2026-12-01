import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { expo } from "@better-auth/expo";
import { emailOTP, organization } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { ac, roles } from "@campus/core/roles";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/email";

const appUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const auth = betterAuth({
  trustedOrigins: ["campus://", ...(process.env.NODE_ENV === "production" ? [] : ["exp://"])],
  database: drizzleAdapter(db, { provider: "pg", schema, usePlural: false }),
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24, cookieCache: { enabled: true, maxAge: 300 } },
  rateLimit: { enabled: true, storage: "database", window: 60, max: 60 },
  socialProviders: process.env.GOOGLE_CLIENT_ID
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET! } }
    : {},
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 300,
      rateLimit: { window: 60, max: 5 },
      allowedAttempts: 5,
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp }) {
        await sendEmail({
          to: email,
          subject: `${otp} is your Campus sign-in code`,
          html: emailLayout(
            "Your sign-in code",
            `<p>Enter this code to sign in. It works for 5 minutes.</p><p style="font:700 32px/40px system-ui;letter-spacing:8px;color:#131316">${otp}</p><p>If you didn't ask for it, you can ignore this email.</p>`,
          ),
        });
      },
    }),
    organization({
      ac,
      roles,
      creatorRole: "owner",
      invitationExpiresIn: 60 * 60 * 24 * 7,
      async sendInvitationEmail({ email, organization: school, inviter, role, id }) {
        await sendEmail({
          to: email,
          subject: `Join ${school.name} on Campus`,
          html: emailLayout(
            `You're invited to ${school.name}`,
            `<p>${escapeHtml(inviter.user.name || inviter.user.email)} added you as ${escapeHtml(role)}. Accept to get started.</p>`,
            { label: "Accept invitation", href: `${appUrl}/invite/${id}` },
          ),
        });
      },
    }),
    expo(),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
