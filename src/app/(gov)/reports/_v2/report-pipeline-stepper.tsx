"use client";

import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { cn } from "~/lib/utils";
import type { ReportStatus } from "../_components/report-metadata";
import { resolvePipelineStages } from "./reports-v2-helpers";

export function ReportPipelineStepper({ status }: { status: ReportStatus }) {
  const stages = resolvePipelineStages(status);

  return (
    <div className="flex items-center gap-1.5" aria-label="مراحل معالجة التقرير">
      {stages.map((stage, idx) => (
        <div key={stage.id} className="flex items-center gap-1.5">
          <div className="flex items-center gap-1">
            <span
              className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                stage.state === "done" && "bg-[#e6f7f2] text-[#0d9e7e]",
                stage.state === "active" && "bg-[#fef3e0] text-[#b45309]",
                stage.state === "error" && "bg-[#fee2e2] text-[#dc2626]",
                stage.state === "pending" && "bg-slate-100 text-slate-400",
              )}
            >
              {stage.state === "done" ? (
                <Check className="h-3 w-3" />
              ) : stage.state === "active" ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : stage.state === "error" ? (
                <AlertTriangle className="h-3 w-3" />
              ) : (
                idx + 1
              )}
            </span>
            <span
              className={cn(
                "hidden text-[11px] font-semibold xl:inline",
                stage.state === "active" ? "text-[#0a1628]" : "text-slate-600",
              )}
            >
              {stage.label}
            </span>
          </div>
          {idx < stages.length - 1 && (
            <span className="h-px w-3 bg-slate-200" aria-hidden="true" />
          )}
        </div>
      ))}
    </div>
  );
}
