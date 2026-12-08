import { type Metadata } from "next";
import { isUsersV2Enabled } from "~/flags";
import { api } from "~/trpc/server";
import { USERS_PAGE_SIZE } from "./_components/provisioning/provision-schema";
import { UserManagementClient } from "./_components/users-page-client";
import { UsersV2Client } from "./_components/v2/UsersV2Client";

export const metadata: Metadata = {
  title: "إدارة المستخدمين | AqwaValley",
  description: "إنشاء هويات جديدة للمستخدمين وإرسال دعوات تفعيل آمنة.",
};
export const dynamic = "force-dynamic";

export default async function UserManagementPage() {
  const [initialUsers, useV2] = await Promise.all([
    api.users.listAll({
      page: 1,
      pageSize: USERS_PAGE_SIZE,
    }),
    isUsersV2Enabled(),
  ]);

  if (useV2) {
    return <UsersV2Client initialUsers={initialUsers} />;
  }

  return <UserManagementClient initialUsers={initialUsers} />;
}
