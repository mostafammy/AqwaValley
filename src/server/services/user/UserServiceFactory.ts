import type { DrizzleDB } from "~/server/db";
import { AuthUserCreator } from "./AuthUserCreator";
import { FarmScopeAssigner } from "./FarmScopeAssigner";
import { InvitationIssuer } from "./InvitationIssuer";
import { OutboxEnqueuer } from "./OutboxEnqueuer";
import { RoleAssigner } from "./RoleAssigner";
import { SessionInvalidator } from "./SessionInvalidator";
import { UserProvisioningOrchestrator } from "./UserProvisioningOrchestrator";

export function buildOrchestrator(
  db: DrizzleDB,
): UserProvisioningOrchestrator {
  return new UserProvisioningOrchestrator(
    db,
    new AuthUserCreator(),
    new InvitationIssuer(db),
    new RoleAssigner(db),
    new FarmScopeAssigner(db),
    new OutboxEnqueuer(db),
    new SessionInvalidator(db),
  );
}
