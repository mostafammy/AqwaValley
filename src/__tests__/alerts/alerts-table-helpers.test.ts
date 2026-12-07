import { describe, expect, it } from "vitest";

import {
  ackStatusToParam,
  computeTotalPages,
  formatAlertTimestamp,
} from "~/app/(gov)/alerts/_components/alerts-table-helpers";

describe("alerts-table-helpers", () => {
  it("maps ackStatus filter values to acknowledged query param", () => {
    expect(ackStatusToParam("all")).toBeUndefined();
    expect(ackStatusToParam("open")).toBe(false);
    expect(ackStatusToParam("acknowledged")).toBe(true);
  });

  it("computes totalPages with minimum of 1", () => {
    expect(computeTotalPages(undefined, 15)).toBe(1);
    expect(computeTotalPages(0, 15)).toBe(0);
    expect(computeTotalPages(31, 15)).toBe(3);
  });

  it("formats alert date and time strings", () => {
    const formatted = formatAlertTimestamp(new Date("2026-01-15T08:30:00.000Z"));
    expect(formatted.dateLabel.length).toBeGreaterThan(0);
    expect(formatted.timeLabel.length).toBeGreaterThan(0);
  });
});
