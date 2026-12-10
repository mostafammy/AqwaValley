"use client";

import { Mail, RefreshCw, XCircle } from "lucide-react";
import { Badge } from "~/app/_components/UI/Badge";
import { Button } from "~/app/_components/UI/Button";
import { Card } from "~/app/_components/UI/Card";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { api } from "~/trpc/react";
import { PendingInvitationBadge } from "../users-motion-components";
import { INVITATION_STATUS_META } from "./users-v2-constants";

function formatArabicDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function UsersV2InvitationsTable() {
  const ctx = api.useUtils();
  const { data, isLoading } = api.users.listInvitations.useQuery({
    status: "pending",
    page: 1,
    pageSize: 20,
  });

  const resendMut = api.users.resendInvitation.useMutation({
    onSuccess: () => {
      void ctx.users.listInvitations.invalidate();
    },
  });

  const revokeMut = api.users.revokeInvitation.useMutation({
    onSuccess: () => {
      void ctx.users.listInvitations.invalidate();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    );
  }

  const invitations = data?.items ?? [];

  if (invitations.length === 0) {
    return (
      <Card className="p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-light text-teal">
          <Mail className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-bold text-text">
          لا توجد دعوات تفعيل معلقة
        </h3>
        <p className="mt-1 text-xs text-muted">
          جميع الدعوات المرسلة تم قبولها أو انتهت صلاحيتها.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-150 text-right align-middle text-sm">
          <thead>
            <tr className="border-b border-border bg-bg/80 text-xs font-bold text-muted">
              <th className="px-4 py-3.5">معرف المستخدم</th>
              <th className="px-4 py-3.5">نوع الرمز</th>
              <th className="px-4 py-3.5">الحالة</th>
              <th className="px-4 py-3.5">تاريخ الانتهاء</th>
              <th className="px-4 py-3.5 text-left">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            {invitations.map((inv) => {
              const statusMeta = INVITATION_STATUS_META[inv.status] ?? {
                label: inv.status,
                variant: "gray" as const,
              };
              const isPending = inv.status === "pending";

              return (
                <tr key={inv.id} className="hover:bg-bg/40">
                  <td className="px-4 py-3.5 font-mono text-xs text-text" dir="ltr">
                    {inv.userId}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-muted">
                    {inv.tokenType === "password_reset"
                      ? "إعادة تعيين كلمة المرور"
                      : "دعوة تفعيل حساب"}
                  </td>
                  <td className="px-4 py-3.5">
                    {isPending ? (
                      <PendingInvitationBadge />
                    ) : (
                      <Badge variant={statusMeta.variant} dot>
                        {statusMeta.label}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted tabular-nums">
                    {formatArabicDate(inv.expiresAt)}
                  </td>
                  <td className="px-4 py-3.5 text-left">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={resendMut.isPending}
                        icon={<RefreshCw className="h-3.5 w-3.5" />}
                        onClick={() => resendMut.mutate({ userId: inv.userId })}
                      >
                        إعادة إرسال
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={revokeMut.isPending}
                        icon={<XCircle className="h-3.5 w-3.5" />}
                        onClick={() =>
                          revokeMut.mutate({ invitationId: inv.id })
                        }
                      >
                        إلغاء
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
