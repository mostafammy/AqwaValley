"use client";

import { useState } from "react";
import { Filter } from "lucide-react";

import { Button } from "~/app/_components/UI/Button";
import { api, type RouterOutputs } from "~/trpc/react";
import {
  ackStatusToParam,
  computeTotalPages,
  type AlertAckStatus,
  type AlertSeverity,
} from "./alerts-table-helpers";
import { AlertsDesktopTable } from "./AlertsDesktopTable";
import { AlertsMobileList } from "./AlertsMobileList";

export function AlertsTable({
  initialData,
  initialWellId,
}: {
  initialData?: RouterOutputs["alerts"]["list"];
  initialWellId?: string;
}) {
  const utils = api.useContext();

  const [wellId, setWellId] = useState<string | undefined>(initialWellId);
  const [severity, setSeverity] = useState<AlertSeverity>(undefined);
  const [ackStatus, setAckStatus] = useState<AlertAckStatus>("all");
  const [page, setPage] = useState(1);
  const [pendingAckId, setPendingAckId] = useState<string | null>(null);
  const pageSize = 15;

  const acknowledged = ackStatusToParam(ackStatus);
  const isDefaultQuery =
    wellId === initialWellId &&
    severity === undefined &&
    ackStatus === "all" &&
    page === 1;

  const { data, isLoading } = api.alerts.list.useQuery(
    {
      wellId,
      severity,
      acknowledged,
      page,
      pageSize,
    },
    {
      initialData: isDefaultQuery ? initialData : undefined,
    },
  );

  const acknowledgeMutation = api.alerts.acknowledge.useMutation({
    onSuccess: () => {
      setPendingAckId(null);
      void utils.alerts.list.invalidate();
      void utils.alerts.count.invalidate();
    },
    onError: () => {
      setPendingAckId(null);
    },
  });

  const handleAcknowledge = (alertId: string) => {
    setPendingAckId(alertId);
    acknowledgeMutation.mutate({ alertId });
  };

  const totalPages = computeTotalPages(data?.total, pageSize);

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="flex flex-col gap-2 border-b border-gray-100 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:p-4">
        <div className="flex items-center gap-2 text-xs text-gray-600 sm:text-sm">
          <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>تصفية:</span>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
          <select
            value={severity ?? ""}
            onChange={(e) => {
              setSeverity(
                e.target.value ? (e.target.value as AlertSeverity) : undefined,
              );
              setPage(1);
            }}
            className="focus:border-blue focus:ring-blue h-9 min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-2.5 text-xs text-gray-700 outline-none focus:ring-1 sm:flex-none sm:px-3 sm:text-sm"
          >
            <option value="">كل الدرجات</option>
            <option value="critical">حرج</option>
            <option value="warning">تحذير</option>
            <option value="info">تنبيه</option>
          </select>

          <select
            value={ackStatus}
            onChange={(e) => {
              setAckStatus(e.target.value as AlertAckStatus);
              setPage(1);
            }}
            className="focus:border-blue focus:ring-blue h-9 min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-2.5 text-xs text-gray-700 outline-none focus:ring-1 sm:flex-none sm:px-3 sm:text-sm"
          >
            <option value="all">الكل</option>
            <option value="open">مفتوحة</option>
            <option value="acknowledged">تم الاستلام</option>
          </select>

          {wellId && (
            <button
              type="button"
              onClick={() => {
                setWellId(undefined);
                setPage(1);
              }}
              className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              تصفية لبئر محدد · عرض الكل ×
            </button>
          )}

          {data && (
            <span className="text-xs text-gray-400 sm:mr-auto sm:text-sm">
              {data.total} تنبيه
            </span>
          )}
        </div>
      </div>

      <AlertsMobileList
        items={data?.items}
        isLoading={isLoading}
        pendingAckId={pendingAckId}
        isMutating={acknowledgeMutation.isPending}
        onAcknowledge={handleAcknowledge}
      />

      <AlertsDesktopTable
        items={data?.items}
        isLoading={isLoading}
        pendingAckId={pendingAckId}
        isMutating={acknowledgeMutation.isPending}
        onAcknowledge={handleAcknowledge}
      />

      {totalPages > 1 && (
        <div className="flex flex-col gap-2 border-t border-gray-100 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <span className="text-xs text-gray-500 sm:text-sm">
            صفحة {page} من {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex-1 sm:flex-none"
            >
              السابق
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="flex-1 sm:flex-none"
            >
              التالي
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
