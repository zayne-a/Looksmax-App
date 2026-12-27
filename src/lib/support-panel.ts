export interface SupportPanelSize {
  width: number;
  height: number;
}

export const SUPPORT_PANEL_DEFAULT: SupportPanelSize = { width: 400, height: 600 };
export const SUPPORT_PANEL_MIN: SupportPanelSize = { width: 320, height: 420 };
export const SUPPORT_PANEL_MAX: SupportPanelSize = { width: 720, height: 860 };
export const SUPPORT_PANEL_STORAGE_KEY = "mewmax:max-panel-size:v1";

const clampAxis = (value: number, min: number, max: number) =>
  Math.round(Math.min(Math.max(value, Math.min(min, max)), max));

export function clampSupportPanelSize(
  size: SupportPanelSize,
  viewport: { width: number; height: number },
): SupportPanelSize {
  const maxWidth = Math.max(240, Math.min(SUPPORT_PANEL_MAX.width, viewport.width - 32));
  const maxHeight = Math.max(320, Math.min(SUPPORT_PANEL_MAX.height, viewport.height - 32));
  return {
    width: clampAxis(size.width, SUPPORT_PANEL_MIN.width, maxWidth),
    height: clampAxis(size.height, SUPPORT_PANEL_MIN.height, maxHeight),
  };
}

export function parseSupportPanelSize(raw: string | null): SupportPanelSize | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SupportPanelSize>;
    if (
      typeof parsed.width !== "number" ||
      typeof parsed.height !== "number" ||
      !Number.isFinite(parsed.width) ||
      !Number.isFinite(parsed.height)
    ) {
      return null;
    }
    return { width: parsed.width, height: parsed.height };
  } catch {
    return null;
  }
}
