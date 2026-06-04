/**
 * Server-side identity helpers.
 *
 * SECURITY: every public query/mutation must derive the acting user from these
 * helpers — NEVER from a client-supplied `userId`/`clerkId` argument. The caller's
 * identity comes from the verified Clerk JWT via `ctx.auth.getUserIdentity()`.
 */
import type { Doc } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';

/**
 * Returns the authenticated user's row, or `null` if the request is
 * unauthenticated or the user has not completed onboarding yet.
 * Use this in queries so the UI can fall back gracefully when signed out.
 */
export async function getCurrentUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<'users'> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;

  return ctx.db
    .query('users')
    .withIndex('by_token', (q) => q.eq('tokenIdentifier', identity.tokenIdentifier))
    .unique();
}

/**
 * Returns the authenticated user's row, or throws if the request is
 * unauthenticated / the user does not exist. Use this in mutations.
 */
export async function requireUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<'users'>> {
  const user = await getCurrentUser(ctx);
  if (!user) throw new Error('Not authenticated');
  return user;
}
