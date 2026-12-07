export type AlertSeverity = "critical" | "warning" | "info" | undefined;
export type AlertAckStatus = "all" | "open" | "acknowledged";

export interface AlertRowItem {
  id: string;
  wellId: string;
  severity: string;
  type: string;
  message: string;
  createdAt: Date | string;
  acknowledgedAt: Date | string | null;
}

export function ackStatusToParam(
  ackStatus: AlertAckStatus,
): boolean | undefined {
  if (ackStatus === "open") return false;
  if (ackStatus === "acknowledged") return true;
  return undefined;
}

export function computeTotalPages(
  total: number | undefined,
  pageSize: number,
): number {
  return total !== undefined ? Math.ceil(total / pageSize) : 1;
}

export function formatAlertTimestamp(createdAt: Date | string): {
  dateLabel: string;
  timeLabel: string;
} {
  const date = new Date(createdAt);
  return {
    dateLabel: date.toLocaleDateString("ar-EG"),
    timeLabel: date.toLocaleTimeString("ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}
