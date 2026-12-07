"use client";

import { Badge } from "~/app/_components/UI/Badge";
import { Card, CardBody } from "~/app/_components/UI/Card";
import type { UserListItem } from "../provisioning/provision-schema";

export function UserMobileCard({
  user,
  onSelect,
}: {
  user: UserListItem;
  onSelect: (user: UserListItem) => void;
}) {
  return (
    <Card
      className="cursor-pointer transition-colors"
      onClick={() => onSelect(user)}
    >
      <CardBody size="sm">
        <div className="mb-2 flex items-start justify-between">
          <div className="font-bold text-gray-900">{user.fullName}</div>
          <Badge variant={user.isActive ? "ok" : "danger"} dot>
            {user.isActive ? "نشط" : "معطل"}
          </Badge>
        </div>
        <div className="mb-1 text-sm text-gray-500">
          الرقم القومي: {user.nationalId}
        </div>
        <div className="text-sm text-gray-500">
          الصلاحية:{" "}
          <span className="font-medium text-gray-700">
            {user.roleDisplayName ?? user.roleType}
          </span>
        </div>
      </CardBody>
    </Card>
  );
}
