"use client";

import type { ReactNode } from "react";
import { AlertTriangle, Check, Info } from "lucide-react";

import { formatAlertMessage } from "~/lib/utils";

const SEVERITY_ICONS: Record<string, ReactNode> = {
  critical: <AlertTriangle className="h-4 w-4 text-red-500" />,
  warning: <AlertTriangle className="h-4 w-4 text-yellow-500" />,
  info: <Info className="h-4 w-4 text-blue-500" />,
};

const SEVERITY_ICON_DEFAULT = SEVERITY_ICONS.info;

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-50 border-red-100",
  warning: "bg-yellow-50 border-yellow-100",
  info: "bg-blue-50 border-blue-100",
};

export interface NotificationAlertItemProps {
  alert: {
    id: string;
    severity: string;
    message: string;
    createdAt: Date | string;
  };
  onAcknowledge: (alertId: string) => void;
}

export function NotificationAlertItem({
  alert,
  onAcknowledge,
}: NotificationAlertItemProps) {
  return (
    <div
      className={`border-b border-gray-50 p-3 transition-colors hover:bg-gray-50 ${
        SEVERITY_COLORS[alert.severity] ?? ""
      }`}
    >
      <div className="flex gap-3">
        <div className="mt-0.5 shrink-0">
          {SEVERITY_ICONS[alert.severity] ?? SEVERITY_ICON_DEFAULT}
        </div>
        <a href="/alerts" className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm text-gray-800">
            {formatAlertMessage(alert.message)}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {new Date(alert.createdAt).toLocaleTimeString("ar-EG", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </a>
        <button
          onClick={() => onAcknowledge(alert.id)}
          className="shrink-0 rounded-full p-1.5 transition-colors hover:bg-gray-100"
          title="استلام"
        >
          <Check className="h-4 w-4 text-gray-400" />
        </button>
      </div>
    </div>
  );
}
