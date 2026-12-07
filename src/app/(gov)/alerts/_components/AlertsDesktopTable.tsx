"use client";

import { CheckCircle, ChevronRight } from "lucide-react";

import { Badge } from "~/app/_components/UI/Badge";
import {
  alertSeverityLabel,
  alertSeverityVariant,
  alertTypeLabel,
  formatAlertMessage,
} from "~/lib/utils";
import {
  formatAlertTimestamp,
  type AlertRowItem,
} from "./alerts-table-helpers";
import { AlertAckAction, AlertUnreadDot } from "./AlertStatusIndicator";

interface AlertsDesktopTableProps {
  items: readonly AlertRowItem[] | undefined;
  isLoading: boolean;
  pendingAckId: string | null;
  isMutating: boolean;
  onAcknowledge: (alertId: string) => void;
}

export function AlertsDesktopTable({
  items,
  isLoading,
  pendingAckId,
  isMutating,
  onAcknowledge,
}: AlertsDesktopTableProps) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full">
        <thead className="border-b border-gray-100 bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
              الحالة
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
              الرسالة
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
              البئر
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
              الدرجة
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
              النوع
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
              التاريخ
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
              إجراء
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="animate-pulse">
                <td className="px-4 py-4">
                  <div className="h-6 w-6 rounded-full bg-gray-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-4 w-48 rounded bg-gray-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-4 w-24 rounded bg-gray-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-6 w-12 rounded-full bg-gray-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-4 w-20 rounded bg-gray-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-4 w-16 rounded bg-gray-200" />
                </td>
                <td className="px-4 py-4">
                  <div className="h-8 w-20 rounded bg-gray-200" />
                </td>
              </tr>
            ))
          ) : items?.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-16 text-center">
                <div className="flex flex-col items-center text-gray-400">
                  <CheckCircle className="mb-3 h-10 w-10 text-gray-300" />
                  <p className="text-sm">لا توجد تنبيهات</p>
                </div>
              </td>
            </tr>
          ) : (
            items?.map((alert) => {
              const { dateLabel, timeLabel } = formatAlertTimestamp(
                alert.createdAt,
              );
              return (
                <tr
                  key={alert.id}
                  className={`transition-colors hover:bg-gray-50 ${
                    !alert.acknowledgedAt ? "bg-red-50/30" : ""
                  }`}
                >
                  <td className="px-4 py-4">
                    <AlertUnreadDot
                      acknowledgedAt={alert.acknowledgedAt}
                      size="md"
                    />
                  </td>
                  <td className="px-4 py-4">
                    <p className="max-w-md text-sm font-medium text-gray-800">
                      {formatAlertMessage(alert.message)}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <a
                      href={`/wells/${alert.wellId}`}
                      className="flex items-center gap-1 text-sm text-blue-600 hover:underline"
                    >
                      عرض البئر
                      <ChevronRight className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="px-4 py-4">
                    <Badge
                      variant={alertSeverityVariant(alert.severity)}
                      dot
                      className="text-xs"
                    >
                      {alertSeverityLabel(alert.severity)}
                    </Badge>
                  </td>
                  <td className="px-4 py-4">
                    <span className="text-xs text-gray-500">
                      {alertTypeLabel(alert.type)}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="text-xs text-gray-500">
                      <div>{dateLabel}</div>
                      <div className="text-gray-400">{timeLabel}</div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <AlertAckAction
                      alertId={alert.id}
                      acknowledgedAt={alert.acknowledgedAt}
                      isPending={pendingAckId === alert.id && isMutating}
                      onAcknowledge={onAcknowledge}
                      labelSize="xs"
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
