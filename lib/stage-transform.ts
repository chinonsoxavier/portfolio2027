import { STAGE_CONFIG } from "@/content/design";

export interface StageTransform {
  width: number;
  height: number;
  zoom: number;
  camOffsetCssY: number;
}

/** The stage is a virtual canvas the physics world is laid out on. Desktop
 *  keeps the full 1000px stage; mobile crops to a narrower one so the
 *  spheres still read at a sane size. */
export function stageWidthFor(mobile: boolean): number {
  return mobile ? 640 : STAGE_CONFIG.stageWidth;
}

export function computeStageTransform(
  width: number,
  height: number,
  mobile: boolean
): StageTransform {
  const topInset = mobile ? 72 : 64;
  const bottomInset = mobile ? 96 : 76;
  const available = Math.max(240, height - topInset - bottomInset);
  const padX = mobile ? 1.02 : 1.04;
  const padY = mobile ? 1.06 : 1.06;
  const stageW = stageWidthFor(mobile);
  const zoom = Math.min(
    width / (stageW * padX),
    available / (STAGE_CONFIG.stageHeight * padY)
  );
  const camOffsetCssY = (topInset - bottomInset) / 2;
  return { width, height, zoom, camOffsetCssY };
}

export function cssToStage(
  worldX: number,
  worldY: number,
  transform: StageTransform
): { x: number; y: number } {
  return {
    x: worldX / transform.zoom,
    y: (worldY + transform.camOffsetCssY) / transform.zoom,
  };
}

/** Inverse mapping — stage px back to CSS px relative to the viewport center. */
export function stageToCss(
  stageX: number,
  stageY: number,
  transform: StageTransform
): { x: number; y: number } {
  return {
    x: stageX * transform.zoom,
    y: stageY * transform.zoom - transform.camOffsetCssY,
  };
}
