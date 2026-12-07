"use client";

import { useState } from "react";
import { useAutoDismissTimer } from "~/lib/hooks";
import { api } from "~/trpc/react";
import { DOWNLOAD_COOLDOWN_MS, formatShortJobId } from "./report-metadata";

function triggerFileDownload(url: string, filename: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function useDeleteReportJob(options?: { onSuccess?: () => void }) {
  const utils = api.useUtils();

  return api.reports.deleteJob.useMutation({
    onSuccess: () => {
      void utils.reports.listJobs.invalidate();
      options?.onSuccess?.();
    },
    onError: (err) => {
      alert("فشل حذف التقرير: " + err.message);
    },
  });
}

export function useArtifactDownload() {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { schedule } = useAutoDismissTimer();
  const utils = api.useUtils();

  const downloadArtifact = async (artifactId: string, format: string) => {
    if (downloadingId !== null) return;
    setDownloadingId(artifactId);

    try {
      const result = await utils.reports.getDownloadLink.fetch({
        reportArtifactId: artifactId,
      });
      if (!result.signedUrl) {
        throw new Error("No signed URL returned");
      }
      triggerFileDownload(
        result.signedUrl,
        `report-${formatShortJobId(artifactId)}.${format}`,
      );
    } catch (err) {
      console.error("Download failed", err);
      alert(
        "فشل تحميل التقرير: " +
          (err instanceof Error ? err.message : String(err)),
      );
    } finally {
      schedule(() => setDownloadingId(null), DOWNLOAD_COOLDOWN_MS);
    }
  };

  return { downloadingId, downloadArtifact };
}
