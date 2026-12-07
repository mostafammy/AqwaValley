"use client";

import { Droplets, Zap } from "lucide-react";
import Link from "next/link";

export function IrrigateEmptyState({ farmName }: { farmName: string }) {
  return (
    <div className="space-y-5 px-3 sm:px-5 md:space-y-6 md:px-6" dir="rtl">
      <div>
        <h1 className="text-navy text-2xl font-bold sm:text-3xl">تشغيل الري</h1>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          مراقبة مباشرة للأنابيب والصمامات في {farmName}
        </p>
      </div>
      <div className="flex min-h-80 flex-col items-center justify-center rounded-3xl border border-slate-100 bg-white p-6 text-center sm:p-10 md:p-12">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 sm:mb-6">
          <Droplets className="h-9 w-9 text-slate-400" />
        </div>
        <h3 className="text-navy mb-3 text-lg font-semibold sm:text-xl">
          لا توجد خطة ري معتمدة
        </h3>
        <p className="mb-7 max-w-sm text-sm text-slate-500 sm:mb-8 sm:text-base">
          يجب توليد واعتماد خطة ري من صفحة الذكاء الاصطناعي أولاً
        </p>
        <Link
          href="/farm/ai-plan"
          className="btn btn-primary flex items-center gap-2 rounded-3xl px-6 py-3 text-sm font-semibold sm:px-8 sm:text-base"
        >
          <Zap className="h-4 w-4" />
          توليد خطة ري
        </Link>
      </div>
    </div>
  );
}
