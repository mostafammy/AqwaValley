"use client";

import { useState, type FormEvent } from "react";
import { Button } from "~/app/_components/UI/Button";
import { cn } from "~/lib/utils";
import { api } from "~/trpc/react";
import {
  isRoleType,
  PROVISION_STATUS_FEEDBACK,
  provisionInputSchema,
  ROLE_OPTIONS,
  sanitizeProvisionPayload,
  type ProvisionInput,
} from "./provision-schema";

export function SingleProvisionForm() {
  const createMutation = api.users.createAndInvite.useMutation();

  const [formData, setFormData] = useState<ProvisionInput>({
    fullName: "",
    nationalId: "",
    email: "",
    roleType: "farmer",
    phone: "",
    districtId: "",
    farmId: "",
  });

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const payload = sanitizeProvisionPayload(formData);

    try {
      const parsed = provisionInputSchema.parse(payload);
      const res = await createMutation.mutateAsync(parsed);
      const statusCfg = PROVISION_STATUS_FEEDBACK[res.status];

      setFeedback({
        type: statusCfg.type,
        msg: statusCfg.getMessage(parsed.email),
      });

      if (statusCfg.resetForm) {
        setFormData((prev) => ({
          ...prev,
          fullName: "",
          nationalId: "",
          email: "",
          phone: "",
        }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setFeedback({ type: "error", msg: msg || "فشل في التحليل أو الإرسال." });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            الاسم الكامل
          </label>
          <input
            required
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            value={formData.fullName}
            onChange={(e) =>
              setFormData({ ...formData, fullName: e.target.value })
            }
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            الرقم القومي
          </label>
          <input
            required
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            value={formData.nationalId}
            onChange={(e) =>
              setFormData({ ...formData, nationalId: e.target.value })
            }
            placeholder="14 رقماً"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            البريد الإلكتروني
          </label>
          <input
            required
            type="email"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            رقم الهاتف (اختياري)
          </label>
          <input
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            value={formData.phone ?? ""}
            onChange={(e) =>
              setFormData({ ...formData, phone: e.target.value })
            }
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            صلاحية النظام
          </label>
          <select
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            value={formData.roleType}
            onChange={(e) => {
              if (isRoleType(e.target.value)) {
                setFormData({ ...formData, roleType: e.target.value });
              }
            }}
          >
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            "rounded-md p-4",
            feedback.type === "error"
              ? "bg-red-50 text-red-800"
              : "bg-green-50 text-green-800",
          )}
        >
          <p className="text-sm font-medium">{feedback.msg}</p>
        </div>
      )}

      <div>
        <Button type="submit" disabled={createMutation.isPending}>
          {createMutation.isPending ? "جاري الإرسال..." : "إنشاء وإرسال الدعوة"}
        </Button>
      </div>
    </form>
  );
}
