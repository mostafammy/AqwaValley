export const MAX_QUEUE_BATCH_SIZE = 50;
export const ARTIFACT_RETENTION_DAYS = 7;
export const DOWNLOAD_LINK_TTL_DAYS = 1;
export const DOWNLOAD_LINK_TTL_SECONDS = 60 * 60 * 24;
export const DETERMINISTIC_FALLBACK_EPOCH = "1970-01-01T00:00:00.000Z";

export const COMPLIANCE_AUDIT_ENTITY_TYPES = [
  "user_role",
  "farm_scope",
  "user_deactivation",
] as const;

export const ARTIFACT_DEFAULT_METADATA = {
  storage: "local-file-system",
  deterministic: true,
} as const;
