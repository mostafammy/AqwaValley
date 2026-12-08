"use client";

import { useCallback, useRef, useState } from "react";
import { Button } from "~/app/_components/UI/Button";
import { Card, CardFooter } from "~/app/_components/UI/Card";
import { useClickOutside } from "~/lib/hooks";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  USERS_PAGE_SIZE,
  type UserListItem,
} from "../provisioning/provision-schema";
import {
  DeactivateConfirmModal,
  type DeactivateTarget,
} from "./DeactivateConfirmModal";
import { UserDetailModal } from "./UserDetailModal";
import { UserMobileCard } from "./UserMobileCard";
import { UserTableRow } from "./UserTableRow";

export function UserListDirectory({
  initialData,
}: {
  initialData?: RouterOutputs["users"]["listAll"];
}) {
  const [page, setPage] = useState(1);
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  const ctx = api.useUtils();
  const { data, isLoading } = api.users.listAll.useQuery(
    {
      page,
      pageSize: USERS_PAGE_SIZE,
    },
    {
      initialData: page === 1 ? initialData : undefined,
    },
  );
  const deactivateMut = api.users.deactivate.useMutation({
    onSuccess: () => {
      void ctx.users.listAll.invalidate();
      setSelectedUser(null);
      setConfirmAction(null);
    },
  });

  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null);
  const [confirmAction, setConfirmAction] = useState<DeactivateTarget | null>(
    null,
  );

  const closeMenu = useCallback(() => setOpenMenuUserId(null), []);
  useClickOutside(actionMenuRef, openMenuUserId !== null, closeMenu);

  if (isLoading) {
    return (
      <div className="py-10 text-center text-gray-500">
        جاري تحميل المستخدمين...
      </div>
    );
  }

  const users = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / USERS_PAGE_SIZE);

  return (
    <div className="relative mt-4 space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:hidden">
        {users.map((u) => (
          <UserMobileCard key={u.userId} user={u} onSelect={setSelectedUser} />
        ))}
      </div>

      <Card className="hidden sm:block">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-175 text-right align-middle text-sm">
            <thead>
              <tr className="border-border border-b bg-(--color-bg-subtle) font-medium text-(--color-text-muted)">
                <th className="px-4 py-3">الاسم</th>
                <th className="px-4 py-3">الرقم القومي</th>
                <th className="px-4 py-3">الصلاحية</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="w-28 px-4 py-3">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, index) => (
                <UserTableRow
                  key={u.userId}
                  user={u}
                  index={index}
                  isMenuOpen={openMenuUserId === u.userId}
                  actionMenuRef={actionMenuRef}
                  onToggleMenu={() =>
                    setOpenMenuUserId((prev) =>
                      prev === u.userId ? null : u.userId,
                    )
                  }
                  onViewDetails={() => {
                    setSelectedUser(u);
                    setOpenMenuUserId(null);
                  }}
                  onRequestDeactivate={() => {
                    setConfirmAction({
                      type: "deactivate",
                      userId: u.userId,
                      userName: u.fullName,
                    });
                    setOpenMenuUserId(null);
                  }}
                />
              ))}
              {users.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-(--color-text-muted)"
                  >
                    لا يوجد مستخدمين لعرضهم.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {total > 0 && (
          <CardFooter className="border-border flex items-center justify-between border-t px-4 py-3">
            <span className="text-sm text-(--color-text-muted)">
              إظهار {Math.min(page * USERS_PAGE_SIZE, total)} من أصل {total}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                السابق
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                التالي
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>

      <UserDetailModal
        user={selectedUser}
        isDeactivating={deactivateMut.isPending}
        onClose={() => setSelectedUser(null)}
        onRequestDeactivate={(u) =>
          setConfirmAction({
            type: "deactivate",
            userId: u.userId,
            userName: u.fullName,
          })
        }
      />

      <DeactivateConfirmModal
        target={confirmAction}
        isPending={deactivateMut.isPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={(userId) => deactivateMut.mutate({ userId })}
      />
    </div>
  );
}
