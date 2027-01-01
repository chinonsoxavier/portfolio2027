export interface HeroPiece {
  id: string;
  unit: "heading" | "intro" | "block";
  style: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  font: string;
  letterSpacing: string;
  lineHeight: number;
  color: string;
  background: string;
  borderColor: string;
  borderRadius: number;
  borderWidth: number;
  textAlign: string;
}

export interface HeroMeasurement {
  viewportWidth: number;
  viewportHeight: number;
  pieces: HeroPiece[];
}

const raf = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

function toWorldRect(rect: DOMRect, vw: number, vh: number) {
  return {
    x: rect.left + rect.width / 2 - vw / 2,
    y: vh / 2 - (rect.top + rect.height / 2),
    width: rect.width,
    height: rect.height,
  };
}

export async function measureHero(maxPieces: number): Promise<HeroMeasurement> {
  if (typeof document !== "undefined" && document.fonts) {
    const sample = document.querySelector("h1") ?? document.body;
    const family = getComputedStyle(sample).fontFamily;
    await Promise.all(
      [400, 600, 700].map((weight) =>
        document.fonts.load(`${weight} 32px ${family}`).catch(() => undefined)
      )
    );
    await document.fonts.ready;
  }
  await raf();
  await raf();

  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = window.innerHeight;
  const hero = document.getElementById("hero");
  if (!hero) return { viewportWidth: vw, viewportHeight: vh, pieces: [] };

  const nodes = Array.from(hero.querySelectorAll<HTMLElement>("[data-hero-unit]"));
  const heading: HeroPiece[] = [];
  const blocks: HeroPiece[] = [];
  const intro: HeroPiece[] = [];

  for (const [i, el] of nodes.entries()) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) {
      continue;
    }
    const unit = el.dataset.heroUnit as HeroPiece["unit"];
    const world = toWorldRect(rect, vw, vh);
    const piece: HeroPiece = {
      id: `${unit}-${i}`,
      unit,
      style: el.dataset.heroStyle ?? "",
      text: (el.textContent ?? "").trim(),
      ...world,
      font: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,
      letterSpacing: cs.letterSpacing,
      lineHeight: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2,
      color: cs.color,
      background: cs.backgroundColor,
      borderColor: cs.borderColor,
      borderRadius: parseFloat(cs.borderTopLeftRadius) || 0,
      borderWidth: parseFloat(cs.borderTopWidth) || 0,
      textAlign: cs.textAlign,
    };
    if (unit === "heading") heading.push(piece);
    else if (unit === "block") blocks.push(piece);
    else intro.push(piece);
  }

  const required = [...heading, ...blocks];
  const introBudget = Math.max(0, maxPieces - required.length);
  const groupedIntro: HeroPiece[] = [];

  if (intro.length > 0 && introBudget > 0) {
    const groupCount = Math.min(introBudget, intro.length);
    for (let g = 0; g < groupCount; g++) {
      const start = Math.floor((g * intro.length) / groupCount);
      const end = Math.floor(((g + 1) * intro.length) / groupCount);
      const group = intro.slice(start, end);
      const minX = Math.min(...group.map((p) => p.x - p.width / 2));
      const maxX = Math.max(...group.map((p) => p.x + p.width / 2));
      const minY = Math.min(...group.map((p) => p.y - p.height / 2));
      const maxY = Math.max(...group.map((p) => p.y + p.height / 2));
      groupedIntro.push({
        ...group[0],
        id: `intro-group-${g}`,
        text: group.map((p) => p.text).join(" "),
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2,
        width: maxX - minX,
        height: maxY - minY,
        font: group[0].font,
        color: group[0].color,
      });
    }
  }

  return {
    viewportWidth: vw,
    viewportHeight: vh,
    pieces: [...required, ...groupedIntro].slice(0, maxPieces),
  };
}

function drawText(
  ctx: CanvasRenderingContext2D,
  piece: HeroPiece,
  cx: number,
  cy: number,
  maxWidth: number
) {
  ctx.font = piece.font;
  ctx.fillStyle = piece.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  if ("letterSpacing" in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      piece.letterSpacing === "normal" ? "0px" : piece.letterSpacing;
  }
  const metrics = ctx.measureText(piece.text);
  const fontSize = parseFloat(piece.font.match(/([\d.]+)px/)?.[1] ?? "16");
  const ascent = metrics.fontBoundingBoxAscent || fontSize * 0.8;
  const descent = metrics.fontBoundingBoxDescent || fontSize * 0.2;
  const box = piece.unit === "block" ? piece.lineHeight : piece.height;
  const baseline = cy - box / 2 + (box - (ascent + descent)) / 2 + ascent;
  ctx.fillText(piece.text, cx, baseline, maxWidth);
}

export function scalePieceTypography(piece: HeroPiece, zoom: number): HeroPiece {
  const factor = 1 / zoom;
  return {
    ...piece,
    font: piece.font.replace(/([\d.]+)px/, (_, n: string) => `${parseFloat(n) * factor}px`),
    letterSpacing:
      piece.letterSpacing === "normal"
        ? piece.letterSpacing
        : `${parseFloat(piece.letterSpacing || "0") * factor}px`,
    lineHeight: piece.lineHeight * factor,
  };
}

export function drawHeroPiece(piece: HeroPiece, scale: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.ceil(piece.width * scale));
  canvas.height = Math.max(2, Math.ceil(piece.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(scale, scale);

  if (piece.unit === "block" && piece.style) {
    const r = Math.min(piece.borderRadius, piece.width / 2, piece.height / 2);
    const w = piece.width;
    const h = piece.height;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(w, 0, w, h, r);
    ctx.arcTo(w, h, 0, h, r);
    ctx.arcTo(0, h, 0, 0, r);
    ctx.arcTo(0, 0, w, 0, r);
    ctx.closePath();
    if (piece.background && piece.background !== "rgba(0, 0, 0, 0)") {
      ctx.fillStyle = piece.background;
      ctx.fill();
    }
    if (piece.borderWidth > 0 && piece.borderColor) {
      ctx.lineWidth = piece.borderWidth;
      ctx.strokeStyle = piece.borderColor;
      ctx.stroke();
    }
    drawText(ctx, piece, w / 2, h / 2, Math.max(0, w - 12));
    return canvas;
  }

  drawText(ctx, piece, piece.width / 2, piece.height / 2, piece.width + 2);
  return canvas;
}
