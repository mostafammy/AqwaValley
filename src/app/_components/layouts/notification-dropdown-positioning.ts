import type { CSSProperties } from "react";

export interface DropdownPosition {
  top: number;
  right?: number;
  left?: number;
}

const MOBILE_BREAKPOINT_PX = 768;
const DROPDOWN_WIDTH_PX = 320;
const EDGE_MARGIN_PX = 12;
const ANCHOR_GAP_PX = 8;
const MOBILE_TOP_PX = 72;

export function computeDropdownPosition(
  anchorRect: { right: number; bottom: number },
  viewportWidth: number,
): DropdownPosition {
  if (viewportWidth < MOBILE_BREAKPOINT_PX) {
    return {
      top: MOBILE_TOP_PX,
      left: EDGE_MARGIN_PX,
      right: EDGE_MARGIN_PX,
    };
  }

  const desiredRight = viewportWidth - anchorRect.right;
  const maxRight = viewportWidth - DROPDOWN_WIDTH_PX - EDGE_MARGIN_PX;
  const right = Math.max(EDGE_MARGIN_PX, Math.min(desiredRight, maxRight));

  return {
    top: anchorRect.bottom + ANCHOR_GAP_PX,
    right,
    left: undefined,
  };
}

export function positionToStyle(
  position: DropdownPosition | null,
): CSSProperties {
  if (!position) {
    return { top: MOBILE_TOP_PX, left: EDGE_MARGIN_PX, right: EDGE_MARGIN_PX };
  }

  return {
    top: position.top,
    ...(position.left !== undefined ? { left: position.left } : {}),
    ...(position.right !== undefined ? { right: position.right } : {}),
  };
}
