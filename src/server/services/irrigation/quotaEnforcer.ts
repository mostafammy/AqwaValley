import type { IrrigationPlan } from "./schemas";

function reduceZonesOverflow(
  scaledZones: IrrigationPlan["zones"],
  originalZones: IrrigationPlan["zones"],
  sortedIndexes: Array<{ index: number; original: number; scaled: number }>,
  initialOverflow: number,
  minPositiveLitres: number,
): number {
  let overflow = initialOverflow;

  for (const item of sortedIndexes) {
    if (overflow <= 0) break;

    const zone = scaledZones[item.index];
    if (!zone) continue;

    const current = zone.recommendedLitres;
    const minAllowed =
      minPositiveLitres > 0 && (originalZones[item.index]?.recommendedLitres ?? 0) > 0
        ? minPositiveLitres
        : 0;
    const reducible = Math.max(0, current - minAllowed);
    if (reducible === 0) continue;

    const reduceBy = Math.min(reducible, overflow);
    zone.recommendedLitres = current - reduceBy;
    overflow -= reduceBy;
  }

  return overflow;
}

/**
 * Enforces the farm's remaining quota on an AI-generated plan so total
 * scheduled water never exceeds `remainingLitres`.
 */
export function enforceQuotaOnPlan(
  plan: IrrigationPlan,
  remainingLitres: number,
): IrrigationPlan {
  const totalRequested = plan.zones.reduce(
    (sum, z) => sum + z.recommendedLitres,
    0,
  );

  if (totalRequested <= remainingLitres) {
    return plan;
  }

  const remainingQuota = Math.max(0, Math.floor(remainingLitres));
  const scaleFactor =
    totalRequested > 0 ? remainingQuota / totalRequested : 0;

  const scaledZones = plan.zones.map((z) => ({
    ...z,
    recommendedLitres:
      z.recommendedLitres > 0
        ? Math.max(1, Math.round(z.recommendedLitres * scaleFactor))
        : 0,
  }));

  let scaledTotal = scaledZones.reduce(
    (sum, z) => sum + z.recommendedLitres,
    0,
  );

  if (scaledTotal > remainingQuota) {
    const sortedIndexes = scaledZones
      .map((zone, index) => ({
        index,
        original: plan.zones[index]?.recommendedLitres ?? 0,
        scaled: zone.recommendedLitres,
      }))
      .sort((a, b) => b.scaled - a.scaled);

    let overflow = reduceZonesOverflow(
      scaledZones,
      plan.zones,
      sortedIndexes,
      scaledTotal - remainingQuota,
      1,
    );

    if (overflow > 0) {
      overflow = reduceZonesOverflow(
        scaledZones,
        plan.zones,
        sortedIndexes,
        overflow,
        0,
      );
    }

    scaledTotal = scaledZones.reduce(
      (sum, z) => sum + z.recommendedLitres,
      0,
    );
  }

  return {
    ...plan,
    quotaWarning: true,
    totalLitres: scaledTotal,
    zones: scaledZones,
  };
}
