"use client";

import { Check } from "lucide-react";

import { Button } from "~/app/_components/UI/Button";

export function AlertUnreadDot({
  acknowledgedAt,
  size = "md",
}: {
  acknowledgedAt: Date | string | null;
  size?: "sm" | "md";
}) {
  if (acknowledgedAt) {
    return (
      <span className={size === "sm" ? "text-sm text-green-500" : "text-green-500"}>
        ✓
      </span>
    );
  }

  const sizeClass = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";
  return (
    <span className={`relative flex ${sizeClass}`}>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
      <span
        className={`relative inline-flex ${sizeClass} rounded-full bg-red-500`}
      />
    </span>
  );
}

export function AlertAckAction({
  alertId,
  acknowledgedAt,
  isPending,
  onAcknowledge,
  labelSize = "xs",
}: {
  alertId: string;
  acknowledgedAt: Date | string | null;
  isPending: boolean;
  onAcknowledge: (alertId: string) => void;
  labelSize?: "10px" | "xs";
}) {
  if (!acknowledgedAt) {
    return (
      <Button
        size="sm"
        variant="ghost"
        onClick={() => onAcknowledge(alertId)}
        loading={isPending}
        icon={<Check className="h-3 w-3" />}
      >
        استلام
      </Button>
    );
  }

  return (
    <span
      className={
        labelSize === "10px"
          ? "text-[10px] text-gray-400"
          : "text-xs text-gray-400"
      }
    >
      تم الاستلام
    </span>
  );
}
