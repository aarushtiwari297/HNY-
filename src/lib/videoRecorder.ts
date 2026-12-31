import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { createRecordingAudioStream, renderOfflineAudioPCM } from "@/lib/ambientMusic";
import {
  BOTANICAL_COLORS,
  INNER_PETAL_ANGLES,
  MID_PETAL_ANGLES,
  OUTER_PETAL_ANGLES,
  THEME_PALETTES,
  type ThemePalette,
  clamp,
  easeInOutCubic,
  easeOutCubic,
  smoothstep,
} from "@/lib/botanicalTheme";
import type { GeneratedVideo, GreetingData, SupportedVideoFormat } from "@/types/greeting";

export type RecordingStage = "preparing" | "rendering" | "recording";

const H264_PROFILES = [
  "avc1.640028", // High Profile Level 4.0 (1080p)
  "avc1.4D4028", // Main Profile Level 4.0 (1080p)
  "avc1.42E028", // Constrained Baseline Level 4.0 (1080p)
  "avc1.420028", // Baseline Level 4.0 (1080p)
] as const;

const CANDIDATE_FORMATS: SupportedVideoFormat[] = [
  { mimeType: "video/mp4;codecs=avc1.640028,mp4a.40.2", extension: "mp4", label: "MP4 (H.264 High + AAC)" },
  { mimeType: "video/mp4;codecs=avc1.4D4028,mp4a.40.2", extension: "mp4", label: "MP4 (H.264 Main + AAC)" },
  { mimeType: "video/mp4;codecs=avc1.42E028,mp4a.40.2", extension: "mp4", label: "MP4 (H.264 Baseline + AAC)" },
  { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", extension: "mp4", label: "MP4 (H.264 + AAC)" },
  { mimeType: "video/mp4;codecs=avc1.640028", extension: "mp4", label: "MP4 (H.264 High)" },
  { mimeType: "video/mp4;codecs=avc1.4D4028", extension: "mp4", label: "MP4 (H.264 Main)" },
  { mimeType: "video/mp4", extension: "mp4", label: "MP4" },
  { mimeType: "video/webm;codecs=vp9,opus", extension: "webm", label: "WebM (VP9 + Opus)" },
  { mimeType: "video/webm;codecs=vp9", extension: "webm", label: "WebM (VP9)" },
  { mimeType: "video/webm;codecs=vp8,opus", extension: "webm", label: "WebM (VP8 + Opus)" },
  { mimeType: "video/webm;codecs=vp8", extension: "webm", label: "WebM (VP8)" },
  { mimeType: "video/webm", extension: "webm", label: "WebM" },
];

export function detectSupportedVideoFormat(): SupportedVideoFormat | null {
  if (typeof window === "undefined") return null;

  // Prefer deterministic WebCodecs H.264 + AAC MP4 when available
  if (typeof VideoEncoder !== "undefined" && typeof AudioEncoder !== "undefined") {
    return {
      mimeType: "video/mp4;codecs=avc1.640028,mp4a.40.2",
      extension: "mp4",
      label: "MP4 (H.264 + AAC · 30 FPS)",
    };
  }

  if (typeof MediaRecorder === "undefined") {
    return null;
  }
  if (typeof MediaRecorder.isTypeSupported !== "function") {
    return { mimeType: "video/webm", extension: "webm", label: "WebM" };
  }
  for (const fmt of CANDIDATE_FORMATS) {
    if (MediaRecorder.isTypeSupported(fmt.mimeType)) {
      return fmt;
    }
  }
  return null;
}

async function findSupportedWebCodecsConfig(
  width: number,
  height: number,
  fps: number,
  videoBitrate: number
): Promise<{ videoCodec: string; hasAac: boolean } | null> {
  if (
    typeof VideoEncoder === "undefined" ||
    typeof VideoFrame === "undefined" ||
    typeof VideoEncoder.isConfigSupported !== "function"
  ) {
    return null;
  }

  let supportedVideoCodec: string | null = null;
  for (const codec of H264_PROFILES) {
    try {
      const res = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        framerate: fps,
        bitrate: videoBitrate,
        avc: { format: "avc" },
      });
      if (res.supported) {
        supportedVideoCodec = codec;
        break;
      }
    } catch {
      // Try next profile
    }
  }

  if (!supportedVideoCodec) return null;

  let hasAac = false;
  if (
    typeof AudioEncoder !== "undefined" &&
    typeof AudioData !== "undefined" &&
    typeof AudioEncoder.isConfigSupported === "function"
  ) {
    try {
      const aRes = await AudioEncoder.isConfigSupported({
        codec: "mp4a.40.2",
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 128_000,
      });
      hasAac = Boolean(aRes.supported);
    } catch {
      hasAac = false;
    }
  }

  return { videoCodec: supportedVideoCodec, hasAac };
}

function parseVideoCodec(mimeType: string): string {
  const match = mimeType.match(/codecs\s*=\s*["']?([^;"']+)/i);
  if (match && match[1]) {
    return match[1].split(",")[0].trim();
  }
  if (mimeType.includes("mp4")) return "h264";
  if (mimeType.includes("webm")) return "vp8/vp9";
  return "unknown";
}

function createResilientRecorder(
  stream: MediaStream,
  mimeType: string,
  videoBitsPerSecond: number,
  audioBitsPerSecond: number | null
): MediaRecorder {
  const attempts: MediaRecorderOptions[] = [
    audioBitsPerSecond
      ? { mimeType, videoBitsPerSecond, audioBitsPerSecond }
      : { mimeType, videoBitsPerSecond },
    { mimeType, videoBitsPerSecond },
    { mimeType },
  ];
  let lastErr: unknown;
  for (const opts of attempts) {
    try {
      return new MediaRecorder(stream, opts);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error("Could not initialize MediaRecorder with supported options.");
}

/**
 * Measure actual playable duration of a recorded Blob using a temporary <video> element.
 */
export async function measureVideoBlobDuration(blob: Blob): Promise<number | null> {
  if (typeof document === "undefined") return null;
  const tempUrl = URL.createObjectURL(blob);
  const videoEl = document.createElement("video");
  videoEl.preload = "metadata";
  videoEl.muted = true;

  try {
    const measured = await new Promise<number | null>((resolve) => {
      const cleanupListeners = () => {
        videoEl.onloadedmetadata = null;
        videoEl.ontimeupdate = null;
        videoEl.onerror = null;
      };

      const timeoutId = window.setTimeout(() => {
        cleanupListeners();
        resolve(Number.isFinite(videoEl.duration) ? videoEl.duration : null);
      }, 2500);

      videoEl.onerror = () => {
        window.clearTimeout(timeoutId);
        cleanupListeners();
        resolve(null);
      };

      videoEl.onloadedmetadata = () => {
        if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
          window.clearTimeout(timeoutId);
          cleanupListeners();
          resolve(videoEl.duration);
          return;
        }
        videoEl.ontimeupdate = () => {
          videoEl.ontimeupdate = null;
          window.clearTimeout(timeoutId);
          cleanupListeners();
          resolve(Number.isFinite(videoEl.duration) ? videoEl.duration : null);
        };
        videoEl.currentTime = 1e10;
      };

      videoEl.src = tempUrl;
    });
    return measured;
  } finally {
    videoEl.removeAttribute("src");
    videoEl.load();
    URL.revokeObjectURL(tempUrl);
  }
}

interface RenderOptions {
  data: GreetingData;
  includeMusic?: boolean;
  onStageChange: (stage: RecordingStage) => void;
  onProgress: (progress: number) => void;
  signal?: AbortSignal;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCanvasFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number,
  palette: ThemePalette
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-180, -190);

  const auraU = smoothstep(1.6, 3.6, t);
  if (auraU > 0.01) {
    const auraR = 150 * (0.45 + 0.55 * easeOutCubic(auraU));
    const grad = ctx.createRadialGradient(180, 146, 0, 180, 146, auraR);
    grad.addColorStop(0, `rgba(255, 233, 199, ${(0.38 * auraU).toFixed(3)})`);
    grad.addColorStop(0.42, `rgba(221, 168, 194, ${(0.18 * auraU).toFixed(3)})`);
    grad.addColorStop(1, "rgba(11, 13, 23, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(180, 146, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  const haloIn = smoothstep(2.95, 4.1, t);
  const haloSettle = 1 - 0.6 * smoothstep(4.1, 5.3, t);
  const haloAlpha = haloIn * haloSettle * 0.28;
  if (haloAlpha > 0.01) {
    const hGrad = ctx.createRadialGradient(180, 146, 60, 180, 146, 118);
    hGrad.addColorStop(0, "rgba(255, 231, 196, 0)");
    hGrad.addColorStop(0.7, `rgba(255, 231, 196, ${haloAlpha.toFixed(3)})`);
    hGrad.addColorStop(1, "rgba(255, 231, 196, 0)");
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(180, 146, 118, 0, Math.PI * 2);
    ctx.fill();
  }

  const moundU = smoothstep(0.05, 0.6, t);
  if (moundU > 0.01) {
    ctx.save();
    ctx.globalAlpha = 0.52 * moundU;
    ctx.fillStyle = "#2a263d";
    ctx.beginPath();
    ctx.ellipse(180, 352, 32 * moundU, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const stemU = easeInOutCubic((t - 0.15) / 1.45);
  if (stemU > 0.005) {
    const totalSegs = 28;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= totalSegs; i++) {
      const u = i / totalSegs;
      if (u > stemU) break;
      const y = 352 - 206 * u;
      const x = 180 + Math.sin(u * Math.PI * 1.6) * 3.5;
      pts.push([x, y]);
    }
    if (pts.length >= 2) {
      const stemGrad = ctx.createLinearGradient(0, 352, 0, 146);
      stemGrad.addColorStop(0, BOTANICAL_COLORS.stemBase);
      stemGrad.addColorStop(0.55, BOTANICAL_COLORS.stemMid);
      stemGrad.addColorStop(1, BOTANICAL_COLORS.stemTip);
      ctx.strokeStyle = stemGrad;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
  }

  const tendrilU = easeOutCubic((t - 1.15) / 0.9);
  if (tendrilU > 0.02) {
    ctx.save();
    ctx.globalAlpha = 0.72 * tendrilU;
    ctx.strokeStyle = "#6d9174";
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(180, 242);
    ctx.bezierCurveTo(164, 238, 152, 224, 158, 214);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(181, 224);
    ctx.bezierCurveTo(196, 218, 206, 206, 200, 197);
    ctx.stroke();
    ctx.restore();
  }

  const leafSpecs = [
    { x: 179, y: 286, dir: -1, size: 1.0, start: 0.62 },
    { x: 182, y: 260, dir: 1, size: 0.94, start: 0.84 },
    { x: 179, y: 214, dir: -1, size: 0.72, start: 1.1 },
    { x: 181, y: 198, dir: 1, size: 0.68, start: 1.3 },
  ];
  for (const lf of leafSpecs) {
    const lu = easeOutCubic((t - lf.start) / 0.82);
    if (lu <= 0.01) continue;
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.scale(lf.dir * lf.size * (0.08 + 0.92 * lu), lf.size * (0.08 + 0.92 * lu));
    ctx.globalAlpha = lu;
    const lg = ctx.createLinearGradient(0, 0, 48, -42);
    lg.addColorStop(0, "#43604b");
    lg.addColorStop(1, "#80a686");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(20, -7, 43, -24, 50, -42);
    ctx.bezierCurveTo(31, -40, 11, -22, 0, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(183, 210, 186, 0.42)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.quadraticCurveTo(20, -14, 42, -35);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(180, 146);
  const breathe = t > 3.2 ? Math.sin((t - 3.2) * 1.55) * 0.025 : 0;
  ctx.rotate(breathe);

  const calyxU = easeOutCubic((t - 1.45) / 0.6);
  if (calyxU > 0.01) {
    ctx.save();
    ctx.globalAlpha = calyxU;
    ctx.fillStyle = "#5d7f64";
    ctx.beginPath();
    ctx.moveTo(-7, 8);
    ctx.quadraticCurveTo(0, 2, 7, 8);
    ctx.lineTo(4, 18);
    ctx.quadraticCurveTo(0, 22, -4, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const sepU = easeOutCubic((t - 1.55) / 0.72);
  if (sepU > 0.01) {
    ctx.save();
    ctx.globalAlpha = sepU;
    ctx.scale(0.5 + 0.5 * sepU, 0.25 + 0.75 * sepU);
    ctx.fillStyle = "#54735b";
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(11 * dir, 9, 20 * dir, 17, 24 * dir, 25);
      ctx.bezierCurveTo(13 * dir, 22, 4 * dir, 14, 0, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  const drawPetalRing = (
    angles: readonly number[],
    startT: number,
    len: number,
    wid: number,
    colors: readonly [string, string, string, string],
    withVein: boolean
  ) => {
    angles.forEach((deg, idx) => {
      const pu = easeOutCubic((t - (startT + idx * 0.055)) / 1.25);
      if (pu <= 0.01) return;
      ctx.save();
      ctx.rotate((deg * Math.PI) / 180);
      ctx.translate(0, 4 * (1 - pu));
      ctx.scale(0.32 + 0.68 * pu, 0.14 + 0.86 * pu);
      ctx.globalAlpha = Math.min(0.96, pu);

      const pg = ctx.createLinearGradient(0, 0, 0, -len);
      pg.addColorStop(0, colors[0]);
      pg.addColorStop(0.35, colors[1]);
      pg.addColorStop(0.8, colors[2]);
      pg.addColorStop(1, colors[3]);
      ctx.fillStyle = pg;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-wid, -len * 0.28, -wid * 1.15, -len * 0.72, 0, -len);
      ctx.bezierCurveTo(wid * 1.15, -len * 0.72, wid, -len * 0.28, 0, 0);
      ctx.fill();

      if (withVein) {
        ctx.strokeStyle = "rgba(255, 245, 248, 0.22)";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(-1, -len * 0.45, 0, -len * 0.82);
        ctx.stroke();
      }
      ctx.restore();
    });
  };

  drawPetalRing(OUTER_PETAL_ANGLES, 1.8, 86, 20, palette.petalOuter, true);
  drawPetalRing(MID_PETAL_ANGLES, 2.12, 70, 17, palette.petalMid, true);
  drawPetalRing(INNER_PETAL_ANGLES, 2.45, 50, 13, palette.petalInner, false);

  const coreU = easeOutCubic((t - 2.78) / 0.85);
  if (coreU > 0.01) {
    ctx.save();
    ctx.globalAlpha = coreU;
    ctx.scale(0.2 + 0.8 * coreU, 0.2 + 0.8 * coreU);

    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const sx = Math.cos(a) * 9;
      const sy = Math.sin(a) * 9;
      const ex = Math.cos(a) * 18;
      const ey = Math.sin(a) * 18;
      ctx.strokeStyle = "rgba(223, 185, 122, 0.75)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? "#e8be6e" : "#f2cf88";
      ctx.beginPath();
      ctx.arc(ex, ey, i % 2 === 0 ? 1.8 : 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    const cg = ctx.createRadialGradient(-2, -2, 0, 0, 0, 12);
    cg.addColorStop(0, "#fff9e6");
    cg.addColorStop(0.55, "#ebc272");
    cg.addColorStop(1, "#a87431");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

function drawSceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  data: GreetingData,
  palette: ThemePalette,
  particles: Array<{ x: number; y: number; z0: number; r: number; phase: number }>,
  bitmaps: ImageBitmap[]
) {
  // 1. Deep midnight botanical backdrop
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.36,
    30,
    width * 0.5,
    height * 0.45,
    height * 0.75
  );
  bgGrad.addColorStop(0, palette.bgGlow);
  bgGrad.addColorStop(0.56, palette.bgMid);
  bgGrad.addColorStop(1, palette.bgDeep);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Restrained 3D z-projected motes
  for (const p of particles) {
    const z = ((p.z0 - t * 42) % 900 + 900) % 900 + 40;
    const sc = 420 / (420 + z);
    const sx = width * 0.5 + p.x * sc;
    const sy = height * 0.46 + p.y * sc;
    const alpha = (1 - z / 940) * (0.45 + 0.25 * Math.sin(t * 2 + p.phase));
    ctx.fillStyle = `rgba(${palette.particleRgb}, ${Math.max(0, alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(1.0, p.r * sc * 2.2), 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Shared Flower Bloom transitioning into upper crown
  const crownU = easeInOutCubic((t - 3.25) / 1.25);
  const flowerY = height * (0.46 - 0.21 * crownU);
  const flowerScale = (2.05 - 0.58 * crownU) * (bitmaps.length > 0 ? 0.92 : 1.0);
  drawCanvasFlower(ctx, width * 0.5, flowerY, flowerScale, t, palette);

  // 4. Personalised Greeting Card Overlay
  const cardU = smoothstep(3.5, 4.4, t);
  if (cardU > 0.01) {
    ctx.save();
    ctx.globalAlpha = cardU;
    const hasPhotos = bitmaps.length > 0;
    const cardTop = hasPhotos ? height * 0.41 : height * 0.45;
    const cardH = hasPhotos ? height * 0.5 : height * 0.42;
    const cardW = width * 0.84;
    const cardX = (width - cardW) * 0.5;
    const cardY = cardTop + (1 - easeOutCubic(cardU)) * 34;

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
    ctx.fillStyle = "rgba(15, 14, 28, 0.74)";
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "rgba(223, 185, 122, 0.34)";
    ctx.stroke();

    ctx.textAlign = "center";

    let cursorY = cardY + 78;
    if (data.recipientName.trim()) {
      ctx.fillStyle = palette.roseMuted;
      ctx.font = 'italic 38px "Palatino Editorial", Georgia, serif';
      ctx.fillText(`For ${data.recipientName.trim()}`, width * 0.5, cursorY, cardW - 90);
      cursorY += 54;
    }

    ctx.fillStyle = palette.accent;
    ctx.font = '24px "Palatino Editorial", Georgia, serif';
    ctx.fillText("H A P P Y   N E W   Y E A R", width * 0.5, cursorY);
    cursorY += 102;

    const yearGrad = ctx.createLinearGradient(0, cursorY - 82, 0, cursorY);
    yearGrad.addColorStop(0, palette.accentLight);
    yearGrad.addColorStop(0.55, palette.accent);
    yearGrad.addColorStop(1, palette.accentDeep);
    ctx.fillStyle = yearGrad;
    ctx.font = '112px "Baskerville Display", Georgia, serif';
    ctx.fillText("2027", width * 0.5, cursorY);
    cursorY += 48;

    ctx.strokeStyle = "rgba(223, 185, 122, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width * 0.34, cursorY);
    ctx.lineTo(width * 0.66, cursorY);
    ctx.stroke();
    cursorY += 62;

    ctx.fillStyle = palette.ivory;
    ctx.font = '38px "Palatino Editorial", Georgia, serif';
    const lines = wrapLines(ctx, data.message, cardW - 110);
    for (const line of lines.slice(0, 5)) {
      ctx.fillText(line, width * 0.5, cursorY);
      cursorY += 54;
    }

    if (hasPhotos) {
      cursorY += 18;
      const photoSize = bitmaps.length <= 2 ? 168 : 132;
      const gap = 20;
      const totalW = bitmaps.length * photoSize + (bitmaps.length - 1) * gap;
      let px = width * 0.5 - totalW * 0.5;
      for (const bmp of bitmaps) {
        ctx.save();
        drawRoundedRect(ctx, px, cursorY, photoSize, photoSize, 20);
        ctx.clip();
        const srcRatio = bmp.width / bmp.height;
        let sx = 0,
          sy = 0,
          sw = bmp.width,
          sh = bmp.height;
        if (srcRatio > 1) {
          sw = bmp.height;
          sx = (bmp.width - sw) * 0.5;
        } else {
          sh = bmp.width;
          sy = (bmp.height - sh) * 0.5;
        }
        ctx.drawImage(bmp, sx, sy, sw, sh, px, cursorY, photoSize, photoSize);
        ctx.restore();

        drawRoundedRect(ctx, px, cursorY, photoSize, photoSize, 20);
        ctx.strokeStyle = "rgba(223, 185, 122, 0.45)";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        px += photoSize + gap;
      }
      cursorY += photoSize + 48;
    } else {
      cursorY += 24;
    }

    ctx.fillStyle = palette.roseMuted;
    ctx.font = 'italic 36px "Palatino Editorial", Georgia, serif';
    const signoff = data.senderName.trim()
      ? `With warmth, ${data.senderName.trim()}`
      : "With warmth & wonder";
    ctx.fillText(signoff, width * 0.5, Math.min(cardY + cardH - 38, cursorY), cardW - 90);

    ctx.restore();
  }
}

/**
 * Primary deterministic WebCodecs + mp4-muxer pipeline:
 * Produces a constant 30 FPS, H.264 + AAC, fast-start non-fragmented MP4.
 */
async function renderWithWebCodecsMP4(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fps: number,
  duration: number,
  data: GreetingData,
  includeMusic: boolean,
  particles: Array<{ x: number; y: number; z0: number; r: number; phase: number }>,
  bitmaps: ImageBitmap[],
  wcConfig: { videoCodec: string; hasAac: boolean },
  onStageChange: (stage: RecordingStage) => void,
  onProgress: (progress: number) => void,
  signal?: AbortSignal
): Promise<GeneratedVideo> {
  const palette = THEME_PALETTES[data.theme] ?? THEME_PALETTES["midnight-bloom"];
  const startTimestamp = new Date().toISOString();
  const targetVideoBitrate = 6_000_000;
  const targetAudioBitrate = includeMusic && wcConfig.hasAac ? 128_000 : null;
  const sampleRate = 48000;

  const audioBuffer =
    targetAudioBitrate !== null ? await renderOfflineAudioPCM(duration, sampleRate) : null;
  const useAudio = audioBuffer !== null && targetAudioBitrate !== null;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    fastStart: "in-memory",
    firstTimestampBehavior: "offset",
    video: {
      codec: "avc",
      width,
      height,
    },
    ...(useAudio
      ? {
          audio: {
            codec: "aac",
            numberOfChannels: 2,
            sampleRate,
          },
        }
      : {}),
  });

  let encodedChunks = 0;
  let encoderError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      encodedChunks += 1;
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  videoEncoder.configure({
    codec: wcConfig.videoCodec,
    width,
    height,
    framerate: fps,
    bitrate: targetVideoBitrate,
    avc: { format: "avc" },
  });

  let audioEncoder: AudioEncoder | null = null;
  if (useAudio) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        muxer.addAudioChunk(chunk, meta);
      },
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });
    audioEncoder.configure({
      codec: "mp4a.40.2",
      sampleRate,
      numberOfChannels: 2,
      bitrate: targetAudioBitrate,
    });
  }

  onStageChange("rendering");
  const totalFrames = Math.round(duration * fps);
  const frameDurationUs = Math.round(1_000_000 / fps);

  try {
    for (let i = 0; i < totalFrames; i++) {
      if (signal?.aborted) {
        throw new DOMException("Video generation cancelled.", "AbortError");
      }
      if (encoderError) throw encoderError;

      const t = i / fps;
      drawSceneFrame(ctx, width, height, t, data, palette, particles, bitmaps);

      const timestampUs = Math.round((i * 1_000_000) / fps);
      const frame = new VideoFrame(canvas, {
        timestamp: timestampUs,
        duration: frameDurationUs,
      });
      videoEncoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();

      onProgress(clamp(((i + 1) / totalFrames) * (useAudio ? 0.88 : 0.96)));

      // Yield to browser UI & respect encoder queue backpressure
      while (videoEncoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 8));
      }
      if (i % 4 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    onStageChange("recording");

    if (audioEncoder && audioBuffer) {
      const ch0 = audioBuffer.getChannelData(0);
      const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
      const chunkSamples = 1024;
      const totalSamples = audioBuffer.length;

      for (let offset = 0; offset < totalSamples; offset += chunkSamples) {
        if (signal?.aborted) {
          throw new DOMException("Video generation cancelled.", "AbortError");
        }
        if (encoderError) throw encoderError;

        const count = Math.min(chunkSamples, totalSamples - offset);
        const planar = new Float32Array(count * 2);
        planar.set(ch0.subarray(offset, offset + count), 0);
        planar.set(ch1.subarray(offset, offset + count), count);

        const audioData = new AudioData({
          format: "f32-planar",
          sampleRate,
          numberOfChannels: 2,
          numberOfFrames: count,
          timestamp: Math.round((offset / sampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
      await audioEncoder.flush();
    }

    await videoEncoder.flush();
    if (encoderError) throw encoderError;

    muxer.finalize();
    onProgress(1);

    const stopTimestamp = new Date().toISOString();
    const buffer = muxer.target.buffer;
    const mimeType = useAudio
      ? `video/mp4;codecs=${wcConfig.videoCodec},mp4a.40.2`
      : `video/mp4;codecs=${wcConfig.videoCodec}`;
    const blob = new Blob([buffer], { type: "video/mp4" });
    const actualDurationSeconds = await measureVideoBlobDuration(blob);
    const url = URL.createObjectURL(blob);
    const safeRecipient =
      data.recipientName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "2027";
    const filename = `new-year-2027-${safeRecipient}.mp4`;
    const effectiveDuration = actualDurationSeconds ?? duration;

    const diagnostics = {
      recordingDurationSeconds: duration,
      blobSizeBytes: blob.size,
      blobSizeMB: (blob.size / (1024 * 1024)).toFixed(2),
      blobMimeType: mimeType,
      detectedVideoCodec: `${wcConfig.videoCodec} (constant ${fps} FPS)`,
      configuredVideoBitrateBps: targetVideoBitrate,
      actualAverageBitrateMbps: (
        (blob.size * 8) /
        Math.max(0.1, effectiveDuration) /
        1_000_000
      ).toFixed(2),
      configuredAudioBitrateBps: useAudio ? targetAudioBitrate : null,
      filename,
      actualDurationSeconds,
      chunkCount: encodedChunks,
      recorderState: "finalized-mp4-muxer",
      startTimestamp,
      stopTimestamp,
    };
    console.info("[WishingBloom:WebCodecsMP4] Diagnostics", diagnostics);

    return {
      url,
      blob,
      format: {
        mimeType: "video/mp4",
        extension: "mp4",
        label: useAudio ? "MP4 (H.264 + AAC · 30 FPS)" : "MP4 (H.264 · 30 FPS)",
      },
      filename,
      diagnostics,
    };
  } finally {
    if (videoEncoder.state !== "closed") videoEncoder.close();
    if (audioEncoder && audioEncoder.state !== "closed") audioEncoder.close();
  }
}

export async function renderGreetingVideo({
  data,
  includeMusic = true,
  onStageChange,
  onProgress,
  signal,
}: RenderOptions): Promise<GeneratedVideo> {
  onStageChange("preparing");
  const width = 1080;
  const height = 1920;
  const fps = 30;
  const duration = 11.5;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D canvas context for video rendering.");
  }

  const bitmaps: ImageBitmap[] = [];
  try {
    for (const photo of data.photos.slice(0, 4)) {
      const resp = await fetch(photo.url);
      const blob = await resp.blob();
      bitmaps.push(await createImageBitmap(blob));
    }

    const particles = Array.from({ length: 64 }, (_, i) => ({
      x: (((i * 73) % 100) / 100 - 0.5) * width * 1.7,
      y: (((i * 137) % 100) / 100 - 0.5) * height * 1.7,
      z0: ((i * 53) % 900) + 50,
      r: 1.2 + (i % 3) * 0.75,
      phase: i * 0.7,
    }));

    // 1. Prefer deterministic WebCodecs (constant 30 FPS H.264 + AAC MP4)
    const wcConfig = await findSupportedWebCodecsConfig(width, height, fps, 6_000_000);
    if (wcConfig) {
      return await renderWithWebCodecsMP4(
        canvas,
        ctx,
        width,
        height,
        fps,
        duration,
        data,
        includeMusic,
        particles,
        bitmaps,
        wcConfig,
        onStageChange,
        onProgress,
        signal
      );
    }

    // 2. Fallback to MediaRecorder for browsers without WebCodecs H.264 support
    const format = detectSupportedVideoFormat();
    if (!format) {
      throw new Error(
        "Your browser does not support client-side video export. Please try a recent version of Chrome, Edge, or Firefox."
      );
    }

    const stream = canvas.captureStream(fps);
    const audioHandle = includeMusic
      ? createRecordingAudioStream(duration)
      : { track: null, cleanup: () => {} };
    if (audioHandle.track) {
      stream.addTrack(audioHandle.track);
    }

    const targetVideoBitrate = 6_000_000;
    const targetAudioBitrate = audioHandle.track ? 128_000 : null;
    const chunks: BlobPart[] = [];
    const recorder = createResilientRecorder(
      stream,
      format.mimeType,
      targetVideoBitrate,
      targetAudioBitrate
    );

    let stopTimestamp = "";
    const startTimestamp = new Date().toISOString();

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const stopped = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        stopTimestamp = new Date().toISOString();
        const finalMimeType = recorder.mimeType || format.mimeType;
        const finalBlob = new Blob(chunks, { type: finalMimeType });
        stream.getTracks().forEach((tr) => tr.stop());
        audioHandle.cleanup();
        resolve(finalBlob);
      };
      recorder.onerror = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        audioHandle.cleanup();
        reject(new Error("MediaRecorder encountered an encoding error."));
      };
    });

    onStageChange("rendering");
    recorder.start();
    onStageChange("recording");

    let elapsed = 0;
    let lastNow = performance.now();
    const palette = THEME_PALETTES[data.theme] ?? THEME_PALETTES["midnight-bloom"];

    await new Promise<void>((resolve, reject) => {
      const frameLoop = () => {
        if (signal?.aborted) {
          if (recorder.state !== "inactive") {
            recorder.stop();
          } else {
            stream.getTracks().forEach((tr) => tr.stop());
            audioHandle.cleanup();
          }
          reject(new DOMException("Video generation cancelled.", "AbortError"));
          return;
        }

        const now = performance.now();
        if (document.visibilityState === "visible") {
          elapsed += Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
        }
        lastNow = now;

        const t = Math.min(duration, elapsed);
        onProgress(clamp(t / duration));
        drawSceneFrame(ctx, width, height, t, data, palette, particles, bitmaps);

        if (elapsed >= duration) {
          if (recorder.state !== "inactive") recorder.stop();
          resolve();
          return;
        }
        requestAnimationFrame(frameLoop);
      };

      requestAnimationFrame(frameLoop);
    });

    const blob = await stopped;
    const actualDurationSeconds = await measureVideoBlobDuration(blob);
    const url = URL.createObjectURL(blob);
    const safeRecipient =
      data.recipientName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "2027";
    const resolvedMime = blob.type || format.mimeType;
    const resolvedExt: "mp4" | "webm" = resolvedMime.includes("mp4") ? "mp4" : format.extension;
    const filename = `new-year-2027-${safeRecipient}.${resolvedExt}`;
    const effectiveDuration = actualDurationSeconds ?? duration;

    const diagnostics = {
      recordingDurationSeconds: Number(elapsed.toFixed(2)),
      blobSizeBytes: blob.size,
      blobSizeMB: (blob.size / (1024 * 1024)).toFixed(2),
      blobMimeType: resolvedMime,
      detectedVideoCodec: parseVideoCodec(resolvedMime),
      configuredVideoBitrateBps: targetVideoBitrate,
      actualAverageBitrateMbps: (
        (blob.size * 8) /
        Math.max(0.1, effectiveDuration) /
        1_000_000
      ).toFixed(2),
      configuredAudioBitrateBps: targetAudioBitrate,
      filename,
      actualDurationSeconds,
      chunkCount: chunks.length,
      recorderState: recorder.state,
      startTimestamp,
      stopTimestamp,
    };
    console.info("[WishingBloom:MediaRecorder] Diagnostics", diagnostics);

    return {
      url,
      blob,
      format: { ...format, mimeType: resolvedMime, extension: resolvedExt },
      filename,
      diagnostics,
    };
  } finally {
    bitmaps.forEach((b) => b.close());
  }
}
