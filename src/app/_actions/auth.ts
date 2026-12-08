"use server";

import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "../../server/db";
import { userRoleAssignment, role } from "../../server/db/schema";
import { getSession } from "../../server/better-auth/server";

const getRolePathForUser = cache(async (userId: string): Promise<string | null> => {
  // Fetch the user's mapped roles from the DB (memoized per-request via React.cache)
  const roles = await db
    .select({ type: role.type })
    .from(userRoleAssignment)
    .innerJoin(role, eq(userRoleAssignment.roleId, role.id))
    .where(eq(userRoleAssignment.userId, userId));

  const roleTypes = roles.map((r) => r.type);

  if (
    roleTypes.includes("admin") ||
    roleTypes.includes("district_manager") ||
    roleTypes.includes("auditor")
  ) {
    return "/dashboard";
  }

  if (
    roleTypes.includes("farm_owner") ||
    roleTypes.includes("farmer")
  ) {
    return "/farm/dashboard";
  }

  return null;
});

/**
 * Determine the post-login redirect path for the current authenticated user based on their assigned roles.
 *
 * Checks the active session and maps the user's role types to a portal route:
 * - `"admin"`, `"district_manager"`, `"auditor"` → `/dashboard`
 * - `"farm_owner"`, `"farmer"` → `/farm/dashboard`
 * If there is no authenticated user or no matching role, returns `null`.
 *
 * @returns `/dashboard` for admin/district_manager/auditor, `/farm/dashboard` for farm_owner/farmer, `null` if no authenticated user or no mapped role
 */
export async function getUserRolePath(): Promise<string | null> {
  const session = await getSession();
  if (!session?.user?.id) return null;

  return getRolePathForUser(session.user.id);
}
