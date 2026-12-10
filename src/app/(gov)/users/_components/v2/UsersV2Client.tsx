"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Upload, UserPlus } from "lucide-react";
import { Button } from "~/app/_components/UI/Button";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  DeactivateConfirmModal,
  type DeactivateTarget,
} from "../directory/DeactivateConfirmModal";
import {
  USERS_PAGE_SIZE,
  type UserListItem,
} from "../provisioning/provision-schema";
import { ProvisioningDrawer } from "./ProvisioningDrawer";
import { UserInspectorDrawer } from "./UserInspectorDrawer";
import { UsersV2DirectoryToolbar } from "./UsersV2DirectoryToolbar";
import { UsersV2InvitationsTable } from "./UsersV2InvitationsTable";
import { UsersV2KpiRibbon } from "./UsersV2KpiRibbon";
import { UsersV2Table } from "./UsersV2Table";
import {
  filterUsers,
  type DirectoryTab,
  type ProvisionDrawerMode,
  type StatusFilter,
} from "./users-v2-constants";

export function UsersV2Client({
  initialUsers,
}: {
  initialUsers?: RouterOutputs["users"]["listAll"];
}) {
  const ctx = api.useUtils();
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<DirectoryTab>("users");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredQuery = useDeferredValue(searchQuery);
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<ProvisionDrawerMode>("single");
  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<DeactivateTarget | null>(
    null,
  );

  const usersQuery = api.users.listAll.useQuery(
    { page, pageSize: USERS_PAGE_SIZE },
    { initialData: page === 1 ? initialUsers : undefined },
  );

  const pendingInvitesQuery = api.users.listInvitations.useQuery({
    status: "pending",
    page: 1,
    pageSize: 1,
  });

  const deactivateMut = api.users.deactivate.useMutation({
    onSuccess: () => {
      void ctx.users.listAll.invalidate();
      void ctx.users.listInvitations.invalidate();
      setSelectedUser(null);
      setConfirmTarget(null);
    },
  });

  const allUsers = useMemo(
    () => usersQuery.data?.items ?? [],
    [usersQuery.data?.items],
  );
  const totalUsers = usersQuery.data?.total ?? 0;
  const pendingInvitesCount = pendingInvitesQuery.data?.total ?? 0;

  const filteredUsers = useMemo(
    () => filterUsers(allUsers, deferredQuery, roleFilter, statusFilter),
    [allUsers, deferredQuery, roleFilter, statusFilter],
  );

  const isFiltered =
    deferredQuery.trim() !== "" ||
    roleFilter !== "all" ||
    statusFilter !== "all";

  const openProvisionDrawer = (mode: ProvisionDrawerMode) => {
    setDrawerMode(mode);
    setDrawerOpen(true);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setRoleFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3 py-4 sm:px-6 sm:py-6">
      {/* Top Command Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">
            إدارة الهويات والصلاحيات
          </h1>
          <p className="mt-1 text-xs font-medium text-muted sm:text-sm">
            التحكم المركزي في حسابات المزارعين والمفتشين، دعوات التفعيل، وسجلات التدقيق.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="md"
            icon={<Upload className="h-4 w-4" />}
            onClick={() => openProvisionDrawer("bulk")}
          >
            استيراد CSV
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={<UserPlus className="h-4 w-4" />}
            onClick={() => openProvisionDrawer("single")}
          >
            دعوة مستخدم
          </Button>
        </div>
      </header>

      {/* 4-Card Live Identity KPI Ribbon */}
      <UsersV2KpiRibbon
        users={allUsers}
        totalUsers={totalUsers}
        pendingInvitesCount={pendingInvitesCount}
      />

      {/* Segmented Control + Search + Role/Status Filters */}
      <section className="space-y-4 rounded-2xl border border-border-card bg-white p-4 shadow-2xs sm:p-5">
        <UsersV2DirectoryToolbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          totalUsers={totalUsers}
          pendingInvitesCount={pendingInvitesCount}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onResetFilters={resetFilters}
        />

        {activeTab === "users" ? (
          usersQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : (
            <UsersV2Table
              users={filteredUsers}
              total={totalUsers}
              page={page}
              isFiltered={isFiltered}
              onPageChange={setPage}
              onSelectUser={setSelectedUser}
              onRequestDeactivate={(user) =>
                setConfirmTarget({
                  type: "deactivate",
                  userId: user.userId,
                  userName: user.fullName,
                })
              }
              onResetFilters={resetFilters}
            />
          )
        ) : (
          <UsersV2InvitationsTable />
        )}
      </section>

      {/* Slide-Over Provisioning Drawer (Single + Bulk CSV Studio) */}
      <ProvisioningDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        onModeChange={setDrawerMode}
        onClose={() => setDrawerOpen(false)}
      />

      {/* 3-Tab Slide-Over User Inspector Drawer */}
      <UserInspectorDrawer
        user={selectedUser}
        isDeactivating={deactivateMut.isPending}
        onClose={() => setSelectedUser(null)}
        onRequestDeactivate={(user) =>
          setConfirmTarget({
            type: "deactivate",
            userId: user.userId,
            userName: user.fullName,
          })
        }
      />

      {/* Shared Deactivate Confirmation Modal */}
      <DeactivateConfirmModal
        target={confirmTarget}
        isPending={deactivateMut.isPending}
        onClose={() => setConfirmTarget(null)}
        onConfirm={(userId) => deactivateMut.mutate({ userId })}
      />
    </div>
  );
}
