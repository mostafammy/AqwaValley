"use client";

import { CloudUpload } from "lucide-react";
import Papa from "papaparse";
import { useState, type ChangeEvent } from "react";
import { Button } from "~/app/_components/UI/Button";
import { cn } from "~/lib/utils";
import { api } from "~/trpc/react";
import { parseProvisionCsvRows } from "./csv-user-parser";
import {
  BULK_ERROR_LIMIT,
  BULK_PREVIEW_LIMIT,
  BULK_STATUS_BADGE_CLASSES,
  DEFAULT_BULK_STATUS_BADGE_CLASS,
  type BulkResultItem,
  type ProvisionInput,
} from "./provision-schema";

export function BulkProvisionArea() {
  const bulkMutation = api.users.bulkProvision.useMutation();
  const [parsedData, setParsedData] = useState<ProvisionInput[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [results, setResults] = useState<BulkResultItem[] | null>(null);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result: Papa.ParseResult<Record<string, string>>) => {
        const { validRows, errors } = parseProvisionCsvRows(result.data);
        setParsedData(validRows);
        setParseErrors(errors);
        setResults(null);
      },
    });
  };

  const handleBulkSubmit = async () => {
    if (parsedData.length === 0) return;
    try {
      const res = await bulkMutation.mutateAsync({ users: parsedData });
      setResults(res);
      setParsedData([]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setParseErrors([msg || "فشل طلب الإضافة الجماعية"]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10">
        <CloudUpload className="mb-4 h-12 w-12 text-gray-400" strokeWidth={1.75} />
        <p className="mb-2 text-sm text-gray-600">
          قم برفع ملف CSV يحتوي على سجلات للمستخدمين.
        </p>
        <p className="mb-6 text-xs text-gray-500" dir="ltr">
          Headers required: fullName, nationalId, email (optional: roleType,
          phone, districtId, farmId)
        </p>
        <input
          type="file"
          accept=".csv"
          onChange={handleFileUpload}
          className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
        />
      </div>

      {parseErrors.length > 0 && (
        <div className="rounded-md bg-red-50 p-4 text-red-800">
          <h4 className="mb-2 text-sm font-semibold">
            تم العثور على أخطاء في التحقق
          </h4>
          <ul
            className="list-disc space-y-1 pr-5 text-sm"
            style={{ paddingRight: "1.25rem" }}
          >
            {parseErrors.slice(0, BULK_ERROR_LIMIT).map((e, idx) => (
              <li key={idx}>{e}</li>
            ))}
            {parseErrors.length > BULK_ERROR_LIMIT && (
              <li>...و {parseErrors.length - BULK_ERROR_LIMIT} أكثر</li>
            )}
          </ul>
        </div>
      )}

      {parsedData.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-md border border-blue-200 bg-blue-50 p-4">
            <span className="text-sm font-medium text-blue-800">
              {parsedData.length} سجلات صالحة جاهزة للتنفيذ.
            </span>
            <Button
              onClick={handleBulkSubmit}
              disabled={bulkMutation.isPending}
            >
              {bulkMutation.isPending
                ? "جاري الإرسال الدفعي..."
                : "تنفيذ الإضافة الجماعية"}
            </Button>
          </div>

          <div className="ring-opacity-5 overflow-hidden shadow ring-1 ring-black sm:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-3.5 pr-4 pl-3 text-right text-sm font-semibold text-gray-900">
                    الاسم
                  </th>
                  <th className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">
                    الرقم القومي
                  </th>
                  <th className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">
                    البريد الإلكتروني
                  </th>
                  <th className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">
                    الصلاحية
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {parsedData.slice(0, BULK_PREVIEW_LIMIT).map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-4 pr-4 pl-3 text-sm font-medium whitespace-nowrap text-gray-900">
                      {row.fullName}
                    </td>
                    <td className="px-3 py-4 text-sm whitespace-nowrap text-gray-500">
                      {row.nationalId}
                    </td>
                    <td className="px-3 py-4 text-sm whitespace-nowrap text-gray-500">
                      {row.email}
                    </td>
                    <td className="px-3 py-4 text-sm whitespace-nowrap text-gray-500 capitalize">
                      {row.roleType?.replace("_", " ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsedData.length > BULK_PREVIEW_LIMIT && (
              <div className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-center text-sm text-gray-500">
                عرض أول {BULK_PREVIEW_LIMIT} صفوف من أصل {parsedData.length}
              </div>
            )}
          </div>
        </div>
      )}

      {results && (
        <div className="mt-8 overflow-hidden rounded-lg border border-gray-200">
          <div className="flex items-center justify-between border-b bg-gray-100 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-800">
              تقرير التنفيذ
            </h3>
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
              مكتمل
            </span>
          </div>
          <ul className="max-h-96 divide-y divide-gray-200 overflow-y-auto">
            {results.map((res, i) => (
              <li key={i} className="flex flex-col p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-gray-800">
                    {res.nationalId}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-1 text-xs font-semibold",
                      BULK_STATUS_BADGE_CLASSES[res.status] ??
                        DEFAULT_BULK_STATUS_BADGE_CLASS,
                    )}
                  >
                    {(res.status ?? "").toUpperCase()}
                  </span>
                </div>
                {"reason" in res && res.reason && (
                  <p className="mt-2 text-xs text-gray-500">{res.reason}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
