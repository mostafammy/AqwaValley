"use client";

import { Badge } from "~/app/_components/UI/Badge";
import {
  STATE_BADGE_VARIANTS,
  STATE_COLORS,
  STATE_LABELS,
  type DistrictStats,
} from "./distribution-helpers";

interface DistributionDistrictDetailsProps {
  districts: readonly DistrictStats[];
}

export function DistributionDistrictDetails({
  districts,
}: DistributionDistrictDetailsProps) {
  return (
    <>
      <div className="block md:hidden">
        <div className="space-y-2">
          <h3 className="px-1 text-sm font-semibold">تفاصيل المراكز</h3>
          {districts.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-400 shadow-sm">
              لا توجد بيانات
            </div>
          ) : (
            districts.map((district) => {
              const remaining = Math.max(
                0,
                district.totalQuota - district.totalConsumption,
              );
              return (
                <div
                  key={district.id}
                  className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm"
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-gray-900">
                      {district.name}
                    </span>
                    <Badge variant={STATE_BADGE_VARIANTS[district.effectiveState]}>
                      {STATE_LABELS[district.effectiveState]}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-gray-50 px-2 py-1.5">
                      <div className="text-[9px] font-medium text-gray-500">
                        الحصة
                      </div>
                      <div className="text-xs font-bold text-gray-700 tabular-nums">
                        {district.totalQuota.toLocaleString("ar-EG")}
                      </div>
                    </div>
                    <div className="rounded-lg bg-gray-50 px-2 py-1.5">
                      <div className="text-[9px] font-medium text-gray-500">
                        الاستهلاك
                      </div>
                      <div className="text-xs font-bold text-blue-600 tabular-nums">
                        {district.totalConsumption.toLocaleString("ar-EG")}
                      </div>
                    </div>
                    <div className="rounded-lg bg-gray-50 px-2 py-1.5">
                      <div className="text-[9px] font-medium text-gray-500">
                        المتبقي
                      </div>
                      <div
                        className={`text-xs font-bold tabular-nums ${
                          remaining > 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {remaining.toLocaleString("ar-EG")}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(district.utilizationPct, 100)}%`,
                          backgroundColor: STATE_COLORS[district.effectiveState],
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-gray-500 tabular-nums">
                      {district.utilizationPct.toFixed(1)}%
                    </span>
                    <span className="text-[10px] text-gray-400">
                      · {district.wellCount} بئر
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:block">
        <div className="border-b border-gray-100 p-4">
          <h3 className="text-sm font-semibold">تفاصيل المراكز</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase">
                  المركز
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase">
                  الحصة (م³/شهر)
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase">
                  الاستهلاك
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase">
                  المتبقي
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase">
                  الاستغلال
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase">
                  الحالة
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium tracking-wider text-gray-500 uppercase">
                  الآبار
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {districts.map((district) => {
                const remaining = Math.max(
                  0,
                  district.totalQuota - district.totalConsumption,
                );
                return (
                  <tr
                    key={district.id}
                    className="transition-colors hover:bg-gray-50"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {district.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {district.totalQuota.toLocaleString("ar-EG")}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-blue-600">
                        {district.totalConsumption.toLocaleString("ar-EG")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-sm font-medium ${
                          remaining > 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {remaining.toLocaleString("ar-EG")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(district.utilizationPct, 100)}%`,
                              backgroundColor:
                                STATE_COLORS[district.effectiveState],
                            }}
                          />
                        </div>
                        <span className="text-xs text-gray-500">
                          {district.utilizationPct.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATE_BADGE_VARIANTS[district.effectiveState]}>
                        {STATE_LABELS[district.effectiveState]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {district.wellCount}
                    </td>
                  </tr>
                );
              })}
              {districts.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-400"
                  >
                    لا توجد بيانات
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
