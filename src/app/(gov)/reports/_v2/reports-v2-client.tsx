"use client";

import { AnimatePresence } from "framer-motion";
import { type RouterOutputs } from "~/trpc/react";
import { ReportDossierDrawerV2 } from "./report-dossier-drawer-v2";
import { ReportStudioV2 } from "./report-studio-v2";
import { ReportsCommandHeader } from "./reports-command-header";
import { ReportsKpiStrip } from "./reports-kpi-strip";
import { ReportsLedgerV2 } from "./reports-ledger-v2";
import { ReportsV2ToastStack } from "./reports-v2-toast";
import type { ReportDistrictOption } from "./types";
import { useReportsV2Controller } from "./use-reports-v2-controller";

export function ReportsV2Client({
  initialJobs,
  districts,
}: {
  initialJobs?: RouterOutputs["reports"]["listJobs"];
  districts: readonly ReportDistrictOption[];
}) {
  const ctrl = useReportsV2Controller(initialJobs);

  return (
    <div className="space-y-6 p-4 md:p-6" dir="rtl">
      <ReportsCommandHeader
        hasQueuedJobs={ctrl.hasQueuedJobs}
        isRunningMonthlyPack={ctrl.isRunningMonthlyPack}
        isProcessingQueue={ctrl.isProcessingQueue}
        onRunMonthlyPack={ctrl.handleRunMonthlyPack}
        onProcessQueue={ctrl.handleProcessQueue}
      />

      <ReportsKpiStrip summary={ctrl.kpiSummary} />

      <ReportStudioV2
        districts={districts}
        supportedTypes={ctrl.supportedTypes}
        isSubmitting={ctrl.isSubmittingGeneration}
        onGenerate={ctrl.handleGenerate}
      />

      <ReportsLedgerV2
        jobs={ctrl.jobs}
        total={ctrl.total}
        page={ctrl.page}
        statusFilter={ctrl.statusFilter}
        isLoading={ctrl.isLoading}
        errorMessage={ctrl.errorMessage}
        activeDrawerJobId={ctrl.activeDrawerJobId}
        deletingJobId={ctrl.deletingJobId}
        isDeleting={ctrl.isDeletingJob}
        onStatusFilterChange={ctrl.setStatusFilter}
        onPageChange={ctrl.setPage}
        onViewReport={ctrl.setActiveDrawerJobId}
        onStartDelete={ctrl.setDeletingJobId}
        onConfirmDelete={(id) => ctrl.handleDeleteJob(id)}
        onCancelDelete={() => ctrl.setDeletingJobId(null)}
      />

      <AnimatePresence>
        {ctrl.activeDrawerJobId && (
          <ReportDossierDrawerV2
            jobId={ctrl.activeDrawerJobId}
            downloadingId={ctrl.downloadingId}
            isDeletingJob={ctrl.isDeletingJob}
            onDownloadArtifact={(artifactId, format) =>
              void ctrl.handleDownloadArtifact(artifactId, format)
            }
            onDeleteJob={(id, onDone) => ctrl.handleDeleteJob(id, onDone)}
            onClose={() => ctrl.setActiveDrawerJobId(null)}
          />
        )}
      </AnimatePresence>

      <ReportsV2ToastStack toasts={ctrl.toasts} onDismiss={ctrl.dismissToast} />
    </div>
  );
}
