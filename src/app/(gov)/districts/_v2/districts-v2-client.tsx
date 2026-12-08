"use client";

import type { DistrictWithWellsV2 } from "./types";

interface DistrictsV2ClientProps {
  districts: DistrictWithWellsV2[];
}

export function DistrictsV2Client({ districts }: DistrictsV2ClientProps) {
  return (
    <div data-testid="districts-v2-root" className="space-y-4">
      <p className="text-sm text-[var(--color-muted)]">
        {districts.length} مراكز
      </p>
    </div>
  );
}
