"use client";

import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { cn } from "~/lib/utils";
import type { ConsumerSectorSlice } from "./types";

interface ConsumerSectorCardProps {
  slices: readonly ConsumerSectorSlice[];
}

export function ConsumerSectorCard({ slices }: ConsumerSectorCardProps) {
  const [hoveredSector, setHoveredSector] = useState<string | null>(null);

  const activeSlice = slices.find((s) => s.name === hoveredSector);
  const totalVol = slices.reduce((sum, s) => sum + s.volumeM3, 0);

  return (
    <div className="flex h-full flex-col justify-between rounded-[var(--radius-card)] border border-[var(--color-border-card)] bg-[var(--color-card)] p-4 shadow-[var(--shadow-card-resting)] sm:p-5">
      <div>
        <h2 className="text-sm font-bold text-[var(--color-text)] sm:text-base">
          توزيع الاستهلاك حسب القطاع
        </h2>
        <p className="text-xs text-[var(--color-muted)]">
          مرر المؤشر على أي قطاع لاستعراض الحجم الدقيق
        </p>
      </div>

      <div className="relative my-2 h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={[...slices]}
              dataKey="pct"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={3}
              startAngle={90}
              endAngle={-270}
              onMouseEnter={(_, idx) => {
                const item = slices[idx];
                if (item) setHoveredSector(item.name);
              }}
              onMouseLeave={() => setHoveredSector(null)}
            >
              {slices.map((slice) => {
                const isDimmed =
                  hoveredSector !== null && hoveredSector !== slice.name;
                return (
                  <Cell
                    key={slice.name}
                    fill={slice.color}
                    stroke="transparent"
                    opacity={isDimmed ? 0.35 : 1}
                    style={{ transition: "opacity 180ms ease" }}
                  />
                );
              })}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center interactive readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center tabular-nums">
          {activeSlice ? (
            <>
              <span className="text-xl font-extrabold text-[var(--color-text)]">
                {activeSlice.pct}%
              </span>
              <span className="text-[11px] font-semibold text-[var(--color-muted)]">
                {activeSlice.volumeM3.toLocaleString("ar-EG")} م³
              </span>
            </>
          ) : (
            <>
              <span className="text-lg font-extrabold text-[var(--color-text)]">
                {totalVol.toLocaleString("ar-EG")}
              </span>
              <span className="text-[11px] font-medium text-[var(--color-muted)]">
                م³ إجمالي
              </span>
            </>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        {slices.map((slice) => {
          const isActive = hoveredSector === slice.name;
          return (
            <div
              key={slice.name}
              onMouseEnter={() => setHoveredSector(slice.name)}
              onMouseLeave={() => setHoveredSector(null)}
              className={cn(
                "flex cursor-default items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors sm:text-sm",
                isActive ? "bg-slate-100" : "bg-slate-50/80 hover:bg-slate-100/70",
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-[var(--color-text)]">
                  {slice.label}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 tabular-nums">
                <span className="text-xs text-[var(--color-muted)]">
                  {slice.volumeM3.toLocaleString("ar-EG")} م³
                </span>
                <span className="font-bold text-[var(--color-text)]">
                  {slice.pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
