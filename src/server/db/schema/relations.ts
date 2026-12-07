import { relations } from "drizzle-orm";
import { account, role, session, user, userProfile, userRoleAssignment, verification } from "./auth";
import { district, farm, farmWell, well, wellStatusHistory } from "./core";
import { cropHistory, cropProfile, cropTypeLookup, growthStageLookup } from "./crops";
import {
  aquiferExternalReferenceObservation,
  aquiferForecastRun,
  aquiferLinearRegressionModel,
  aquiferModelReferenceObservationLink,
  aquiferRiskFlag,
} from "./forecast";
import { irrigationRecommendation } from "./irrigation";
import { districtPeriodConsumptionSnapshot, farmPeriodConsumptionSnapshot, quotaBreachEvent, quotaOverride } from "./quotas";
import { alertRule, alerts, apiKey, latestSensorState, sensorData, sensors } from "./telemetry";

export const userRelations = relations(user, ({ many }) => ({
  accounts: many(account),
  sessions: many(session),
  profile: many(userProfile),
  roleAssignments: many(userRoleAssignment),
  ownedFarms: many(farm, { relationName: "owner" }),
  operatedFarms: many(farm, { relationName: "farmer" }),
  statusHistoryRecords: many(wellStatusHistory),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const verificationRelations = relations(verification, ({}) => ({}));

export const userProfileRelations = relations(userProfile, ({ one }) => ({
  user: one(user, {
    fields: [userProfile.userId],
    references: [user.id],
  }),
  district: one(district, {
    fields: [userProfile.districtId],
    references: [district.id],
  }),
}));

export const roleRelations = relations(role, ({ many }) => ({
  userAssignments: many(userRoleAssignment),
}));

export const userRoleAssignmentRelations = relations(
  userRoleAssignment,
  ({ one }) => ({
    user: one(user, {
      fields: [userRoleAssignment.userId],
      references: [user.id],
    }),
    role: one(role, {
      fields: [userRoleAssignment.roleId],
      references: [role.id],
    }),
    assignedByUser: one(user, {
      fields: [userRoleAssignment.assignedBy],
      references: [user.id],
    }),
  }),
);

export const districtRelations = relations(district, ({ many }) => ({
  wells: many(well),
  farms: many(farm),
  userProfiles: many(userProfile),
  farmSnapshots: many(farmPeriodConsumptionSnapshot),
  districtSnapshots: many(districtPeriodConsumptionSnapshot),
  quotaBreachEvents: many(quotaBreachEvent),
  quotaOverrides: many(quotaOverride),
  externalReferenceObservations: many(aquiferExternalReferenceObservation),
}));

export const wellRelations = relations(well, ({ one, many }) => ({
  district: one(district, {
    fields: [well.districtId],
    references: [district.id],
  }),
  statusHistory: many(wellStatusHistory),
  farmWells: many(farmWell),
  sensors: many(sensors),
  alertRules: many(alertRule),
  alerts: many(alerts),
  latestSensorStates: many(latestSensorState),
  apiKeys: many(apiKey),
  externalReferenceObservations: many(aquiferExternalReferenceObservation),
}));

export const sensorsRelations = relations(sensors, ({ one, many }) => ({
  well: one(well, {
    fields: [sensors.wellId],
    references: [well.id],
  }),
  sensorData: many(sensorData),
  alerts: many(alerts),
  latestState: one(latestSensorState, {
    fields: [sensors.id],
    references: [latestSensorState.sensorId],
  }),
}));

export const sensorDataRelations = relations(sensorData, ({ one }) => ({
  sensor: one(sensors, {
    fields: [sensorData.sensorId],
    references: [sensors.id],
  }),
}));

export const alertsRelations = relations(alerts, ({ one }) => ({
  sensor: one(sensors, {
    fields: [alerts.sensorId],
    references: [sensors.id],
  }),
  well: one(well, {
    fields: [alerts.wellId],
    references: [well.id],
  }),
  alertRule: one(alertRule, {
    fields: [alerts.alertRuleId],
    references: [alertRule.id],
  }),
  acknowledgedByUser: one(user, {
    fields: [alerts.acknowledgedByUserId],
    references: [user.id],
  }),
}));

export const wellStatusHistoryRelations = relations(
  wellStatusHistory,
  ({ one }) => ({
    well: one(well, {
      fields: [wellStatusHistory.wellId],
      references: [well.id],
    }),
    changedByUser: one(user, {
      fields: [wellStatusHistory.changedBy],
      references: [user.id],
    }),
  }),
);

export const farmRelations = relations(farm, ({ one, many }) => ({
  owner: one(user, {
    fields: [farm.ownerId],
    references: [user.id],
    relationName: "owner",
  }),
  farmer: one(user, {
    fields: [farm.farmerUserId],
    references: [user.id],
    relationName: "farmer",
  }),
  district: one(district, {
    fields: [farm.districtId],
    references: [district.id],
  }),
  wells: many(farmWell),
  cropProfile: many(cropProfile),
  cropHistory: many(cropHistory),
  quotaSnapshots: many(farmPeriodConsumptionSnapshot),
  quotaBreachEvents: many(quotaBreachEvent),
  quotaOverrides: many(quotaOverride),
  irrigationRecommendations: many(irrigationRecommendation),
}));

export const farmWellRelations = relations(farmWell, ({ one }) => ({
  farm: one(farm, {
    fields: [farmWell.farmId],
    references: [farm.id],
  }),
  well: one(well, {
    fields: [farmWell.wellId],
    references: [well.id],
  }),
}));

export const cropTypeLookupRelations = relations(cropTypeLookup, ({}) => ({}));

export const growthStageLookupRelations = relations(
  growthStageLookup,
  ({}) => ({}),
);

export const cropProfileRelations = relations(cropProfile, ({ one }) => ({
  farm: one(farm, {
    fields: [cropProfile.farmId],
    references: [farm.id],
  }),
}));

export const cropHistoryRelations = relations(cropHistory, ({ one }) => ({
  farm: one(farm, {
    fields: [cropHistory.farmId],
    references: [farm.id],
  }),
}));

export const alertRuleRelations = relations(alertRule, ({ one, many }) => ({
  well: one(well, {
    fields: [alertRule.wellId],
    references: [well.id],
  }),
  createdByUser: one(user, {
    fields: [alertRule.createdByUserId],
    references: [user.id],
  }),
  alerts: many(alerts),
}));

export const latestSensorStateRelations = relations(
  latestSensorState,
  ({ one }) => ({
    sensor: one(sensors, {
      fields: [latestSensorState.sensorId],
      references: [sensors.id],
    }),
    well: one(well, {
      fields: [latestSensorState.wellId],
      references: [well.id],
    }),
  }),
);

export const apiKeyRelations = relations(apiKey, ({ one }) => ({
  well: one(well, {
    fields: [apiKey.wellId],
    references: [well.id],
  }),
  createdByUser: one(user, {
    fields: [apiKey.createdByUserId],
    references: [user.id],
  }),
}));

export const farmPeriodConsumptionSnapshotRelations = relations(
  farmPeriodConsumptionSnapshot,
  ({ one }) => ({
    farm: one(farm, {
      fields: [farmPeriodConsumptionSnapshot.farmId],
      references: [farm.id],
    }),
    district: one(district, {
      fields: [farmPeriodConsumptionSnapshot.districtId],
      references: [district.id],
    }),
  }),
);

export const districtPeriodConsumptionSnapshotRelations = relations(
  districtPeriodConsumptionSnapshot,
  ({ one }) => ({
    district: one(district, {
      fields: [districtPeriodConsumptionSnapshot.districtId],
      references: [district.id],
    }),
  }),
);

export const quotaBreachEventRelations = relations(
  quotaBreachEvent,
  ({ one }) => ({
    farm: one(farm, {
      fields: [quotaBreachEvent.farmId],
      references: [farm.id],
    }),
    district: one(district, {
      fields: [quotaBreachEvent.districtId],
      references: [district.id],
    }),
    resolvedByUser: one(user, {
      fields: [quotaBreachEvent.resolvedByUserId],
      references: [user.id],
    }),
  }),
);

export const quotaOverrideRelations = relations(quotaOverride, ({ one }) => ({
  farm: one(farm, {
    fields: [quotaOverride.farmId],
    references: [farm.id],
  }),
  district: one(district, {
    fields: [quotaOverride.districtId],
    references: [district.id],
  }),
  approvedByUser: one(user, {
    fields: [quotaOverride.approvedByUserId],
    references: [user.id],
  }),
  revokedByUser: one(user, {
    fields: [quotaOverride.revokedByUserId],
    references: [user.id],
  }),
}));

export const irrigationRecommendationRelations = relations(
  irrigationRecommendation,
  ({ one }) => ({
    farm: one(farm, {
      fields: [irrigationRecommendation.farmId],
      references: [farm.id],
    }),
    requestedByUser: one(user, {
      fields: [irrigationRecommendation.requestedBy],
      references: [user.id],
    }),
  }),
);

export const aquiferForecastRunRelations = relations(
  aquiferForecastRun,
  ({ one, many }) => ({
    triggeredByUser: one(user, {
      fields: [aquiferForecastRun.triggeredBy],
      references: [user.id],
    }),
    riskFlags: many(aquiferRiskFlag),
  }),
);

export const aquiferLinearRegressionModelRelations = relations(
  aquiferLinearRegressionModel,
  ({ one, many }) => ({
    approvedByUser: one(user, {
      fields: [aquiferLinearRegressionModel.approvedBy],
      references: [user.id],
    }),
    riskFlags: many(aquiferRiskFlag),
    lineageLinks: many(aquiferModelReferenceObservationLink),
  }),
);

export const aquiferRiskFlagRelations = relations(
  aquiferRiskFlag,
  ({ one }) => ({
    run: one(aquiferForecastRun, {
      fields: [aquiferRiskFlag.runId],
      references: [aquiferForecastRun.id],
    }),
    model: one(aquiferLinearRegressionModel, {
      fields: [aquiferRiskFlag.modelVersionId],
      references: [aquiferLinearRegressionModel.id],
    }),
  }),
);

export const aquiferExternalReferenceObservationRelations = relations(
  aquiferExternalReferenceObservation,
  ({ one, many }) => ({
    district: one(district, {
      fields: [aquiferExternalReferenceObservation.districtId],
      references: [district.id],
    }),
    well: one(well, {
      fields: [aquiferExternalReferenceObservation.wellId],
      references: [well.id],
    }),
    lineageLinks: many(aquiferModelReferenceObservationLink),
  }),
);

export const aquiferModelReferenceObservationLinkRelations = relations(
  aquiferModelReferenceObservationLink,
  ({ one }) => ({
    model: one(aquiferLinearRegressionModel, {
      fields: [aquiferModelReferenceObservationLink.modelVersionId],
      references: [aquiferLinearRegressionModel.id],
    }),
    observation: one(aquiferExternalReferenceObservation, {
      fields: [aquiferModelReferenceObservationLink.observationId],
      references: [aquiferExternalReferenceObservation.id],
    }),
  }),
);
