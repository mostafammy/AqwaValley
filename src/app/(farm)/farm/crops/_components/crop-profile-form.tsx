"use client";

import { memo, useMemo, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Calendar, Droplets, Leaf, Sprout, Target } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  formatDateLocal,
  type CropType,
  type GrowthStage,
} from "~/lib/crop-profile";
import { tapFeedback } from "~/lib/motion";
import { buildCropProfileViewModel } from "./crop-profile-view-model";
import { SystemInfoCard } from "./SystemInfoCard";

type CropProfile = {
  id: string;
  cropType: CropType;
  growthStage: GrowthStage;
  targetSoilMoisturePct: string | null;
  plantedDate: Date | null;
  expectedHarvestDate: Date | null;
};

type CropTypeEntity = {
  type: string;
  displayName: string;
};

type GrowthStageEntity = {
  stage: string;
  displayName: string;
  description: string | null;
  estDurationDays: number | null;
};

export type LiveSoilSnapshot = {
  currentMoisturePct: number | null;
  wellCount: number;
  lastUpdatedAt: Date | null;
};

interface CropProfileFormProps {
  profile: CropProfile | null;
  farmId: string;
  updateAction: (
    data: FormData,
  ) => Promise<{ success: boolean; error?: string }>;
  cropTypes: CropTypeEntity[];
  growthStages: GrowthStageEntity[];
  liveSoil: LiveSoilSnapshot;
}

function CropProfileFormImpl({
  profile,
  farmId,
  updateAction,
  cropTypes,
  growthStages,
  liveSoil,
}: CropProfileFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const initialCrop = (profile?.cropType ??
    cropTypes[0]?.type ??
    "wheat") as CropType;
  const initialStage = (profile?.growthStage ??
    growthStages[0]?.stage ??
    "vegetative") as GrowthStage;

  const [cropType, setCropType] = useState<CropType>(initialCrop);
  const [growthStage, setGrowthStage] = useState<GrowthStage>(initialStage);
  const [plantedDate, setPlantedDate] = useState<string>(
    profile?.plantedDate ? formatDateLocal(new Date(profile.plantedDate)) : "",
  );

  const {
    targetMoisture,
    expectedHarvestDate,
    daysUntilHarvest,
    moistureStatus,
  } = useMemo(
    () =>
      buildCropProfileViewModel({
        cropType,
        growthStage,
        plantedDate,
        growthStages,
        currentMoisturePct: liveSoil.currentMoisturePct,
      }),
    [cropType, growthStage, plantedDate, growthStages, liveSoil.currentMoisturePct],
  );

  const handleSubmit = () => {
    setError(null);
    setSuccess(false);

    if (!plantedDate) {
      setError("يرجى إدخال تاريخ الزراعة");
      return;
    }

    const formData = new FormData();
    formData.append("farmId", farmId);
    formData.append("cropType", cropType);
    formData.append("growthStage", growthStage);
    formData.append("plantedDate", plantedDate);

    startTransition(async () => {
      try {
        const result = await updateAction(formData);
        if (result.success) {
          setSuccess(true);
          router.refresh();
        } else {
          setError(result.error ?? "حدث خطأ ما");
        }
      } catch {
        setError("حدث خطأ ما");
      }
    });
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-teal-50">
            <Sprout className="h-5 w-5 text-teal-600" />
          </div>
          <div>
            <h3 className="text-navy text-base font-semibold">
              بيانات المحصول القابلة للتعديل
            </h3>
            <p className="text-xs text-slate-500">
              أدخل بيانات المحصول الأساسية — الباقي يُحسب تلقائياً
            </p>
          </div>
        </div>

        <div className="space-y-6 md:space-y-8">
          <fieldset>
            <legend className="mb-3 block text-xs font-semibold text-slate-500">
              نوع المحصول
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2 md:grid-cols-4">
              {cropTypes.map((opt) => (
                <motion.button
                  whileTap={tapFeedback}
                  key={opt.type}
                  type="button"
                  onClick={() => setCropType(opt.type as CropType)}
                  className={`min-w-0 rounded-2xl border px-3 py-3 text-sm font-medium break-words transition-all sm:px-4 ${
                    cropType === opt.type
                      ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {opt.displayName}
                </motion.button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-3 block text-xs font-semibold text-slate-500">
              مرحلة النمو الحالية
            </legend>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2">
              {growthStages.map((opt) => (
                <motion.button
                  whileTap={tapFeedback}
                  key={opt.stage}
                  type="button"
                  onClick={() => setGrowthStage(opt.stage as GrowthStage)}
                  className={`min-w-0 rounded-2xl border px-3 py-3 text-right text-sm font-medium break-words transition-all sm:px-4 ${
                    growthStage === opt.stage
                      ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <div className="font-medium">{opt.displayName}</div>
                  {opt.description && (
                    <div
                      className={`mt-0.5 text-[11px] leading-snug sm:text-xs ${growthStage === opt.stage ? "text-blue-100" : "text-slate-400"}`}
                    >
                      {opt.description}
                    </div>
                  )}
                </motion.button>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-500">
              تاريخ الزراعة
            </label>
            <div className="relative w-full sm:max-w-sm">
              <Calendar className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={plantedDate}
                onChange={(e) => setPlantedDate(e.target.value)}
                className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white py-3 pr-4 pl-10 text-sm focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-700">
              تم حفظ بروفايل المحصول بنجاح
            </div>
          )}

          <motion.button
            whileTap={tapFeedback}
            type="button"
            onClick={handleSubmit}
            disabled={isPending || !plantedDate}
            className="flex w-full items-center justify-center gap-2 rounded-3xl bg-teal-600 py-4 text-base font-semibold text-white transition-all hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Leaf className="h-5 w-5" />
            {isPending ? "جاري الحفظ..." : "حفظ البروفايل"}
          </motion.button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SystemInfoCard
          icon={<Calendar className="h-5 w-5 text-blue-600" />}
          iconBg="bg-blue-50"
          label="موعد الحصاد المتوقع"
          hint="يُحسب من تاريخ الزراعة + المدة المتبقية للمراحل"
          loading={false}
        >
          <div className="text-2xl font-semibold text-slate-800 tabular-nums">
            {expectedHarvestDate
              ? expectedHarvestDate.toLocaleDateString("ar-EG", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "—"}
          </div>
          {daysUntilHarvest !== null && (
            <div className="mt-1 text-xs text-slate-500">
              بعد {daysUntilHarvest} يوماً من الزراعة
            </div>
          )}
        </SystemInfoCard>

        <SystemInfoCard
          icon={<Droplets className="h-5 w-5 text-cyan-600" />}
          iconBg="bg-cyan-50"
          label="نسبة الرطوبة الحالية للتربة"
          hint={
            liveSoil.currentMoisturePct === null
              ? "لا توجد قراءات حية من المستشعرات"
              : `من ${liveSoil.wellCount} مستشعر${
                  liveSoil.wellCount === 1 ? "" : "ات"
                } · ${liveSoil.lastUpdatedAt?.toLocaleTimeString("ar-EG", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
          }
          loading={false}
          tone={moistureStatus.cardTone}
          statusBadge={moistureStatus.label}
        >
          <div className="text-2xl font-semibold text-slate-800 tabular-nums">
            {liveSoil.currentMoisturePct !== null
              ? `${liveSoil.currentMoisturePct.toFixed(0)}%`
              : "—"}
          </div>
        </SystemInfoCard>

        <SystemInfoCard
          icon={<Target className="h-5 w-5 text-emerald-600" />}
          iconBg="bg-emerald-50"
          label="نسبة الرطوبة المراد الوصول إليها"
          hint={`المدى المثالي: ${targetMoisture.range[0]}–${targetMoisture.range[1]}%`}
          loading={false}
        >
          <div className="text-2xl font-semibold text-slate-800 tabular-nums">
            {targetMoisture.target}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100">
            <div
              className="h-1.5 rounded-full bg-emerald-500 transition-all"
              style={{
                width: `${Math.min(100, (targetMoisture.target / 100) * 100)}%`,
              }}
            />
          </div>
        </SystemInfoCard>
      </div>
    </div>
  );
}

export const CropProfileForm = memo(CropProfileFormImpl);
