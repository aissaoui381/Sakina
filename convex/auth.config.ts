/**
 * Convex ↔ Clerk authentication config.
 *
 * Convex validates incoming Clerk JWTs against this provider. Without this file,
 * `ctx.auth.getUserIdentity()` always returns null.
 *
 * SETUP (one-time, in the Convex dashboard → Settings → Environment Variables):
 *   CLERK_JWT_ISSUER_DOMAIN = https://<your-subdomain>.clerk.accounts.dev
 *   (for this project's dev key that is: https://splendid-cheetah-98.clerk.accounts.dev)
 *
 * Also create a JWT template named "convex" in the Clerk dashboard
 * (Clerk → JWT Templates → New → Convex). The `applicationID` below must
 * match that template name.
 */
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN,
      applicationID: 'convex',
    },
  ],
};
