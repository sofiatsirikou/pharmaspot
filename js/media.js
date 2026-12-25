// Uploaded media. Images are scaled down and kept with the app data as data URLs.
// Videos are too large for localStorage, so they live in IndexedDB and are attached
// to <video> elements when a spot is shown.

const DB_NAME = 'pharmaspot-media';
const STORE = 'videos';
const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
const urls = new Map();

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) return reject(new Error('no-indexeddb'));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('indexeddb-open'));
  });
}

async function withStore(mode, work) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = work(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(request?.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('indexeddb-abort')); };
  });
}

function release(key) {
  if (urls.has(key)) {
    URL.revokeObjectURL(urls.get(key));
    urls.delete(key);
  }
}

/** Read the length (seconds) and picture size of a video file. */
function videoInfo(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    const done = (fn, value) => { URL.revokeObjectURL(url); fn(value); };
    probe.preload = 'metadata';
    probe.muted = true;
    probe.onloadedmetadata = () => done(resolve, { length: Number.isFinite(probe.duration) ? probe.duration : 0, width: probe.videoWidth, height: probe.videoHeight });
    probe.onerror = () => done(reject, new Error('bad-video'));
    probe.src = url;
  });
}

/**
 * Store an uploaded video. Resolves to { key, name, length }.
 * Rejects with Error('too-large'), Error('bad-video') or a storage error.
 */
export async function storeVideo(file, key) {
  if (!file || !String(file.type).startsWith('video/')) throw new Error('bad-video');
  if (file.size > MAX_VIDEO_BYTES) throw new Error('too-large');
  const { length, width, height } = await videoInfo(file);
  await withStore('readwrite', (store) => store.put(file, key));
  return { key, name: file.name, length: Math.round(length * 10) / 10, width, height };
}

export async function videoUrl(key) {
  if (!key) return null;
  if (urls.has(key)) return urls.get(key);
  const blob = await withStore('readonly', (store) => store.get(key));
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urls.set(key, url);
  return url;
}

export async function removeVideo(key) {
  release(key);
  try { await withStore('readwrite', (store) => store.delete(key)); } catch { /* nothing to remove */ }
}

/** Remove every stored video (used by "Reset demo data"). */
export async function clearVideos() {
  for (const key of [...urls.keys()]) release(key);
  try { await withStore('readwrite', (store) => store.clear()); } catch { /* storage unavailable */ }
}

/** Remove stored videos that nothing refers to any more. */
export async function removeUnusedVideos(usedKeys) {
  try {
    const keys = await withStore('readonly', (store) => store.getAllKeys());
    for (const key of keys || []) if (!usedKeys.has(key)) await removeVideo(key);
  } catch { /* storage unavailable */ }
}

/**
 * Give every <video data-video-key> under `root` its file and apply trim, mute and speed.
 * @param options {play:boolean, speed:number, onMissing:(el)=>void}
 */
export async function attachVideos(root, { play = false, speed = 1, missingText = '' } = {}) {
  const videos = root.querySelectorAll('video[data-video-key]:not([data-attached])');
  for (const video of videos) {
    video.dataset.attached = '1';
    let url = null;
    try { url = await videoUrl(video.dataset.videoKey); } catch { url = null; }
    if (!url) {
      const placeholder = document.createElement('div');
      placeholder.className = 'spot__placeholder';
      placeholder.textContent = missingText;
      video.replaceWith(placeholder);
      continue;
    }
    const start = Number(video.dataset.start) || 0;
    const end = Number(video.dataset.end) || 0;
    const rewind = () => { try { video.currentTime = start; } catch { /* not seekable yet */ } };
    video.addEventListener('loadedmetadata', rewind, { once: true });
    video.addEventListener('timeupdate', () => {
      if (end > start && video.currentTime >= end) { rewind(); if (play) video.play().catch(() => {}); }
    });
    video.addEventListener('ended', () => { rewind(); if (play) video.play().catch(() => {}); });
    video.src = url;
    video.playbackRate = Math.min(16, Math.max(0.25, speed));
    if (play) video.play().catch(() => {});
  }
}

/** Does the picture have see-through pixels? Sampled, so it is fast on large pictures. */
function hasTransparency(ctx, width, height) {
  const step = Math.max(1, Math.floor(Math.min(width, height) / 40));
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) if (data[(y * width + x) * 4 + 3] < 250) return true;
  }
  return false;
}

/**
 * Scale an uploaded picture down and return it as a data URL.
 * Photos become JPEG; pictures with transparency (cut-out pack-shots) stay PNG.
 * Rejects with Error('bad-image').
 */
export function scaleImage(file, maxSide = 1100) {
  return new Promise((resolve, reject) => {
    if (!file || !String(file.type).startsWith('image/')) return reject(new Error('bad-image'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const draw = (side) => {
        const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return { canvas, ctx };
      };
      try {
        let { canvas, ctx } = draw(maxSide);
        let dataUrl;
        if (hasTransparency(ctx, canvas.width, canvas.height)) {
          ({ canvas } = draw(Math.min(maxSide, 720)));
          dataUrl = canvas.toDataURL('image/png');
        } else {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        resolve({ dataUrl, width: canvas.width, height: canvas.height, originalWidth: img.naturalWidth, originalHeight: img.naturalHeight });
      } catch {
        reject(new Error('bad-image'));
      }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad-image')); };
    img.src = url;
  });
}
