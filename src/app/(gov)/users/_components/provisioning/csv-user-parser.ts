import {
  MAX_BULK_USERS,
  provisionInputSchema,
  type ProvisionInput,
} from "./provision-schema";

export interface CsvParseOutcome {
  validRows: ProvisionInput[];
  errors: string[];
}

export function parseProvisionCsvRows(
  rows: ReadonlyArray<Record<string, string | undefined>>,
): CsvParseOutcome {
  const errors: string[] = [];
  let validRows: ProvisionInput[] = [];

  rows.forEach((row, index) => {
    const trimmedRole = row.roleType?.trim();
    const payload = {
      fullName: (row.fullName ?? "").trim(),
      nationalId: (row.nationalId ?? "").trim(),
      email: (row.email ?? "").trim(),
      roleType: trimmedRole && trimmedRole.length > 0 ? trimmedRole : "farmer",
      phone: row.phone?.trim() ? row.phone.trim() : undefined,
      districtId: row.districtId?.trim() ? row.districtId.trim() : undefined,
      farmId: row.farmId?.trim() ? row.farmId.trim() : undefined,
    };

    const parseRes = provisionInputSchema.safeParse(payload);
    if (parseRes.success) {
      validRows.push(parseRes.data);
    } else {
      errors.push(`الصف ${index + 2}: ${parseRes.error.issues[0]?.message}`);
    }
  });

  if (validRows.length > MAX_BULK_USERS) {
    errors.push(`يسمح بحد أقصى ${MAX_BULK_USERS} مستخدما لكل رفع جماعي.`);
    validRows = [];
  }

  return { validRows, errors };
}
