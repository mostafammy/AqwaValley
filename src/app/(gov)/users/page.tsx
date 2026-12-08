import { type Metadata } from "next";
import { api } from "~/trpc/server";
import { USERS_PAGE_SIZE } from "./_components/provisioning/provision-schema";
import { UserManagementClient } from "./_components/users-page-client";

export const metadata: Metadata = {
  title: "إدارة المستخدمين | AqwaValley",
  description: "إنشاء هويات جديدة للمستخدمين وإرسال دعوات تفعيل آمنة.",
};
export const dynamic = "force-dynamic";

export default async function UserManagementPage() {
  const initialUsers = await api.users.listAll({
    page: 1,
    pageSize: USERS_PAGE_SIZE,
  });

  return <UserManagementClient initialUsers={initialUsers} />;
}
