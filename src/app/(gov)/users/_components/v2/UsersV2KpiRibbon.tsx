"use client";

import { AnimatedNumber, KpiCardGrid, type KpiCardProps } from "~/app/_components/UI/KpiCardGrid";
import type { UserListItem } from "../provisioning/provision-schema";
import { computeUserKpis } from "./users-v2-constants";

export function UsersV2KpiRibbon({
  users,
  totalUsers,
  pendingInvitesCount,
}: {
  users: UserListItem[];
  totalUsers: number;
  pendingInvitesCount: number;
}) {
  const kpis = computeUserKpis(users, totalUsers, pendingInvitesCount);

  const cards: KpiCardProps[] = [
    {
      id: "total-users",
      label: "إجمالي الهويات المسجلة",
      value: <AnimatedNumber value={kpis.totalUsers} />,
      icon: "activity",
      iconBg: "bg-blue-light",
      iconColor: "text-blue",
      extra: "كافة الحسابات المسجلة بالمنصة",
    },
    {
      id: "active-users",
      label: "الحسابات النشطة",
      value: <AnimatedNumber value={kpis.activeInPage} />,
      icon: "checkCircle",
      iconBg: "bg-teal-light",
      iconColor: "text-teal",
      extra: `${kpis.activeRatio}% نسبة الجاهزية في الصفحة الحالية`,
    },
    {
      id: "pending-invites",
      label: "دعوات تفعيل معلقة",
      value: <AnimatedNumber value={kpis.pendingInvitesCount} />,
      icon: "alertTriangle",
      iconBg: "bg-warn-bg",
      iconColor: "text-warn",
      extra:
        kpis.pendingInvitesCount > 0
          ? "بانتظار قبول المستخدمين"
          : "لا توجد دعوات معلقة",
    },
    {
      id: "linked-farms",
      label: "مزارع مرتبطة / معطل",
      value: (
        <span className="flex items-baseline gap-2">
          <AnimatedNumber value={kpis.linkedFarmsInPage} />
          {kpis.inactiveInPage > 0 && (
            <span className="text-sm font-bold text-danger">
              · {kpis.inactiveInPage} معطل
            </span>
          )}
        </span>
      ),
      icon: "droplets",
      iconBg: "bg-sand-light",
      iconColor: "text-sand",
      extra: "هويات مرتبطة بحصص مائية",
    },
  ];

  return <KpiCardGrid cards={cards} />;
}
