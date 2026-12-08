import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

type BadgeVariant = "ok" | "warn" | "danger" | "info" | "gray" | "navy" | "gold"
type WellStatus = "active" | "inactive" | "maintenance" | "offline" | "restricted"
type AlertSeverity = "critical" | "warning" | "info"
type AlertType = "threshold_breach" | "anomaly" | "sensor_offline"

const WELL_STATUS_TO_BADGE: Record<WellStatus, BadgeVariant> = {
  active: "ok",
  inactive: "gray",
  maintenance: "warn",
  offline: "danger",
  restricted: "gold",
}

const WELL_STATUS_TO_COLOR: Record<WellStatus, string> = {
  active: "#0D9E7E",
  inactive: "#94A3B8",
  maintenance: "#F59E0B",
  offline: "#D94040",
  restricted: "#7C3AED",
}

const WELL_STATUS_TO_LABEL: Record<WellStatus, string> = {
  active: "نشط",
  inactive: "غير نشط",
  maintenance: "صيانة",
  offline: "متوقف",
  restricted: "مقيد",
}

const ALERT_SEVERITY_TO_BADGE: Record<AlertSeverity, BadgeVariant> = {
  critical: "danger",
  warning: "warn",
  info: "info",
}

const ALERT_SEVERITY_TO_LABEL: Record<AlertSeverity, string> = {
  critical: "حرج",
  warning: "تحذير",
  info: "تنبيه",
}

const ALERT_TYPE_TO_LABEL: Record<AlertType, string> = {
  threshold_breach: "تجاوز الحد",
  anomaly: "شذوذ",
  sensor_offline: "تعطل الحساس",
}

export function wellStatusVariant(status: string): BadgeVariant {
  return WELL_STATUS_TO_BADGE[status as WellStatus] ?? "gray"
}

export function wellStatusColor(status: string): string {
  return WELL_STATUS_TO_COLOR[status as WellStatus] ?? "#94A3B8"
}

export function wellStatusLabel(status: string): string {
  return WELL_STATUS_TO_LABEL[status as WellStatus] ?? "غير معروف"
}

export function alertSeverityVariant(severity: string): BadgeVariant {
  return ALERT_SEVERITY_TO_BADGE[severity as AlertSeverity] ?? "gray"
}

export function alertSeverityLabel(severity: string): string {
  return ALERT_SEVERITY_TO_LABEL[severity as AlertSeverity] ?? "غير معروف"
}

export function alertTypeLabel(type: string): string {
  return ALERT_TYPE_TO_LABEL[type as AlertType] ?? "غير معروف"
}

type SensorTypeKey =
  | "water_level"
  | "pressure"
  | "flow_rate"
  | "temperature"
  | "humidity"

type AlertOperatorKey = "gt" | "lt" | "gte" | "lte" | "eq"

const SENSOR_METADATA: Record<
  SensorTypeKey,
  { label: string; unit: string; compactUnit?: boolean }
> = {
  water_level: { label: "منسوب المياه", unit: "متر" },
  pressure: { label: "الضغط", unit: "بار" },
  flow_rate: { label: "معدل التدفق", unit: "م³/ساعة" },
  temperature: { label: "درجة الحرارة", unit: "°م", compactUnit: true },
  humidity: { label: "الرطوبة", unit: "%", compactUnit: true },
}

const OPERATOR_TEMPLATES: Record<
  AlertOperatorKey,
  (label: string, valueText: string, thresholdText: string) => string
> = {
  gt: (label, valueText, thresholdText) =>
    `ارتفاع ${label} إلى ${valueText} (الحد الأقصى: ${thresholdText})`,
  gte: (label, valueText, thresholdText) =>
    `بلوغ ${label} ${valueText} (الحد الأقصى: ${thresholdText})`,
  lt: (label, valueText, thresholdText) =>
    `انخفاض ${label} إلى ${valueText} (الحد الأدنى: ${thresholdText})`,
  lte: (label, valueText, thresholdText) =>
    `بلوغ ${label} ${valueText} (الحد الأدنى: ${thresholdText})`,
  eq: (label, valueText, thresholdText) =>
    `وصول ${label} إلى ${valueText} (القيمة المحددة: ${thresholdText})`,
}

function formatSensorReadingValue(
  rawValue: number | string,
  sensorType: string,
): string {
  const meta = SENSOR_METADATA[sensorType as SensorTypeKey]
  const valueText = String(rawValue)
  if (!meta) return valueText
  return meta.compactUnit
    ? `${valueText}${meta.unit}`
    : `${valueText} ${meta.unit}`
}

/**
 * Formats a threshold-breach alert into natural Arabic text without exposing
 * internal rule UUIDs or raw operator codes.
 */
export function formatThresholdAlertMessage(params: {
  sensorType: string
  value: number | string
  operator: string
  threshold: number | string
}): string {
  const meta = SENSOR_METADATA[params.sensorType as SensorTypeKey]
  const label = meta?.label ?? params.sensorType.replace(/_/g, " ")
  const valueText = formatSensorReadingValue(params.value, params.sensorType)
  const thresholdText = formatSensorReadingValue(
    params.threshold,
    params.sensorType,
  )
  const formatter = OPERATOR_TEMPLATES[params.operator as AlertOperatorKey]
  if (!formatter) {
    return `${label}: ${valueText}`
  }
  return formatter(label, valueText, thresholdText)
}

const RAW_RULE_ALERT_PATTERN =
  /^([a-z_]+)\s+value\s+(-?\d+(?:\.\d+)?)\s+(gt|lt|gte|lte|eq)\s+(-?\d+(?:\.\d+)?)(?:\s*\(rule:\s*[^)]+\))?$/i

const TRAILING_RULE_ID_PATTERN = /\s*\(rule:\s*[^)]+\)/gi

/**
 * Converts persisted alert messages (including legacy rule-evaluation strings)
 * into clean, human-readable Arabic text for UI display.
 */
export function formatAlertMessage(message: string | null | undefined): string {
  if (!message) {
    return "لا توجد رسالة"
  }

  const trimmed = String(message).trim()
  if (!trimmed) {
    return "لا توجد رسالة"
  }

  const match = RAW_RULE_ALERT_PATTERN.exec(trimmed)
  if (match) {
    const [, sensorType, value, operator, threshold] = match
    if (sensorType && value && operator && threshold) {
      return formatThresholdAlertMessage({
        sensorType: sensorType.toLowerCase(),
        value,
        operator: operator.toLowerCase(),
        threshold,
      })
    }
  }

  const cleaned = trimmed.replace(TRAILING_RULE_ID_PATTERN, "").trim()
  return cleaned || "لا توجد رسالة"
}
