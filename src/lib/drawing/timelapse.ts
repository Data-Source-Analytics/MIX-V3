// MIX — timelapse recorder (Art Set / Procreate style):
// captures a downscaled composite after every committed action (stroke,
// fill, shape, text, layer edit), then replays the frames through
// MediaRecorder into an accelerated shareable video.
import { engine } from './engine';
import { useMixStore } from '../store';
import { deleteTimelapse, saveTimelapse } from '../idb';

const MAX_FRAMES = 600; // hard cap; when exceeded the older half is decimated
const FRAME_MAX_SIZE = 960; // longest captured side — keeps memory sane
const JPEG_QUALITY = 0.72;

let frames: string[] = [];
let recording = false;
let persistedCount = -1;
let lastPersistAt = 0;

// Wire the engine hook: every committed history event → one video frame.
engine.onHistoryEvent = () => captureFrame();

export function isRecording() {
  return recording;
}

export function startRecording() {
  recording = true;
  if (frames.length === 0) captureFrame(); // remember the starting state
  useMixStore.setState({ recording: true });
}

export function stopRecording() {
  recording = false;
  useMixStore.setState({ recording: false });
}

export function toggleRecording() {
  if (recording) stopRecording();
  else startRecording();
}

export function frameCount() {
  return frames.length;
}

export function getFrames(): string[] {
  return frames;
}

export function clearFrames() {
  frames = [];
  persistedCount = -1;
  useMixStore.setState({ timelapseFrames: 0 });
}

/** Replace frames (e.g. restored from IndexedDB on project open). */
export function setFrames(list: string[]) {
  frames = list.slice(0, MAX_FRAMES);
  persistedCount = frames.length;
  useMixStore.setState({ timelapseFrames: frames.length });
}

/** New document / project switch: drop local frames, keep recording flag. */
export function resetForNewDoc() {
  frames = [];
  persistedCount = -1;
  useMixStore.setState({ timelapseFrames: 0 });
  if (recording) captureFrame();
}

function captureFrame() {
  if (!recording) return;
  if (!engine.layers.length) return;
  const comp = engine.buildComposite(1, false, FRAME_MAX_SIZE);
  const data = comp.toDataURL('image/jpeg', JPEG_QUALITY);
  if (frames[frames.length - 1] === data) return; // nothing changed visually
  frames.push(data);
  if (frames.length > MAX_FRAMES) decimate();
  useMixStore.setState({ timelapseFrames: frames.length });
}

/**
 * Rolling timelapse compression: drop every second frame of the older half,
 * keeping full detail for recent work. Long sessions gradually speed up
 * their beginning instead of hitting a hard wall.
 */
function decimate() {
  const half = Math.floor(frames.length / 2);
  frames = frames.filter((_, i) => i >= half || i % 2 === 0);
}

/* ---------------------------- persistence ------------------------------- */

export async function persistTimelapse(projectId: string, force = false) {
  if (!projectId) return;
  const now = Date.now();
  if (!force && frames.length === persistedCount) return;
  if (!force && now - lastPersistAt < 8000) return;
  lastPersistAt = now;
  persistedCount = frames.length;
  try {
    if (frames.length) await saveTimelapse(projectId, frames);
    else await deleteTimelapse(projectId);
  } catch (err) {
    console.error('timelapse persist failed', err);
  }
}

/* ------------------------------ rendering ------------------------------- */

function pickMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/mp4;codecs=avc1.42E01E', // Safari — and the most share-friendly
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c)) return c;
    } catch {
      // some builds throw on exotic codecs — keep probing
    }
  }
  return '';
}

export function timelapseSupported(): boolean {
  return typeof MediaRecorder !== 'undefined' && pickMime() !== '';
}

const wait = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

async function decodeFrame(data: string): Promise<ImageBitmap> {
  const blob = await (await fetch(data)).blob();
  return createImageBitmap(blob);
}

/**
 * Replays captured frames through MediaRecorder at the chosen frame rate.
 * 30 fps over 300 frames ≈ a 10-second accelerated video of the whole
 * drawing process.
 */
export async function renderTimelapseVideo(
  fps: number,
  onProgress?: (p: number) => void
): Promise<{ blob: Blob; ext: string; mime: string }> {
  if (frames.length < 2) throw new Error('Недостаточно кадров для видео');
  const mime = pickMime();
  if (!mime) throw new Error('Браузер не поддерживает запись видео (MediaRecorder)');

  // decode in small batches to bound peak memory
  const bitmaps: ImageBitmap[] = [];
  const BATCH = 24;
  for (let i = 0; i < frames.length; i += BATCH) {
    const slice = frames.slice(i, i + BATCH);
    const decoded = await Promise.all(slice.map(decodeFrame));
    bitmaps.push(...decoded);
    onProgress?.((0.25 * (i + slice.length)) / frames.length);
  }

  const w = bitmaps[0].width;
  const h = bitmaps[0].height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d unavailable');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);

  const stream = canvas.captureStream(fps);
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
  const manual = typeof track?.requestFrame === 'function';
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const stopped = new Promise<void>((res) => {
    rec.onstop = () => res();
  });
  rec.start();

  const interval = Math.max(1000 / fps, 16);
  ctx.drawImage(bitmaps[0], 0, 0, w, h);
  if (manual) track.requestFrame();
  await wait(interval);
  for (let i = 1; i < bitmaps.length; i++) {
    ctx.drawImage(bitmaps[i], 0, 0, w, h);
    if (manual) track.requestFrame();
    await wait(interval);
    onProgress?.(0.25 + (0.7 * (i + 1)) / bitmaps.length);
  }
  // hold the finished artwork for a moment before the video ends
  ctx.drawImage(bitmaps[bitmaps.length - 1], 0, 0, w, h);
  if (manual) track.requestFrame();
  await wait(interval * 3);
  rec.stop();
  await stopped;
  stream.getTracks().forEach((t) => t.stop());
  bitmaps.forEach((b) => b.close());
  onProgress?.(1);

  return {
    blob: new Blob(chunks, { type: mime }),
    ext: mime.includes('mp4') ? 'mp4' : 'webm',
    mime,
  };
}

// debug handle (dev only), mirrors the engine's pattern
if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') {
  (window as unknown as { __mixTimelapse?: unknown }).__mixTimelapse = {
    startRecording,
    stopRecording,
    renderTimelapseVideo,
    frameCount,
  };
}
