"use client";

import { Badge } from "~/app/_components/UI/Badge";
import {
  getScenarioBadgeVariant,
  type ForecastScenario,
} from "./forecast-helpers";

interface ForecastScenariosTableProps {
  scenarios: readonly ForecastScenario[];
}

export function ForecastScenariosTable({
  scenarios,
}: ForecastScenariosTableProps) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-100 p-3 sm:p-4">
        <h3 className="text-sm font-semibold break-words">تفاصيل السيناريوهات</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-right" dir="rtl">
          <thead className="border-b border-gray-100 bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-xs font-semibold text-gray-500 uppercase sm:px-6 sm:py-4">
                السيناريو
              </th>
              <th className="px-3 py-3 text-xs font-semibold text-gray-500 uppercase sm:px-6 sm:py-4">
                الوصف
              </th>
              <th className="px-3 py-3 text-xs font-semibold text-gray-500 uppercase sm:px-6 sm:py-4">
                تأثير الاستهلاك
              </th>
              <th className="px-3 py-3 text-xs font-semibold text-gray-500 uppercase sm:px-6 sm:py-4">
                المنسوب المتوقع (سنة)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {scenarios.map((scenario) => (
              <tr
                key={scenario.id}
                className="transition-colors hover:bg-gray-50"
              >
                <td className="px-3 py-3 text-sm font-medium text-gray-900 break-words sm:px-6 sm:py-4">
                  {scenario.name}
                </td>
                <td className="px-3 py-3 text-xs text-gray-600 break-words sm:px-6 sm:py-4 sm:text-sm">
                  {scenario.description}
                </td>
                <td className="px-3 py-3 sm:px-6 sm:py-4">
                  <Badge
                    variant={getScenarioBadgeVariant(
                      scenario.impactOnDepletionPct,
                    )}
                  >
                    {scenario.impactOnDepletionPct > 0 ? "+" : ""}
                    {scenario.impactOnDepletionPct}%
                  </Badge>
                </td>
                <td className="px-3 py-3 text-sm font-semibold whitespace-nowrap text-blue-600 sm:px-6 sm:py-4">
                  {scenario.predictedLevelAfter12m} م
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
