export interface StageTransform {
  width: number;
  height: number;
  zoom: number;
  camOffsetCssY: number;
}

export const STAGE_WIDTH = 1000;
export const STAGE_HEIGHT = 740;

export function computeStageTransform(
  width: number,
  height: number,
  mobile: boolean
): StageTransform {
  const topInset = mobile ? 72 : 64;
  const bottomInset = mobile ? 88 : 72;
  const available = Math.max(240, height - topInset - bottomInset);
  const padX = mobile ? 1.02 : 1.04;
  const padY = mobile ? 1.04 : 1.06;
  const zoom = Math.min(
    width / (STAGE_WIDTH * padX),
    available / (STAGE_HEIGHT * padY)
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
