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

interface AlertsMobileListProps {
  items: readonly AlertRowItem[] | undefined;
  isLoading: boolean;
  pendingAckId: string | null;
  isMutating: boolean;
  onAcknowledge: (alertId: string) => void;
}

export function AlertsMobileList({
  items,
  isLoading,
  pendingAckId,
  isMutating,
  onAcknowledge,
}: AlertsMobileListProps) {
  return (
    <div className="block divide-y divide-gray-100 md:hidden">
      {isLoading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="animate-pulse space-y-2 p-3">
            <div className="h-4 w-3/4 rounded bg-gray-200" />
            <div className="h-3 w-1/2 rounded bg-gray-200" />
            <div className="flex gap-2">
              <div className="h-5 w-16 rounded-full bg-gray-200" />
              <div className="h-5 w-12 rounded bg-gray-200" />
            </div>
          </div>
        ))
      ) : items?.length === 0 ? (
        <div className="px-4 py-12 text-center">
          <div className="flex flex-col items-center text-gray-400">
            <CheckCircle className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm">لا توجد تنبيهات</p>
          </div>
        </div>
      ) : (
        items?.map((alert) => {
          const { dateLabel, timeLabel } = formatAlertTimestamp(
            alert.createdAt,
          );
          return (
            <div
              key={alert.id}
              className={`flex flex-col gap-2 p-3 ${
                !alert.acknowledgedAt ? "bg-red-50/30" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <div className="mt-1 shrink-0">
                    <AlertUnreadDot
                      acknowledgedAt={alert.acknowledgedAt}
                      size="sm"
                    />
                  </div>
                  <p className="min-w-0 flex-1 text-sm leading-relaxed font-medium text-gray-800">
                    {formatAlertMessage(alert.message)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={alertSeverityVariant(alert.severity)}
                  dot
                  className="text-[10px]"
                >
                  {alertSeverityLabel(alert.severity)}
                </Badge>
                <span className="text-[10px] text-gray-500">
                  {alertTypeLabel(alert.type)}
                </span>
                <span className="text-[10px] text-gray-400">
                  {dateLabel} {timeLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <a
                  href={`/wells/${alert.wellId}`}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                >
                  عرض البئر
                  <ChevronRight className="h-3 w-3" />
                </a>

                <AlertAckAction
                  alertId={alert.id}
                  acknowledgedAt={alert.acknowledgedAt}
                  isPending={pendingAckId === alert.id && isMutating}
                  onAcknowledge={onAcknowledge}
                  labelSize="10px"
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
