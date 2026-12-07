import { describe, expect, it } from "vitest";

import {
  computeDropdownPosition,
  positionToStyle,
} from "~/app/_components/layouts/notification-dropdown-positioning";

describe("notification-dropdown-positioning", () => {
  it("centers dropdown with 12px margins on mobile (<768px)", () => {
    const pos = computeDropdownPosition(
      { right: 100, bottom: 56 },
      375,
    );
    expect(pos).toEqual({ top: 72, left: 12, right: 12 });
    expect(positionToStyle(pos)).toEqual({ top: 72, left: 12, right: 12 });
  });

  it("anchors to bell on desktop and clamps right offset within viewport", () => {
    const clamped = computeDropdownPosition(
      { right: 10, bottom: 60 },
      1200,
    );
    expect(clamped).toEqual({ top: 68, right: 868, left: undefined });

    const normal = computeDropdownPosition(
      { right: 1100, bottom: 60 },
      1200,
    );
    expect(normal).toEqual({ top: 68, right: 100, left: undefined });
  });

  it("returns default mobile-safe fallback style when position is null", () => {
    expect(positionToStyle(null)).toEqual({ top: 72, left: 12, right: 12 });
  });
});
