import * as THREE from "three";

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function createBallLabelTexture(
  label: string,
  accent: string,
  mobile: boolean
): THREE.CanvasTexture {
  const w = mobile ? 512 : 640;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(8, 8, 16, 0.74)";
    const r = 28;
    ctx.beginPath();
    ctx.moveTo(r, 8);
    ctx.arcTo(w - 8, 8, w - 8, h - 8, r);
    ctx.arcTo(w - 8, h - 8, 8, h - 8, r);
    ctx.arcTo(8, h - 8, 8, 8, r);
    ctx.arcTo(8, 8, w - 8, 8, r);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.font = `600 ${mobile ? 44 : 52}px "Geist", sans-serif`;
    ctx.fillStyle = "#F5F3FF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label.toUpperCase(), w / 2, h / 2, w - 48);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

export function createRampTexture(): THREE.CanvasTexture {
  const canvas = makeCanvas(256, 64);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "#2A2245");
    grad.addColorStop(1, "#141122");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = "#8B5CF6";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);
    ctx.fillStyle = "rgba(167, 139, 250, 0.16)";
    ctx.fillRect(8, 8, 240, 6);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createFragmentTexture(): THREE.CanvasTexture {
  const canvas = makeCanvas(64, 64);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 64, 64);
    grad.addColorStop(0, "#A78BFA");
    grad.addColorStop(1, "#5B3FA8");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = "#F5F3FF";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 60, 60);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
