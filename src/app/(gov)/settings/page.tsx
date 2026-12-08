import type { Metadata } from "next";
import { isSettingsV2Enabled } from "~/flags";
import { api } from "~/trpc/server";
import { SettingsClient } from "./_components/settings-client";
import { SettingsV2Client } from "./_v2/settings-v2-client";

export const metadata: Metadata = {
  title: "الإعدادات | AquaValley",
  description: "تخصيص تجربة الاستخدام وإعدادات إمكانية الوصول",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [useV2, initialProfile] = await Promise.all([
    isSettingsV2Enabled(),
    api.users.getProfile().catch(() => null),
  ]);

  return useV2 ? (
    <SettingsV2Client initialProfile={initialProfile} />
  ) : (
    <SettingsClient />
  );
}
