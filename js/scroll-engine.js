(() => {
  "use strict";

  // =========================================================================
  // CONFIGURATION (Mapped directly to your 4,800 WebP sequence)
  // =========================================================================
  const IS_MOBILE = window.matchMedia("(max-width: 768px)").matches;

  const CONFIG = {
    frameDir: "assets/frames",               // Linked to C:\Users\DELL\Desktop\Frames_120FPS
    totalFrames: 4800,                // Virtual 120 FPS timeline (40s * 120)
    duplicationStep: 5,               // 120 FPS / 24 FPS original = 5x duplicates
    width: 1280,                      // Native HD 16:9 width
    height: 720,                      // Native HD 16:9 height
    subframeBlend: true,              // Smoothly cross-dissolve between 24fps keyframes at 120Hz
    smoothness: 10.5,                 // Delta-time normalized scroll easing (identical feel at 60/120/144Hz)
    maxCacheSize: IS_MOBILE ? 44 : 108, // Strict RAM ceiling (~160MB mobile / ~395MB desktop)
    maxConcurrent: 6,                 // Browser-friendly parallel download cap
    windowBehind: IS_MOBILE ? 8 : 16, // Unique keyframes kept behind scroll cursor
    windowAhead: IS_MOBILE ? 18 : 34, // Unique keyframes preloaded ahead of scroll cursor
    anchorCount: IS_MOBILE ? 14 : 22  // Permanent scrub anchors across 40s for instant fast-scrub fallback
  };

  const MAX_KEYFRAME = Math.floor((CONFIG.totalFrames - 1) / CONFIG.duplicationStep) * CONFIG.duplicationStep + 1; // 4796

  // DOM Elements
  const canvas       = document.getElementById("hero-canvas");
  const ctx          = canvas.getContext("2d", { alpha: false, desynchronized: true });
  const runway       = document.getElementById("scroll-runway");
  const preloader    = document.getElementById("preloader");
  const loaderFill   = document.getElementById("loader-bar-fill");
  const loaderStatus = document.getElementById("loader-status");
  const progressRail = document.getElementById("progress-rail");
  const hudTelemetry = document.getElementById("hud-telemetry");

  // Synced HTML Overlay Beats (matched to video_1.mp4 timestamps)
  const BEATS = [
    { el: document.getElementById("beat-start"),  start: 0.00, end: 0.11 },
    { el: document.getElementById("beat-intro"),  start: 0.13, end: 0.29 },
    { el: document.getElementById("beat-think"),  start: 0.31, end: 0.48 },
    { el: document.getElementById("beat-built"),  start: 0.51, end: 0.74 },
    { el: document.getElementById("beat-finale"), start: 0.84, end: 1.00 }
  ];

  canvas.width  = CONFIG.width;
  canvas.height = CONFIG.height;

  // =========================================================================
  // LRU BITMAP CACHE + ABORTABLE DOWNLOAD MANAGER
  // =========================================================================
  const bitmapCache = new Map();     // keyframeNum -> ImageBitmap | HTMLImageElement
  const anchorSet   = new Set();     // Protected sparse keyframes across the 40s timeline
  const inFlight    = new Map();     // keyframeNum -> AbortController
  const useBitmap   = typeof createImageBitmap === "function" && location.protocol !== "file:";

  let targetFrame    = 1;
  let displayFrame   = 1;
  let lastDrawnKey   = "";
  let scrollDir      = 1;
  let lastScrollY    = window.scrollY;
  let lastTimestamp  = performance.now();
  let fpsFrames      = 0;
  let fpsTimer       = performance.now();
  let currentHz      = 120;

  function frameUrl(frameNum) {
    return `${CONFIG.frameDir}/frame_${String(frameNum).padStart(6, "0")}.webp`;
  }

  function toKeyframe(virtualFrame) {
    const clamped = Math.max(1, Math.min(CONFIG.totalFrames, Math.floor(virtualFrame)));
    return Math.floor((clamped - 1) / CONFIG.duplicationStep) * CONFIG.duplicationStep + 1;
  }

  function touchCache(key, bitmap) {
    if (bitmapCache.has(key)) {
      bitmapCache.delete(key);
    }
    bitmapCache.set(key, bitmap);
    enforceMemoryBudget();
  }

  function enforceMemoryBudget() {
    if (bitmapCache.size <= CONFIG.maxCacheSize) return;

    const currentKey = toKeyframe(displayFrame);
    const minKeep = currentKey - CONFIG.windowBehind * CONFIG.duplicationStep;
    const maxKeep = currentKey + CONFIG.windowAhead * CONFIG.duplicationStep;

    for (const [key, bmp] of bitmapCache) {
      if (bitmapCache.size <= CONFIG.maxCacheSize) break;
      if (anchorSet.has(key)) continue;
      if (key >= minKeep && key <= maxKeep) continue;

      if (bmp && typeof bmp.close === "function") {
        bmp.close(); // Immediately free GPU/RAM memory
      }
      bitmapCache.delete(key);
    }
  }

  function loadKeyframe(key) {
    if (bitmapCache.has(key) || inFlight.has(key)) return Promise.resolve();
    if (key < 1 || key > MAX_KEYFRAME) return Promise.resolve();

    const controller = new AbortController();
    inFlight.set(key, controller);

    if (useBitmap) {
      return fetch(frameUrl(key), { signal: controller.signal })
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then(blob => createImageBitmap(blob))
        .then(bmp => {
          inFlight.delete(key);
          touchCache(key, bmp);
          lastDrawnKey = ""; // Force crisp redraw if this frame is currently needed
        })
        .catch(() => {
          inFlight.delete(key);
        });
    } else {
      // Graceful fallback if opened via file://
      return new Promise(resolve => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          inFlight.delete(key);
          touchCache(key, img);
          lastDrawnKey = "";
          resolve();
        };
        img.onerror = () => {
          inFlight.delete(key);
          resolve();
        };
        img.src = frameUrl(key);
      });
    }
  }

  // Finds exact keyframe or nearest cached frame so the canvas NEVER goes black
  function getBestAvailable(key) {
    if (bitmapCache.has(key)) return bitmapCache.get(key);

    let bestBmp = null;
    let bestDist = Infinity;
    for (const [k, bmp] of bitmapCache) {
      const dist = Math.abs(k - key);
      if (dist < bestDist) {
        bestDist = dist;
        bestBmp = bmp;
      }
    }
    return bestBmp;
  }

  // =========================================================================
  // SLIDING WINDOW PRELOADER (Direction-Aware + Request Pruning)
  // =========================================================================
  function scheduleWindowLoads() {
    const currKey = toKeyframe(targetFrame);
    const minKey  = Math.max(1, currKey - CONFIG.windowBehind * CONFIG.duplicationStep);
    const maxKey  = Math.min(MAX_KEYFRAME, currKey + CONFIG.windowAhead * CONFIG.duplicationStep);

    // Abort out-of-window requests so rapid scrolling never creates a queue backlog
    for (const [k, ctrl] of inFlight) {
      if (!anchorSet.has(k) && (k < minKey || k > maxKey)) {
        ctrl.abort();
        inFlight.delete(k);
      }
    }

    if (inFlight.size >= CONFIG.maxConcurrent) return;

    // Build prioritized list centered on targetFrame, biased in scroll direction
    const candidates = [];
    const maxOffset = Math.max(CONFIG.windowAhead, CONFIG.windowBehind);

    for (let step = 0; step <= maxOffset; step++) {
      const forward = currKey + step * CONFIG.duplicationStep * scrollDir;
      const backward = currKey - step * CONFIG.duplicationStep * scrollDir;

      if (forward >= minKey && forward <= maxKey && !bitmapCache.has(forward) && !inFlight.has(forward)) {
        candidates.push(forward);
      }
      if (step > 0 && backward >= minKey && backward <= maxKey && !bitmapCache.has(backward) && !inFlight.has(backward)) {
        candidates.push(backward);
      }
    }

    for (const k of candidates) {
      if (inFlight.size >= CONFIG.maxConcurrent) break;
      loadKeyframe(k).then(scheduleWindowLoads);
    }
  }

  // =========================================================================
  // SCROLL PROGRESS & OVERLAY SYNC
  // =========================================================================
  function getScrollProgress() {
    const rect = runway.getBoundingClientRect();
    const scrollable = runway.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    const scrolled = -rect.top;
    return Math.max(0, Math.min(1, scrolled / scrollable));
  }

  function updateOverlays(progress) {
    if (progressRail) {
      progressRail.style.width = `${(progress * 100).toFixed(2)}%`;
    }
    for (const beat of BEATS) {
      if (!beat.el) continue;
      const visible = progress >= beat.start && progress <= beat.end;
      beat.el.classList.toggle("is-visible", visible);
    }
  }

  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    scrollDir = y >= lastScrollY ? 1 : -1;
    lastScrollY = y;

    const progress = getScrollProgress();
    targetFrame = 1 + progress * (CONFIG.totalFrames - 1);
    updateOverlays(progress);
    scheduleWindowLoads();
  }, { passive: true });

  // =========================================================================
  // 120HZ CANVAS RENDER LOOP (With Sub-Frame Blending)
  // =========================================================================
  function drawFrame(virtualFrame) {
    const clamped = Math.max(1, Math.min(CONFIG.totalFrames, virtualFrame));
    const idx     = Math.floor((clamped - 1) / CONFIG.duplicationStep);
    const keyA    = idx * CONFIG.duplicationStep + 1;
    const keyB    = Math.min(MAX_KEYFRAME, keyA + CONFIG.duplicationStep);
    const blend   = ((clamped - 1) % CONFIG.duplicationStep) / CONFIG.duplicationStep;

    const drawSignature = `${keyA}:${CONFIG.subframeBlend ? blend.toFixed(2) : 0}`;
    if (drawSignature === lastDrawnKey) return;

    const bmpA = getBestAvailable(keyA);
    if (!bmpA) return;

    ctx.globalAlpha = 1;
    ctx.drawImage(bmpA, 0, 0, CONFIG.width, CONFIG.height);

    if (CONFIG.subframeBlend && blend > 0.04 && keyB !== keyA && bitmapCache.has(keyB)) {
      ctx.globalAlpha = blend;
      ctx.drawImage(bitmapCache.get(keyB), 0, 0, CONFIG.width, CONFIG.height);
      ctx.globalAlpha = 1;
    }

    lastDrawnKey = drawSignature;
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;

    // Delta-time normalized exponential smoothing (consistent at 60Hz, 120Hz, 144Hz)
    const diff = targetFrame - displayFrame;
    if (Math.abs(diff) > 0.02) {
      const alpha = 1 - Math.exp(-CONFIG.smoothness * dt);
      displayFrame += diff * alpha;
    } else {
      displayFrame = targetFrame;
    }

    drawFrame(displayFrame);

    // Lightweight FPS / Frame Telemetry HUD
    fpsFrames++;
    if (now - fpsTimer >= 500) {
      currentHz = Math.round((fpsFrames * 1000) / (now - fpsTimer));
      fpsFrames = 0;
      fpsTimer = now;
      if (hudTelemetry) {
        const fStr = String(Math.round(displayFrame)).padStart(4, "0");
        hudTelemetry.textContent = `FRAME ${fStr} / ${CONFIG.totalFrames}  |  ${currentHz} HZ  |  CACHE ${bitmapCache.size}`;
      }
    }

    requestAnimationFrame(tick);
  }

  // =========================================================================
  // INTELLIGENT BOOT PRELOADER (Fast Launch - Never Freezes Browser)
  // =========================================================================
  async function init() {
    // 1. Register evenly spaced sparse scrub-anchors across the entire 40s timeline
    const totalUnique = Math.floor((CONFIG.totalFrames - 1) / CONFIG.duplicationStep);
    for (let i = 0; i < CONFIG.anchorCount; i++) {
      const uniqueIdx = Math.round((i / (CONFIG.anchorCount - 1)) * totalUnique);
      anchorSet.add(uniqueIdx * CONFIG.duplicationStep + 1);
    }

    // 2. Priority boot set: opening ~3 seconds + sparse anchors
    const bootKeys = new Set();
    const openingUniqueCount = IS_MOBILE ? 10 : 16;
    for (let i = 0; i < openingUniqueCount; i++) {
      bootKeys.add(i * CONFIG.duplicationStep + 1);
    }
    anchorSet.forEach(k => bootKeys.add(k));

    const queue = Array.from(bootKeys);
    let completed = 0;

    async function worker() {
      while (queue.length > 0) {
        const key = queue.shift();
        await loadKeyframe(key);
        completed++;
        const pct = Math.round((completed / bootKeys.size) * 100);
        if (loaderFill) loaderFill.style.width = `${pct}%`;
        if (loaderStatus) loaderStatus.textContent = `Initializing 120FPS Sequence... ${pct}%`;
      }
    }

    const workers = Array.from({ length: CONFIG.maxConcurrent }, () => worker());
    await Promise.all(workers);

    // Sync initial scroll position & draw immediately
    const initialProgress = getScrollProgress();
    targetFrame = 1 + initialProgress * (CONFIG.totalFrames - 1);
    displayFrame = targetFrame;
    updateOverlays(initialProgress);
    drawFrame(displayFrame);
    scheduleWindowLoads();

    if (preloader) preloader.classList.add("hidden");
    requestAnimationFrame(tick);
  }

  // Mobile Menu Toggle
  const navToggle = document.getElementById("nav-toggle");
  const navLinks  = document.getElementById("nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
  }

  init();
})();