"use client";

import { motion } from "framer-motion";
import type { RefObject } from "react";
import { Badge } from "~/app/_components/UI/Badge";
import { Button } from "~/app/_components/UI/Button";
import { tapFeedback } from "~/lib/motion";
import {
  ROW_STAGGER_DELAY_SEC,
  type UserListItem,
} from "../provisioning/provision-schema";
import { AnimatedUserRow, SpringDropdown } from "../users-motion-components";

export function UserTableRow({
  user,
  index,
  isMenuOpen,
  actionMenuRef,
  onToggleMenu,
  onViewDetails,
  onRequestDeactivate,
}: {
  user: UserListItem;
  index: number;
  isMenuOpen: boolean;
  actionMenuRef: RefObject<HTMLDivElement | null>;
  onToggleMenu: () => void;
  onViewDetails: () => void;
  onRequestDeactivate: () => void;
}) {
  return (
    <AnimatedUserRow
      delay={index * ROW_STAGGER_DELAY_SEC}
      className="border-border border-b transition hover:bg-(--color-bg-subtle)"
    >
      <td className="text-text px-4 py-4 font-semibold">{user.fullName}</td>
      <td className="px-4 py-4 text-(--color-text-muted)">{user.nationalId}</td>
      <td className="px-4 py-4 font-medium text-(--color-text-muted)">
        {user.roleDisplayName ?? user.roleType}
      </td>
      <td className="px-4 py-4">
        <Badge variant={user.isActive ? "ok" : "danger"} dot>
          {user.isActive ? "نشط" : "معطل"}
        </Badge>
      </td>
      <td className="px-4 py-4">
        <div
          className="relative inline-flex"
          ref={isMenuOpen ? actionMenuRef : null}
        >
          <Button variant="secondary" size="sm" onClick={onToggleMenu}>
            إجراءات
          </Button>

          <SpringDropdown isOpen={isMenuOpen}>
            <motion.button
              whileTap={tapFeedback}
              className="block w-full rounded-lg px-3 py-2 text-right text-sm text-gray-700 hover:bg-gray-50"
              onClick={onViewDetails}
            >
              عرض التفاصيل
            </motion.button>
            {user.isActive && (
              <motion.button
                whileTap={tapFeedback}
                className="block w-full rounded-lg px-3 py-2 text-right text-sm text-red-600 hover:bg-red-50"
                onClick={onRequestDeactivate}
              >
                تعطيل الحساب
              </motion.button>
            )}
          </SpringDropdown>
        </div>
      </td>
    </AnimatedUserRow>
  );
}
