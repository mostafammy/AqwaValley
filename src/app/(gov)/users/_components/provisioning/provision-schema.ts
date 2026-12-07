import { z } from "zod";
import type { RouterOutputs } from "~/trpc/react";

export const ROLE_TYPES = [
  "admin",
  "district_manager",
  "farm_owner",
  "farmer",
  "auditor",
] as const;

export const provisionInputSchema = z.object({
  fullName: z.string().min(2),
  nationalId: z.string().regex(/^\d{8,20}$/, "مطلوب رقم قومي صحيح"),
  email: z.string().email(),
  roleType: z.enum(ROLE_TYPES),
  phone: z.string().optional(),
  districtId: z.string().uuid().optional(),
  farmId: z.string().uuid().optional(),
});

export type ProvisionInput = z.infer<typeof provisionInputSchema>;
export type ProvisionRoleType = ProvisionInput["roleType"];
export type UserListItem = RouterOutputs["users"]["listAll"]["items"][number];
export type BulkResultItem =
  RouterOutputs["users"]["bulkProvision"][number];

export const MAX_BULK_USERS = 50;
export const BULK_PREVIEW_LIMIT = 5;
export const BULK_ERROR_LIMIT = 5;
export const USERS_PAGE_SIZE = 10;
export const ROW_STAGGER_DELAY_SEC = 0.04;

export const ROLE_OPTIONS: ReadonlyArray<{
  value: ProvisionRoleType;
  label: string;
}> = [
  { value: "farmer", label: "مزارع" },
  { value: "farm_owner", label: "مالك مزرعة" },
  { value: "auditor", label: "مفتش / مدقق" },
  { value: "district_manager", label: "مدير منطقة" },
  { value: "admin", label: "مدير نظام" },
];

export type CreateAndInviteStatus =
  RouterOutputs["users"]["createAndInvite"]["status"];

export const PROVISION_STATUS_FEEDBACK: Record<
  CreateAndInviteStatus,
  { type: "success" | "error"; getMessage: (email: string) => string; resetForm: boolean }
> = {
  INVITED: {
    type: "success",
    getMessage: (email) => `تم إرسال الدعوة بأمان إلى ${email}`,
    resetForm: true,
  },
  PENDING_INVITATION: {
    type: "success",
    getMessage: () =>
      "المستخدم لديه دعوة معلقة بالفعل. يمكنك إعادة إرسال الرابط من ملفه الشخصي.",
    resetForm: false,
  },
  USER_ALREADY_EXISTS: {
    type: "error",
    getMessage: () => "هذا المستخدم لديه حساب نشط بالفعل.",
    resetForm: false,
  },
  USER_EXISTS_NO_INVITE: {
    type: "error",
    getMessage: () => "هذا المستخدم لديه حساب نشط بالفعل.",
    resetForm: false,
  },
};

export const BULK_STATUS_BADGE_CLASSES: Record<string, string> = {
  created: "bg-green-100 text-green-800",
  skipped: "bg-yellow-100 text-yellow-800",
};

export const DEFAULT_BULK_STATUS_BADGE_CLASS = "bg-red-100 text-red-800";

export function isRoleType(value: string): value is ProvisionRoleType {
  return (ROLE_TYPES as readonly string[]).includes(value);
}

export function sanitizeProvisionPayload(formData: ProvisionInput): ProvisionInput {
  return {
    ...formData,
    districtId: formData.districtId === "" ? undefined : formData.districtId,
    farmId: formData.farmId === "" ? undefined : formData.farmId,
    phone: formData.phone === "" ? undefined : formData.phone,
  };
}
