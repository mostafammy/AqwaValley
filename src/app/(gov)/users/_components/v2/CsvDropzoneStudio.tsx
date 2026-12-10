"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { CheckCircle2, CloudUpload, Download, FileSpreadsheet, AlertCircle } from "lucide-react";
import Papa from "papaparse";
import { Badge } from "~/app/_components/UI/Badge";
import { Button } from "~/app/_components/UI/Button";
import { api } from "~/trpc/react";
import { parseProvisionCsvRows } from "../provisioning/csv-user-parser";
import {
  BULK_ERROR_LIMIT,
  BULK_PREVIEW_LIMIT,
  type BulkResultItem,
  type ProvisionInput,
} from "../provisioning/provision-schema";
import { generateSampleCsv, getRoleMeta } from "./users-v2-constants";

const BULK_STATUS_ARABIC: Record<string, { label: string; variant: "ok" | "warn" | "danger" }> = {
  created: { label: "تم الإنشاء", variant: "ok" },
  skipped: { label: "تم التخطي", variant: "warn" },
  failed: { label: "فشل", variant: "danger" },
};

export function CsvDropzoneStudio() {
  const ctx = api.useUtils();
  const bulkMutation = api.users.bulkProvision.useMutation({
    onSuccess: () => {
      void ctx.users.listAll.invalidate();
      void ctx.users.listInvitations.invalidate();
    },
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<ProvisionInput[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [results, setResults] = useState<BulkResultItem[] | null>(null);

  const processFile = (file: File) => {
    setFileName(file.name);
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

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleDownloadSample = () => {
    const csvContent = "\uFEFF" + generateSampleCsv();
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "aqwavalley-users-sample.csv";
    link.click();
    URL.revokeObjectURL(url);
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

  const createdCount = results?.filter((r) => r.status === "created").length ?? 0;
  const skippedCount = results?.filter((r) => r.status === "skipped").length ?? 0;
  const failedCount =
    results?.filter((r) => r.status !== "created" && r.status !== "skipped")
      .length ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border-card bg-bg/60 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet className="h-4 w-4 text-blue" />
          <span className="text-xs font-semibold text-text">
            تحتاج إلى نموذج جاهز؟
          </span>
        </div>
        <button
          type="button"
          onClick={handleDownloadSample}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-blue shadow-2xs ring-1 ring-border-card transition-colors hover:bg-blue-light"
        >
          <Download className="h-3.5 w-3.5" />
          تحميل ملف CSV تجريبي
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          isDragging
            ? "border-blue bg-blue-light/60"
            : "border-border-2 bg-bg/40 hover:border-blue/50 hover:bg-blue-light/20"
        }`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-blue shadow-xs ring-1 ring-black/5">
          <CloudUpload className="h-6 w-6" />
        </div>
        <p className="text-sm font-bold text-text">
          {fileName ? `تم اختيار: ${fileName}` : "اسحب ملف CSV وأفلته هنا، أو اضغط للاختيار"}
        </p>
        <p className="mt-1.5 text-[11px] text-muted" dir="ltr">
          Required: fullName, nationalId, email · Optional: roleType, phone, districtId, farmId
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="رفع ملف CSV للمستخدمين"
        />
      </div>

      {parseErrors.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-danger-bg p-4 text-danger-text">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>تم العثور على أخطاء في التحقق</span>
          </div>
          <ul className="list-disc space-y-1 pr-5 text-xs">
            {parseErrors.slice(0, BULK_ERROR_LIMIT).map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
            {parseErrors.length > BULK_ERROR_LIMIT && (
              <li>...و {parseErrors.length - BULK_ERROR_LIMIT} أخطاء أخرى</li>
            )}
          </ul>
        </div>
      )}

      {parsedData.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue/20 bg-blue-light p-3.5">
            <span className="text-xs font-bold text-info-text">
              {parsedData.length} سجل صالح جاهز للاستيراد وإرسال الدعوات
            </span>
            <Button
              size="sm"
              onClick={handleBulkSubmit}
              disabled={bulkMutation.isPending}
              loading={bulkMutation.isPending}
            >
              {bulkMutation.isPending ? "جاري التنفيذ..." : "تنفيذ الإضافة الجماعية"}
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border-card">
            <table className="w-full text-right text-xs">
              <thead className="bg-bg text-muted">
                <tr>
                  <th className="px-3 py-2.5 font-bold">الاسم</th>
                  <th className="px-3 py-2.5 font-bold">الرقم القومي</th>
                  <th className="px-3 py-2.5 font-bold">الصلاحية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {parsedData.slice(0, BULK_PREVIEW_LIMIT).map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2.5 font-semibold text-text">
                      {row.fullName}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-muted" dir="ltr">
                      {row.nationalId}
                    </td>
                    <td className="px-3 py-2.5 text-muted">
                      {getRoleMeta(row.roleType).label}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsedData.length > BULK_PREVIEW_LIMIT && (
              <div className="border-t border-border bg-bg/60 px-3 py-2 text-center text-[11px] font-semibold text-muted">
                عرض أول {BULK_PREVIEW_LIMIT} صفوف من أصل {parsedData.length}
              </div>
            )}
          </div>
        </div>
      )}

      {results && (
        <div className="space-y-3 rounded-xl border border-border-card bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-text">
              <CheckCircle2 className="h-4 w-4 text-teal" />
              <span>تقرير التنفيذ الدفعي</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <Badge variant="ok">تم الإنشاء: {createdCount}</Badge>
              {skippedCount > 0 && (
                <Badge variant="warn">تم التخطي: {skippedCount}</Badge>
              )}
              {failedCount > 0 && (
                <Badge variant="danger">فشل: {failedCount}</Badge>
              )}
            </div>
          </div>

          <ul className="max-h-60 divide-y divide-border overflow-y-auto">
            {results.map((res, idx) => {
              const statusMeta = BULK_STATUS_ARABIC[res.status] ?? {
                label: res.status,
                variant: "danger" as const,
              };
              return (
                <li key={idx} className="py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-text" dir="ltr">
                      {res.nationalId}
                    </span>
                    <Badge variant={statusMeta.variant} dot>
                      {statusMeta.label}
                    </Badge>
                  </div>
                  {"reason" in res && res.reason && (
                    <p className="mt-1 text-[11px] text-muted">{res.reason}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
