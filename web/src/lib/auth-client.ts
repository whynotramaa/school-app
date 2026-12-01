import { createAuthClient } from "better-auth/react";
import { emailOTPClient, organizationClient } from "better-auth/client/plugins";
import { ac, roles } from "@campus/core/roles";

export const authClient = createAuthClient({
  plugins: [emailOTPClient(), organizationClient({ ac, roles })],
});
