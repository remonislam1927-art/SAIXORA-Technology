import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";

(() => {
  "use strict";

  // 1-LINE CHARACTER SWITCH: "murgi" (test murgi.glb) | "girl" (original girl.vrm)
  const ACTIVE_CHARACTER = "girl";
  const MURGI_MODEL_PATH = "assets/models/character/murgi.glb";
  const MURGI_HEIGHT     = 1.38; // Adjust size if needed
  const MURGI_YAW_OFFSET = 0;    // Set to Math.PI if facing backwards, Math.PI/2 if sideways

  const ASSETS = window.SAIXORA_ASSETS || {
    heroLogo: "assets/favicon.png",
    introAudio: "assets/audio/intro.mp3",
    bgMusic: "assets/audio/bgm.mp3",
    screens: ["", "", "", "", "", ""],
    anims: { hasJump: true, hasFalling: false, hasLanding: true }
  };

  const canvas         = document.getElementById("webgl-canvas");
  const speedCanvas    = document.getElementById("speedlines-canvas");
  const speedCtx       = speedCanvas ? speedCanvas.getContext("2d") : null;
  const stageEl        = document.getElementById("experience-3d");
  const preloader      = document.getElementById("preloader");
  const loaderFill     = document.getElementById("loader-bar-fill");
  const loaderStatus   = document.getElementById("loader-status");
  const progressRail   = document.getElementById("progress-rail");
  const heroTopIntro   = document.getElementById("hero-top-intro");
  const chapterRail    = document.getElementById("chapter-rail");
  const railLinks      = Array.from(document.querySelectorAll(".rail-item"));
  const actSections    = Array.from(document.querySelectorAll(".act"));
  const stepCards      = Array.from(document.querySelectorAll(".app-step-card"));
  const tiltedTrack    = document.getElementById("tilted-track");

  // Cutscene & Music Controls
  const cutsceneHud    = document.getElementById("cutscene-hud");
  const cutsceneLabel  = document.getElementById("cutscene-label");
  const cutsceneCap    = document.getElementById("cutscene-caption");
  const cutsceneFill   = document.getElementById("cutscene-bar-fill");
  const eqBars         = document.getElementById("eq-bars");
  const btnEnableVoice = document.getElementById("btn-enable-voice");
  const btnMuteVoice   = document.getElementById("btn-mute-voice");
  const btnSkipCut     = document.getElementById("btn-skip-cutscene");
  const btnStartTour   = document.getElementById("btn-start-tour");
  const btnFallSkip    = document.getElementById("fall-skip-pill");
  const btnBgmToggle   = document.getElementById("bgm-toggle");
  const bgmLabel       = document.getElementById("bgm-label");

  if (!canvas || !stageEl) return;

  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let isMobile = window.innerWidth <= 860;
  let isPortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 900;

  // =========================================================================
  // 0. BACKGROUND MUSIC CONTROLLER (Pauses Completely During Intro Voiceover)
  // =========================================================================
  const BGM_NORMAL_VOL = 0.30;
  let bgmAudio = null;
  let bgmUserMuted = false;
  let bgmPausedForIntro = false;

  function primeBgmSilently() {
    if (!bgmAudio || bgmUserMuted || !bgmAudio.paused) return;
    const prevVol = bgmAudio.volume;
    bgmAudio.volume = 0;
    const p = bgmAudio.play();
    if (p) {
      p.then(() => {
        bgmAudio.pause();
        bgmAudio.volume = prevVol;
      }).catch(() => {
        bgmAudio.volume = prevVol;
      });
    }
  }

  function updateBgmUi(playing) {
    if (!btnBgmToggle || !bgmLabel) return;
    btnBgmToggle.classList.toggle("is-playing", playing);
    btnBgmToggle.setAttribute("aria-pressed", String(playing));
    if (bgmUserMuted) bgmLabel.textContent = "Sound: Off";
    else if (bgmPausedForIntro) bgmLabel.textContent = "Sound: Paused";
    else if (playing) bgmLabel.textContent = "Sound: On";
    else bgmLabel.textContent = "Play Sound";
  }

  function tryStartBgm() {
    if (!bgmAudio || bgmUserMuted || bgmPausedForIntro || !bgmAudio.paused) return;
    bgmAudio.volume = BGM_NORMAL_VOL;
    const p = bgmAudio.play();
    if (p) {
      p.then(() => updateBgmUi(true)).catch(() => updateBgmUi(false));
    }
  }

  if (ASSETS.bgMusic) {
    bgmAudio = new Audio(ASSETS.bgMusic);
    bgmAudio.loop = true;
    bgmAudio.preload = "auto";
    bgmAudio.volume = BGM_NORMAL_VOL;
    bgmAudio.addEventListener("error", () => {
      if (btnBgmToggle) btnBgmToggle.style.display = "none";
    });

    tryStartBgm();

    const unlockBgm = () => {
      tryStartBgm();
      if (bgmAudio && !bgmAudio.paused) {
        window.removeEventListener("pointerdown", unlockBgm);
        window.removeEventListener("keydown", unlockBgm);
        window.removeEventListener("touchstart", unlockBgm);
      }
    };
    window.addEventListener("pointerdown", unlockBgm, { passive: true });
    window.addEventListener("keydown", unlockBgm, { passive: true });
    window.addEventListener("touchstart", unlockBgm, { passive: true });
  } else if (btnBgmToggle) {
    btnBgmToggle.style.display = "none";
  }

  if (btnBgmToggle) {
    btnBgmToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!bgmAudio) return;
      if (bgmPausedForIntro) {
        bgmUserMuted = !bgmUserMuted;
        updateBgmUi(false);
        return;
      }
      if (bgmAudio.paused) {
        bgmUserMuted = false;
        tryStartBgm();
      } else {
        bgmUserMuted = true;
        bgmAudio.pause();
        updateBgmUi(false);
      }
    });
  }

  // =========================================================================
  // 1. SMOOTH SCROLL (LENIS) + HARD SCROLL LOCK
  // =========================================================================
  let lenis = null;
  let isScrollLocked = false;

  if (!REDUCED_MOTION) {
    import("lenis")
      .then(({ default: Lenis }) => {
        lenis = window.__SAIXORA_LENIS__ = new Lenis({
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.25,
          prevent: (node) => Boolean(node && node.closest && node.closest("#sx-chat-popup"))
        });
      })
      .catch(() => {});
  }

  function preventInputScroll(e) {
    if (!isScrollLocked) return;
    if (e.target && e.target.closest && e.target.closest("#sx-chat-popup")) return;
    if (e.type === "keydown") {
      const keys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Space", "Home", "End"];
      if (!keys.includes(e.code)) return;
    }
    e.preventDefault();
  }

  window.addEventListener("wheel", preventInputScroll, { passive: false });
  window.addEventListener("touchmove", preventInputScroll, { passive: false });
  window.addEventListener("keydown", preventInputScroll, { passive: false });

  function setScrollLock(locked) {
    isScrollLocked = locked;
    document.body.classList.toggle("scroll-locked", locked);
    if (lenis) {
      if (locked) lenis.stop();
      else lenis.start();
    }
  }

  function scrollToElement(el, duration = 1.1) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration });
    else el.scrollIntoView({ behavior: "smooth" });
  }

  document.querySelectorAll('a[href^="#act-"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      if (isScrollLocked) { e.preventDefault(); return; }
      const target = document.querySelector(link.getAttribute("href"));
      if (target) { e.preventDefault(); scrollToElement(target, 1.15); }
    });
  });

  const revealObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("is-in");
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal-3d").forEach((el) => revealObs.observe(el));

  // =========================================================================
  // 2. WEBGL RENDERER, SCENE & STUDIO LIGHTING
  // =========================================================================
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch {
    if (preloader) preloader.classList.add("hidden");
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.85));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, 0.028);

  const BASE_FOV_DESKTOP = 37;
  const BASE_FOV_MOBILE  = 48;
  const camera = new THREE.PerspectiveCamera(
    isMobile ? BASE_FOV_MOBILE : BASE_FOV_DESKTOP,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.position.set(0, 0.9, isMobile ? 9.0 : 7.15);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.82;

  scene.add(new THREE.AmbientLight(0xb2ceff, 0.78));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.05);
  keyLight.position.set(3.2, 6.0, 6.2);
  scene.add(keyLight);

  const cyanRim = new THREE.PointLight(0x38d4ff, 14, 24, 1.45);
  cyanRim.position.set(-4.0, 2.5, 3.0);
  scene.add(cyanRim);

  const lavenderRim = new THREE.PointLight(0xc3a6ff, 11, 22, 1.45);
  lavenderRim.position.set(4.2, 1.6, 2.6);
  scene.add(lavenderRim);

  const cobaltBack = new THREE.PointLight(0x007aff, 15, 26, 1.4);
  cobaltBack.position.set(0, 1.2, -4.4);
  scene.add(cobaltBack);

  // =========================================================================
  // 3. ACT 1 HERO: GRADIENT 3D "SAIXORA TECHNOLOGY" + SEAT ON LETTER 'A'
  // =========================================================================
  function createGradientTex(stops) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 1024, 0);
    stops.forEach(([pos, hex]) => g.addColorStop(pos, hex));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function mapHorizontalUVs(geo) {
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    const sx = Math.max(0.0001, max.x - min.x);
    const sy = Math.max(0.0001, max.y - min.y);
    const pos = geo.attributes.position;
    const uv  = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy);
    }
    uv.needsUpdate = true;
  }

  const faceGradTex = createGradientTex([
    [0.00, "#5a87ff"], [0.35, "#c3a6ff"], [0.56, "#f4f7ff"], [1.00, "#38d4ff"]
  ]);
  const sideGradTex = createGradientTex([
    [0.00, "#2449b8"], [0.35, "#6b50bf"], [0.56, "#6990cc"], [1.00, "#0b8ac9"]
  ]);

  const titleFaceMat = new THREE.MeshPhysicalMaterial({
    map: faceGradTex, emissive: 0xffffff, emissiveMap: faceGradTex, emissiveIntensity: 0.42,
    metalness: 0.28, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.1
  });
  const titleSideMat = new THREE.MeshStandardMaterial({
    map: sideGradTex, emissive: 0xffffff, emissiveMap: sideGradTex, emissiveIntensity: 0.24,
    metalness: 0.72, roughness: 0.24
  });

  const titleGroup = new THREE.Group();
  const HERO_SEAT_LETTER = "A";
  const seatMetrics = { x: -1.42, topY: 0.74, z: 0.22, yaw: 0.22 };

  new FontLoader().load(
    "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/fonts/helvetiker_bold.typeface.json",
    (font) => {
      const mainOpts = {
        font, size: 0.94, depth: 0.44, curveSegments: 12,
        bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.024, bevelSegments: 5
      };
      const mainGeo = new TextGeometry("SAIXORA", mainOpts);
      mainGeo.computeBoundingBox();
      const bb = mainGeo.boundingBox;
      const totalW = bb.max.x - bb.min.x;
      const letterH = bb.max.y - bb.min.y;

      const geoS  = new TextGeometry("S", mainOpts);
      const geoSA = new TextGeometry("SA", mainOpts);
      geoS.computeBoundingBox();
      geoSA.computeBoundingBox();
      const wS  = geoS.boundingBox.max.x - geoS.boundingBox.min.x;
      const wSA = geoSA.boundingBox.max.x - geoSA.boundingBox.min.x;
      geoS.dispose();
      geoSA.dispose();

      mainGeo.translate(-(bb.max.x + bb.min.x) * 0.5, -bb.min.y, -(bb.max.z + bb.min.z) * 0.5);
      mapHorizontalUVs(mainGeo);

      const mainMesh = new THREE.Mesh(mainGeo, [titleFaceMat, titleSideMat]);
      mainMesh.position.y = -0.22;
      titleGroup.add(mainMesh);

      if (HERO_SEAT_LETTER === "A") {
        seatMetrics.x    = -totalW * 0.5 + (wS + wSA) * 0.5 + 0.02;
        seatMetrics.topY = mainMesh.position.y + letterH;
        seatMetrics.z    = 0.22;
        seatMetrics.yaw  = 0.22;
      }

      const subGeo = new TextGeometry("T E C H N O L O G Y", {
        font, size: 0.19, depth: 0.12, curveSegments: 10,
        bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 3
      });
      subGeo.computeBoundingBox();
      const sbb = subGeo.boundingBox;
      subGeo.translate(-(sbb.max.x + sbb.min.x) * 0.5, -sbb.min.y, -(sbb.max.z + sbb.min.z) * 0.5);
      mapHorizontalUVs(subGeo);

      const subMesh = new THREE.Mesh(subGeo, [titleFaceMat, titleSideMat]);
      subMesh.position.set(0, -0.62, 0.14);
      titleGroup.add(subMesh);
    }
  );
  titleGroup.position.set(0, -0.02, 0);
  scene.add(titleGroup);

  // Medium-sized SAIXORA Logo behind 3D title
  const heroLogoGroup = new THREE.Group();
  const heroLogoMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false });
  const heroLogoMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), heroLogoMat);
  heroLogoGroup.add(heroLogoMesh);
  heroLogoGroup.position.set(0, 0.62, -1.65);
  scene.add(heroLogoGroup);

  function loadCleanLogoTexture(url) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);

      if (/\.jpe?g$/i.test(url)) {
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        const d = imgData.data;
        const cornerBright = (d[0] + d[1] + d[2]) / 3;
        const stripWhite = cornerBright > 215;
        const stripBlack = cornerBright < 45;
        if (stripWhite || stripBlack) {
          for (let i = 0; i < d.length; i += 4) {
            const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
            if (stripWhite && avg > 232) d[i + 3] = 0;
            else if (stripBlack && avg < 26) d[i + 3] = 0;
          }
          ctx.putImageData(imgData, 0, 0);
        }
      }

      const aspect = img.width / Math.max(1, img.height);
      heroLogoMesh.scale.set(aspect >= 1 ? 1 : aspect, aspect >= 1 ? 1 / aspect : 1, 1);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      heroLogoMat.map = tex;
      heroLogoMat.needsUpdate = true;
    };
    img.src = url;
  }
  loadCleanLogoTexture(ASSETS.heroLogo || "assets/favicon.png");

  // =========================================================================
  // 4. ECLIPSE HORIZON, WALKWAY, 3D BOARD, FALL STREAKS & SHOCKWAVE
  // =========================================================================
  const eclipseGroup = new THREE.Group();
  const eclipseMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.9 },
      uColorA: { value: new THREE.Color(0x007aff) },
      uColorB: { value: new THREE.Color(0x38d4ff) },
      uColorC: { value: new THREE.Color(0xc3a6ff) }
    },
    vertexShader: `
      varying vec3 vNormal; varying vec3 vViewDir; varying vec3 vPos;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        vPos = position;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime; uniform float uIntensity;
      uniform vec3 uColorA; uniform vec3 uColorB; uniform vec3 uColorC;
      varying vec3 vNormal; varying vec3 vViewDir; varying vec3 vPos;
      void main() {
        float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float rim = pow(1.0 - ndotv, 3.5);
        float crown = smoothstep(-0.25, 0.92, vNormal.y + 0.14 * sin(vPos.x * 0.7 + uTime * 0.55));
        float wave = 0.5 + 0.5 * sin(vPos.x * 0.8 - uTime * 0.5);
        vec3 col = mix(uColorA, uColorB, wave);
        col = mix(col, uColorC, smoothstep(0.6, 1.0, rim) * 0.45);
        float alpha = rim * (0.24 + 0.76 * crown) * uIntensity;
        gl_FragColor = vec4(col * (1.22 + rim * 1.38), clamp(alpha, 0.0, 0.92));
      }
    `
  });
  eclipseGroup.add(
    new THREE.Mesh(new THREE.SphereGeometry(4.35, 48, 48), new THREE.MeshBasicMaterial({ color: 0x010308 })),
    new THREE.Mesh(new THREE.SphereGeometry(4.42, 64, 64), eclipseMat)
  );
  eclipseGroup.position.set(0, -4.6, -5.8);
  scene.add(eclipseGroup);

  // Cyber-Glass Walkway
  const floorGroup = new THREE.Group();
  const gridHelper = new THREE.GridHelper(34, 44, 0x1c72ff, 0x091c3a);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.0;
  floorGroup.add(gridHelper);

  const runwayMat = new THREE.MeshPhysicalMaterial({
    color: 0x050914, metalness: 0.35, roughness: 0.18, transparent: true, opacity: 0.0
  });
  const runwayStrip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.05, 18), runwayMat);
  runwayStrip.position.set(0, -0.03, 0);
  floorGroup.add(runwayStrip);

  const railGlowMat = new THREE.MeshBasicMaterial({ color: 0x38d4ff, transparent: true, opacity: 0.0 });
  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 18), railGlowMat);
  leftRail.position.set(-1.68, 0, 0);
  const rightRail = leftRail.clone();
  rightRail.position.x = 1.68;
  floorGroup.add(leftRail, rightRail);
  floorGroup.position.set(0, -1.05, 0);
  scene.add(floorGroup);

  // 3D Vertical Cyber Wind Streaks During 5s Fall
  const fallStreaksGroup = new THREE.Group();
  const fallStreakMeshes = [];
  const streakMatCyan = new THREE.MeshBasicMaterial({
    color: 0x38d4ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending
  });
  const streakMatLav = new THREE.MeshBasicMaterial({
    color: 0xc3a6ff, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending
  });
  for (let i = 0; i < 42; i++) {
    const len = 0.8 + Math.random() * 1.9;
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, len, 6),
      i % 3 === 0 ? streakMatLav : streakMatCyan
    );
    const angle = Math.random() * Math.PI * 2;
    const rad = 1.35 + Math.random() * 3.8;
    mesh.position.set(
      Math.cos(angle) * rad,
      (Math.random() - 0.5) * 16,
      Math.sin(angle) * rad - 0.8
    );
    mesh.userData.speed = 11 + Math.random() * 11;
    fallStreaksGroup.add(mesh);
    fallStreakMeshes.push(mesh);
  }
  fallStreaksGroup.visible = false;
  scene.add(fallStreaksGroup);

  // Landing Shockwave Ring
  const shockRingMat = new THREE.MeshBasicMaterial({
    color: 0x38d4ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.55, 64), shockRingMat);
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.position.set(0, -1.02, 0.35);
  scene.add(shockRing);

  // Act 3: High-Clarity 3D Presentation Board Facing Girl & Viewer
  const boardGroup = new THREE.Group();
  function createVisionBoardTexture() {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1040;
    const ctx = c.getContext("2d");

    // Solid matte obsidian base (keeps card surface clean)
    ctx.fillStyle = "#0d0e12";
    ctx.fillRect(0, 0, 1600, 1040);

    // Subtle crisp hairline frame
    ctx.strokeStyle = "#282c38";
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, 1556, 996);

    // Cyan kicker
    ctx.fillStyle = "#38d4ff";
    ctx.font = "700 28px Inter, 'Segoe UI', sans-serif";
    ctx.fillText("SAIXORA TECHNOLOGY  \u2022  OUR VISION", 66, 92);

    // Signature Blue -> Purple -> White -> Cyan gradient title
    const titleGrad = ctx.createLinearGradient(66, 0, 920, 0);
    titleGrad.addColorStop(0.00, "#5a87ff");
    titleGrad.addColorStop(0.35, "#c3a6ff");
    titleGrad.addColorStop(0.60, "#f4f7ff");
    titleGrad.addColorStop(1.00, "#38d4ff");
    ctx.fillStyle = titleGrad;
    ctx.font = "800 72px Inter, 'Segoe UI', sans-serif";
    ctx.fillText("YOU THINK, I BUILT.", 66, 178);

    const points = [
      ["01  THE SPARK",   "Observed school PCs & smart monitors misused daily."],
      ["02  THE LOSS",    "Lost the early Flutter build by mistake \u2014 refused to quit."],
      ["03  THE REBUILD", "Rebuilt cross-platform from scratch through sleepless nights."],
      ["04  THE MISSION", "Solve real problems & create opportunities across India."]
    ];

    points.forEach(([head, body], i) => {
      const y = 224 + i * 192;
      ctx.fillStyle = "#161820";
      ctx.strokeStyle = "#2a2e3b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(64, y, 1472, 168, 20);
      ctx.fill();
      ctx.stroke();

      // Cyan-to-purple pill accent bar
      const barGrad = ctx.createLinearGradient(0, y + 36, 0, y + 132);
      barGrad.addColorStop(0, "#38d4ff");
      barGrad.addColorStop(1, "#c3a6ff");
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(86, y + 36, 6, 96, 3);
      ctx.fill();

      // Purple/lavender card heading + bright crisp white body
      ctx.fillStyle = "#c3a6ff";
      ctx.font = "700 31px Inter, 'Segoe UI', sans-serif";
      ctx.fillText(head, 118, y + 62);

      ctx.fillStyle = "#f5f7fb";
      ctx.font = "600 35px Inter, 'Segoe UI', sans-serif";
      ctx.fillText(body, 118, y + 124);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 1.94, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0x091326, metalness: 0.78, roughness: 0.2, clearcoat: 1 })
  );
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.84, 1.82),
    new THREE.MeshBasicMaterial({ map: createVisionBoardTexture(), toneMapped: false })
  );
  boardFace.position.z = 0.046;
  boardGroup.add(boardFrame, boardFace);
  boardGroup.visible = false;
  scene.add(boardGroup);

  // Starfield
  const STAR_COUNT = isMobile ? 140 : 320;
  const starArr = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    starArr[i * 3]     = (Math.random() - 0.5) * 26;
    starArr[i * 3 + 1] = (Math.random() - 0.5) * 18;
    starArr[i * 3 + 2] = -2 - Math.random() * 14;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starArr, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0x8cc4ff, size: 0.042, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(starField);

  // =========================================================================
  // 5. UNIFIED 6-SCREEN HD ENGINE + ROUNDED PHONE SCREEN GEOMETRY
  // =========================================================================
  const SCREEN_SPECS = [
    { file: ASSETS.screens[0], tag: "Live Hub",        title: "Admin Dashboard",     sub: "Connected Devices Overview", stat: "12 ONLINE",     accent: "#38d4ff" },
    { file: ASSETS.screens[1], tag: "Role-Based",      title: "Start Session Page",  sub: "Class & Period Access",      stat: "45 MIN LOCK",   accent: "#007aff" },
    { file: ASSETS.screens[2], tag: "WebRTC Live",     title: "Live Screen Page",    sub: "Remote Real-Time View",      stat: "LIVE STREAM",   accent: "#c3a6ff" },
    { file: ASSETS.screens[3], tag: "Anti-Tamper",     title: "Alert Page",          sub: "Instant Breach Notices",     stat: "0 BREACHES",    accent: "#ff6b8b" },
    { file: ASSETS.screens[4], tag: "Voice Broadcast", title: "PTT & TTS Page",      sub: "Live Classroom Audio",       stat: "READY TO TALK", accent: "#4be39b" },
    { file: ASSETS.screens[5], tag: "Startup Shield",  title: "App Locking Page",    sub: "Strict Kiosk Protection",    stat: "SHIELD ACTIVE", accent: "#5a87ff" }
  ];

  function createRoundedRectGeometry(w, h, r) {
    const radius = Math.min(r, w * 0.45, h * 0.45);
    const x = -w * 0.5;
    const y = -h * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(x + radius, y);
    shape.lineTo(x + w - radius, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + radius);
    shape.lineTo(x + w, y + h - radius);
    shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    shape.lineTo(x + radius, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - radius);
    shape.lineTo(x, y + radius);
    shape.quadraticCurveTo(x, y, x + radius, y);

    const geo = new THREE.ShapeGeometry(shape, 18);
    const pos = geo.attributes.position;
    const uv  = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - x) / w, (pos.getY(i) - y) / h);
    }
    uv.needsUpdate = true;
    return geo;
  }

  function buildScreenCanvas(spec, imgEl = null) {
    const W = 540, H = 1140;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#03060f";
    ctx.fillRect(0, 0, W, H);

    if (imgEl && imgEl.width > 0 && imgEl.height > 0) {
      const imgAspect = imgEl.width / imgEl.height;
      const boxW = W - 20, boxH = H - 72;
      let drawW, drawH;
      if (imgAspect > boxW / boxH) { drawW = boxW; drawH = boxW / imgAspect; }
      else { drawH = boxH; drawW = boxH * imgAspect; }
      const dx = (W - drawW) * 0.5;
      const dy = 48 + (boxH - drawH) * 0.5;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(dx, dy, drawW, drawH, 34);
      ctx.clip();
      ctx.drawImage(imgEl, dx, dy, drawW, drawH);
      ctx.restore();

      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.roundRect(W * 0.5 - 64, 16, 128, 22, 11);
      ctx.fill();
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#08142b");
      grad.addColorStop(1, "#020308");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.roundRect(W * 0.5 - 64, 18, 128, 22, 11);
      ctx.fill();

      ctx.fillStyle = spec.accent;
      ctx.font = "700 20px monospace";
      ctx.fillText("SAIXORA SHIELD - " + spec.tag.toUpperCase(), 38, 102);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 36px Inter, sans-serif";
      ctx.fillText(spec.title, 38, 178);
      ctx.fillStyle = "#9aa7bd";
      ctx.font = "500 23px Inter, sans-serif";
      ctx.fillText(spec.sub, 38, 218);

      ctx.fillStyle = "rgba(18, 28, 48, 0.9)";
      ctx.strokeStyle = spec.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(36, 272, W - 72, 210, 26);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 44px Inter, sans-serif";
      ctx.fillText(spec.stat, 64, 388);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { tex, previewUrl: imgEl ? imgEl.src : c.toDataURL("image/png") };
  }

  const screenTextures = [];
  const screenPreviews = [];
  let activeScreenIdx = 0;

  SCREEN_SPECS.forEach((spec, idx) => {
    const built = buildScreenCanvas(spec, null);
    screenTextures[idx] = built.tex;
    screenPreviews[idx] = built.previewUrl;
    if (idx < stepCards.length) {
      const img = stepCards[idx].querySelector(".app-mini-preview img");
      if (img) img.src = built.previewUrl;
    }
  });

  const phoneScreenMat = new THREE.MeshBasicMaterial({ map: screenTextures[0], toneMapped: false });

  function rebuildTiltedGallery() {
    if (!tiltedTrack) return;
    const items = [...SCREEN_SPECS, ...SCREEN_SPECS];
    tiltedTrack.innerHTML = items.map((spec, i) => {
      const realIdx = i % SCREEN_SPECS.length;
      const src = screenPreviews[realIdx];
      return `
        <article class="tilt-card">
          <div class="tilt-card-img">
            <img src="${src}" alt="${spec.title}" loading="lazy" />
          </div>
          <div class="tilt-card-meta">
            <span>${spec.tag}</span>
            <h4>${spec.title}</h4>
          </div>
        </article>
      `;
    }).join("");
  }
  rebuildTiltedGallery();

  const CARD_CUSTOM_SRCS = Array.isArray(ASSETS.cardScreens)
    ? ASSETS.cardScreens
    : [
        "assets/screens/screen_1.1.jpeg",
        "assets/screens/screen_1.2.jpeg",
        "assets/screens/screen_1.3.jpeg",
        "assets/screens/screen_1.4.jpeg"
      ];
  const cardCustomLoaded = [false, false, false, false];

  CARD_CUSTOM_SRCS.forEach((src, idx) => {
    if (!src || idx >= stepCards.length) return;
    const probe = new Image();
    probe.onload = () => {
      cardCustomLoaded[idx] = true;
      const pImg = stepCards[idx].querySelector(".app-mini-preview img");
      if (pImg) pImg.src = src;
    };
    probe.src = src;
  });

  SCREEN_SPECS.forEach((spec, idx) => {
    if (!spec.file) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const built = buildScreenCanvas(spec, img);
      screenTextures[idx] = built.tex;
      screenPreviews[idx] = spec.file;
      if (idx === activeScreenIdx) {
        phoneScreenMat.map = built.tex;
        phoneScreenMat.needsUpdate = true;
      }
      // Keep custom Act 4 card previews (screen_1.1 - screen_1.4) untouched once loaded
      if (idx < stepCards.length && !cardCustomLoaded[idx]) {
        const pImg = stepCards[idx].querySelector(".app-mini-preview img");
        if (pImg) pImg.src = spec.file;
      }
      rebuildTiltedGallery();
    };
    img.src = spec.file;
  });

  function setPhoneScreen(idx) {
    const clamped = Math.max(0, Math.min(3, idx));
    if (clamped !== activeScreenIdx) {
      activeScreenIdx = clamped;
      phoneScreenMat.map = screenTextures[clamped];
      phoneScreenMat.needsUpdate = true;
    }
    stepCards.forEach((card, i) => card.classList.toggle("is-active", i === clamped));
  }

  stepCards.forEach((card, idx) => {
    card.addEventListener("click", () => {
      setPhoneScreen(idx);
      scrollToElement(card, 0.85);
    });
  });

  // =========================================================================
  // 6. LOAD 3D PHONE WITH SNUGLY ROUNDED SCREEN CORNERS
  // =========================================================================
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/");
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  gltfLoader.register((parser) => new VRMLoaderPlugin(parser));

  const devicePivot = new THREE.Group();
  devicePivot.visible = false;
  scene.add(devicePivot);

  gltfLoader.load("assets/models/device-mockup.glb", (gltf) => {
    const root = gltf.scene;
    root.traverse((o) => {
      if (o.isMesh && o.material) {
        const list = Array.isArray(o.material) ? o.material : [o.material];
        list.forEach((m) => { if ("envMapIntensity" in m) m.envMapIntensity = 1.25; m.needsUpdate = true; });
      }
    });

    const b1 = new THREE.Box3().setFromObject(root);
    const s1 = new THREE.Vector3();
    b1.getSize(s1);
    if (s1.y < Math.min(s1.x, s1.z) * 0.45) {
      root.rotation.x = Math.PI / 2;
      root.updateMatrixWorld(true);
    }

    const b2 = new THREE.Box3().setFromObject(root);
    const s2 = new THREE.Vector3();
    const c2 = new THREE.Vector3();
    b2.getSize(s2);
    b2.getCenter(c2);
    const sc = 2.65 / (Math.max(s2.x, s2.y, s2.z) || 1);
    root.scale.multiplyScalar(sc);
    root.position.sub(c2.multiplyScalar(sc));

    const wrap = new THREE.Group();
    wrap.add(root);
    devicePivot.add(wrap);

    const fb = new THREE.Box3().setFromObject(wrap);
    const size = new THREE.Vector3();
    fb.getSize(size);

    const maxW = size.x * 0.86;
    const maxH = size.y * 0.90;
    let screenW = maxW;
    let screenH = screenW * (1140 / 540);
    if (screenH > maxH) {
      screenH = maxH;
      screenW = screenH * (540 / 1140);
    }
    const cornerRadius = screenW * 0.165;

    const bezelGeo = createRoundedRectGeometry(screenW * 1.045, screenH * 1.028, cornerRadius * 1.12);
    const bezel = new THREE.Mesh(bezelGeo, new THREE.MeshBasicMaterial({ color: 0x02040a }));
    bezel.position.set(0, 0, size.z * 0.514);

    const screenGeo = createRoundedRectGeometry(screenW, screenH, cornerRadius);
    const screenMesh = new THREE.Mesh(screenGeo, phoneScreenMat);
    screenMesh.position.set(0, 0, size.z * 0.524);

    const backHaloGeo = createRoundedRectGeometry(screenW * 1.24, screenH * 1.1, cornerRadius * 1.35);
    const backHalo = new THREE.Mesh(
      backHaloGeo,
      new THREE.MeshBasicMaterial({ color: 0x007aff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    );
    backHalo.position.set(0, 0, -size.z * 0.56);

    devicePivot.add(bezel, screenMesh, backHalo);
  });

  // =========================================================================
  // 7. VROID CHARACTER + MIXAMO RETARGETING
  // =========================================================================
  const charPivot = new THREE.Group();
  scene.add(charPivot);

  let activeVrm = null;
  let activeStaticChar = null;
  let mixer = null;
  const actions = {};
  let currentActionKey = "";
  const fbxLoader = new FBXLoader();
  let seatedHipOffsetUnit = 0.66; // Scale-invariant hip offset from pivot to thighs
  const tmpHipPos = new THREE.Vector3();

  const JOINT_LOOKUP = {
    Hips: "hips", Spine: "spine", Spine1: "chest", Spine2: "upperChest",
    Neck: "neck", Head: "head",
    LeftShoulder: "leftShoulder", LeftArm: "leftUpperArm", LeftForeArm: "leftLowerArm", LeftHand: "leftHand",
    LeftHandThumb1: "leftThumbMetacarpal", LeftHandThumb2: "leftThumbProximal", LeftHandThumb3: "leftThumbDistal",
    LeftHandIndex1: "leftIndexProximal", LeftHandIndex2: "leftIndexIntermediate", LeftHandIndex3: "leftIndexDistal",
    LeftHandMiddle1: "leftMiddleProximal", LeftHandMiddle2: "leftMiddleIntermediate", LeftHandMiddle3: "leftMiddleDistal",
    LeftHandRing1: "leftRingProximal", LeftHandRing2: "leftRingIntermediate", LeftHandRing3: "leftRingDistal",
    LeftHandPinky1: "leftLittleProximal", LeftHandPinky2: "leftLittleIntermediate", LeftHandPinky3: "leftLittleDistal",
    RightShoulder: "rightShoulder", RightArm: "rightUpperArm", RightForeArm: "rightLowerArm", RightHand: "rightHand",
    RightHandThumb1: "rightThumbMetacarpal", RightHandThumb2: "rightThumbProximal", RightHandThumb3: "rightThumbDistal",
    RightHandIndex1: "rightIndexProximal", RightHandIndex2: "rightIndexIntermediate", RightHandIndex3: "rightIndexDistal",
    RightHandMiddle1: "rightMiddleProximal", RightHandMiddle2: "rightMiddleIntermediate", RightHandMiddle3: "rightMiddleDistal",
    RightHandRing1: "rightRingProximal", RightHandRing2: "rightRingIntermediate", RightHandRing3: "rightRingDistal",
    RightHandPinky1: "rightLittleProximal", RightHandPinky2: "rightLittleIntermediate", RightHandPinky3: "rightLittleDistal",
    LeftUpLeg: "leftUpperLeg", LeftLeg: "leftLowerLeg", LeftFoot: "leftFoot", LeftToeBase: "leftToes",
    RightUpLeg: "rightUpperLeg", RightLeg: "rightLowerLeg", RightFoot: "rightFoot", RightToeBase: "rightToes"
  };

  function buildRetargetedClip(fbxAsset, vrm, clipName) {
    const rawClip = fbxAsset.animations && fbxAsset.animations[0];
    if (!rawClip) return null;

    const isVrm0 = vrm.meta?.metaVersion === "0";
    const tracks = [];

    let fbxHipsNode = null;
    fbxAsset.traverse((n) => { if (!fbxHipsNode && /hips$/i.test(n.name)) fbxHipsNode = n; });
    const fbxHipsY = fbxHipsNode ? Math.abs(fbxHipsNode.position.y) || 100 : 100;
    const vrmHips = vrm.humanoid.getNormalizedBoneNode("hips");
    const vrmHipsWorldY = vrmHips ? vrmHips.getWorldPosition(new THREE.Vector3()).y : 0.95;
    const vrmRootWorldY = vrm.scene.getWorldPosition(new THREE.Vector3()).y;
    const hipScale = Math.abs(vrmHipsWorldY - vrmRootWorldY) / fbxHipsY;

    const restWorldQ = new THREE.Quaternion();
    const parentWorldQ = new THREE.Quaternion();
    const tmpQ = new THREE.Quaternion();

    for (const track of rawClip.tracks) {
      const dotIdx = track.name.lastIndexOf(".");
      if (dotIdx === -1) continue;
      const nodePath = track.name.slice(0, dotIdx);
      const propName = track.name.slice(dotIdx + 1);
      const cleanJoint = nodePath.replace(/^.*mixamorig\d*:?/i, "");
      const vrmBoneKey = JOINT_LOOKUP[cleanJoint];
      if (!vrmBoneKey) continue;

      const targetNode = vrm.humanoid.getNormalizedBoneNode(vrmBoneKey);
      const sourceNode = fbxAsset.getObjectByName(nodePath);
      if (!targetNode || !sourceNode || !sourceNode.parent) continue;

      sourceNode.getWorldQuaternion(restWorldQ).invert();
      sourceNode.parent.getWorldQuaternion(parentWorldQ);

      if (propName === "quaternion") {
        const outVals = new Float32Array(track.values.length);
        for (let i = 0; i < track.values.length; i += 4) {
          tmpQ.set(track.values[i], track.values[i + 1], track.values[i + 2], track.values[i + 3]);
          tmpQ.premultiply(parentWorldQ).multiply(restWorldQ);
          outVals[i]     = isVrm0 ? -tmpQ.x : tmpQ.x;
          outVals[i + 1] = tmpQ.y;
          outVals[i + 2] = isVrm0 ? -tmpQ.z : tmpQ.z;
          outVals[i + 3] = tmpQ.w;
        }
        tracks.push(new THREE.QuaternionKeyframeTrack(`${targetNode.name}.quaternion`, track.times, outVals));
      } else if (propName === "position" && vrmBoneKey === "hips") {
        const outVals = new Float32Array(track.values.length);
        for (let i = 0; i < track.values.length; i += 3) {
          outVals[i]     = 0;
          outVals[i + 1] = track.values[i + 1] * hipScale;
          outVals[i + 2] = 0;
        }
        tracks.push(new THREE.VectorKeyframeTrack(`${targetNode.name}.position`, track.times, outVals));
      }
    }
    return new THREE.AnimationClip(clipName, rawClip.duration, tracks);
  }

  function playAnimation(key, fadeDuration = 0.4, loopOnce = false) {
    if (!mixer || !actions[key] || currentActionKey === key) return;
    const nextAction = actions[key];
    nextAction.reset();
    nextAction.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, loopOnce ? 1 : Infinity);
    nextAction.clampWhenFinished = loopOnce;
    nextAction.play();
    if (currentActionKey && actions[currentActionKey]) {
      actions[currentActionKey].crossFadeTo(nextAction, fadeDuration, true);
    }
    currentActionKey = key;
  }

  let preloaderDone = false;
  function hidePreloader() {
    if (preloaderDone) return;
    preloaderDone = true;
    if (loaderFill) loaderFill.style.width = "100%";
    if (loaderStatus) loaderStatus.textContent = "Welcome to SAIXORA";
    setTimeout(() => { if (preloader) preloader.classList.add("hidden"); }, 220);
  }
  const failsafeTimer = setTimeout(hidePreloader, 3500);

  // Browser Cache API -> instant girl.vrm & animation loading on revisit/page-switch
  const CACHE_3D_NAME = "saixora-3d-v1";
  async function resolveCached3dUrl(relUrl) {
    try {
      if ("caches" in window) {
        const absUrl = new URL(relUrl, window.location.href).href;
        const cache = await caches.open(CACHE_3D_NAME);
        let resp = await cache.match(absUrl);
        if (!resp) {
          resp = await fetch(absUrl, { cache: "force-cache" });
          if (resp && resp.ok) await cache.put(absUrl, resp.clone());
        }
        if (resp && resp.ok) {
          const blob = await resp.blob();
          return { url: URL.createObjectURL(blob), revoke: true };
        }
      }
    } catch {}
    return { url: relUrl, revoke: false };
  }

  function loadCachedGLTF(relUrl, onLoad, onProgress, onError) {
    resolveCached3dUrl(relUrl).then(({ url, revoke }) => {
      gltfLoader.load(
        url,
        (gltf) => { if (revoke) URL.revokeObjectURL(url); if (onLoad) onLoad(gltf); },
        onProgress,
        (err) => { if (revoke) URL.revokeObjectURL(url); if (onError) onError(err); }
      );
    });
  }

  function loadCachedFBX(relUrl, onLoad, onProgress, onError) {
    resolveCached3dUrl(relUrl).then(({ url, revoke }) => {
      fbxLoader.load(
        url,
        (fbx) => { if (revoke) URL.revokeObjectURL(url); if (onLoad) onLoad(fbx); },
        onProgress,
        (err) => { if (revoke) URL.revokeObjectURL(url); if (onError) onError(err); }
      );
    });
  }

  const ANIM_LIST = [
    { key: "sitting",  file: "assets/models/character/girl_sitting.fbx" },
    { key: "idle",     file: "assets/models/character/girl_idle.fbx" },
    { key: "stand_up", file: "assets/models/character/girl_stand_up.fbx" },
    { key: "walk",     file: "assets/models/character/girl_walk.fbx" },
    { key: "present",  file: "assets/models/character/girl_present.fbx" },
    { key: "jump",     file: "assets/models/character/girl_jump.fbx" },
    { key: "landing",  file: "assets/models/character/girl_landing.fbx" },
    { key: "thanking", file: "assets/models/character/girl_thanking.fbx" }
  ];
  if (ASSETS.anims?.hasFalling) {
    ANIM_LIST.splice(6, 0, { key: "falling", file: "assets/models/character/girl_falling.fbx" });
  }

  if (ACTIVE_CHARACTER === "murgi") {
    seatedHipOffsetUnit = 0; // Static mesh sits flush from its bottom edge (min.y = 0)
    gltfLoader.load(
      MURGI_MODEL_PATH,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj.isMesh) {
            obj.frustumCulled = false;
            if (obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => {
                if ("envMapIntensity" in m) m.envMapIntensity = 1.15;
                m.needsUpdate = true;
              });
            }
          }
        });

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const scaleFactor = MURGI_HEIGHT / (size.y || 1);
        root.scale.multiplyScalar(scaleFactor);
        // Center X/Z and place bottom edge (min.y) cleanly at local Y = 0
        root.position.set(
          -center.x * scaleFactor,
          -box.min.y * scaleFactor,
          -center.z * scaleFactor
        );

        const wrap = new THREE.Group();
        wrap.add(root);
        wrap.rotation.y = MURGI_YAW_OFFSET;

        activeStaticChar = wrap;
        charPivot.add(wrap);
        clearTimeout(failsafeTimer);
        hidePreloader();
      },
      (xhr) => {
        if (xhr.total > 0 && !preloaderDone) {
          const pct = Math.min(96, Math.round((xhr.loaded / xhr.total) * 100));
          if (loaderFill) loaderFill.style.width = `${pct}%`;
          if (loaderStatus) loaderStatus.textContent = `Loading Character... ${pct}%`;
        }
      },
      (err) => {
        console.error("[murgi.glb Load Error]", err);
        hidePreloader();
      }
    );
  } else {
  loadCachedGLTF(
    "assets/models/character/girl.vrm",
    (gltf) => {
      const vrm = gltf.userData.vrm;
      if (!vrm) { hidePreloader(); return; }

      if (VRMUtils.removeUnnecessaryVertices) VRMUtils.removeUnnecessaryVertices(gltf.scene);
      if (VRMUtils.combineSkeletons) VRMUtils.combineSkeletons(gltf.scene);
      VRMUtils.rotateVRM0(vrm);
      vrm.scene.traverse((obj) => { if (obj.isMesh) obj.frustumCulled = false; });

      const box = new THREE.Box3().setFromObject(vrm.scene);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      vrm.scene.scale.setScalar(1.66 / (sz.y || 1.6));

      // Relax arms immediately so zero T-pose flash shows while sitting.fbx lands
      const lArm = vrm.humanoid?.getNormalizedBoneNode("leftUpperArm");
      const rArm = vrm.humanoid?.getNormalizedBoneNode("rightUpperArm");
      if (lArm) lArm.rotation.z = 1.15;
      if (rArm) rArm.rotation.z = -1.15;

      activeVrm = vrm;
      charPivot.add(vrm.scene);
      clearTimeout(failsafeTimer);
      hidePreloader();
      mixer = new THREE.AnimationMixer(vrm.scene);
      if (vrm.expressionManager) vrm.expressionManager.setValue("happy", 0.16);

      let loaded = 0;
      ANIM_LIST.forEach((cfg) => {
        loadCachedFBX(
          cfg.file,
          (fbx) => {
            const clip = buildRetargetedClip(fbx, vrm, cfg.key);
            if (clip) {
              actions[cfg.key] = mixer.clipAction(clip);
              if (cfg.key === "sitting" && smoothProgress < 0.08 && cutsceneMode === "none") {
                playAnimation("sitting", 0.25, false);
              } else if (!currentActionKey && cfg.key === "idle") {
                playAnimation("idle", 0.1, false);
              }
            }
            loaded++;
            if (loaded >= 2) { clearTimeout(failsafeTimer); hidePreloader(); }
          },
          undefined,
          () => { loaded++; if (loaded >= 2) hidePreloader(); }
        );
      });
    },
    (xhr) => {
      if (xhr.total > 0 && !preloaderDone) {
        const pct = Math.min(92, Math.round((xhr.loaded / xhr.total) * 100));
        if (loaderFill) loaderFill.style.width = `${pct}%`;
        if (loaderStatus) loaderStatus.textContent = `Preparing Experience... ${pct}%`;
      }
    },
    () => hidePreloader()
  );
  }

  // =========================================================================
  // 8. ACT 2 VOICE INTRO, ACT 6 5-SEC DROP & END-OF-SCROLL CHAT PERCH
  // =========================================================================
  let cutsceneMode = "none";
  let introPlayed = false;
  let fallPlayed = false;
  let fallElapsed = 0;
  let introFallbackTimer = null;

  // End-of-scroll Chat Box Perch State (Real 3D girl.vrm jumps & sits on chat box)
  let chatPerchActive = false;
  let chatHopActive = false;
  let chatHopTime = 0;
  let chatHopDuration = 0.9;
  const chatHopStart = new THREE.Vector3();
  let chatBotTalking = false;

  const tmpProjVec = new THREE.Vector3();
  const tmpRayDir  = new THREE.Vector3();
  const tmpPerchWorld = new THREE.Vector3();

  function screenToWorldAtZ(px, py, targetZ) {
    const ndcX = (px / window.innerWidth) * 2 - 1;
    const ndcY = -(py / window.innerHeight) * 2 + 1;
    tmpProjVec.set(ndcX, ndcY, 0.5).unproject(camera);
    tmpRayDir.copy(tmpProjVec).sub(camera.position).normalize();
    const dist = (targetZ - camera.position.z) / (tmpRayDir.z || -1);
    return tmpPerchWorld.copy(camera.position).addScaledVector(tmpRayDir, dist);
  }

  function getChatTargetScreenAnchor() {
    const chatRoot = document.getElementById("sx-chat-root");
    const popupEl  = document.getElementById("sx-chat-popup");
    const fabEl    = document.getElementById("sx-chat-fab");
    const isOpen   = Boolean(chatRoot && chatRoot.classList.contains("is-open"));

    if (isOpen && popupEl) {
      const r = popupEl.getBoundingClientRect();
      // Right side of the glowing top grid line on the chat popup
      return { x: r.right - 72, y: r.top + 3, scale: isMobile ? 0.34 : 0.42, yaw: -0.22 };
    }
    if (fabEl) {
      const r = fabEl.getBoundingClientRect();
      // Perched cleanly on top of the floating chat icon when popup is closed
      return { x: r.left + r.width * 0.5, y: r.top + 8, scale: isMobile ? 0.30 : 0.36, yaw: -0.26 };
    }
    return { x: window.innerWidth - 90, y: window.innerHeight - 90, scale: 0.36, yaw: -0.24 };
  }

  function triggerChatHop(duration = 0.9) {
    chatHopActive = true;
    chatHopTime = 0;
    chatHopDuration = duration;
    chatHopStart.copy(charPivot.position);
    if (actions.jump) playAnimation("jump", 0.14, true);
  }

  window.addEventListener("sx-chat-state", () => {
    if (chatPerchActive && cutsceneMode === "none") {
      triggerChatHop(0.55);
    }
  });

  window.addEventListener("sx-chat-talking", (e) => {
    chatBotTalking = Boolean(e.detail && e.detail.talking);
  });

  // Voice Intro Audio
  let introAudio = null;
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let audioMuted = false;

  if (ASSETS.introAudio) {
    introAudio = new Audio(ASSETS.introAudio);
    introAudio.preload = "auto";
    introAudio.crossOrigin = "anonymous";
  }

  function setupAnalyser() {
    if (!introAudio || analyser) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      const src = audioCtx.createMediaElementSource(introAudio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      src.connect(analyser);
      analyser.connect(audioCtx.destination);
    } catch {}
  }

  function finishIntroCutscene() {
    if (cutsceneMode !== "intro") return;
    clearTimeout(introFallbackTimer);
    if (introAudio) { introAudio.pause(); introAudio.currentTime = 0; }
    cutsceneMode = "none";
    bgmPausedForIntro = false;
    if (bgmAudio && !bgmUserMuted) {
      bgmAudio.volume = BGM_NORMAL_VOL;
      tryStartBgm();
    } else {
      updateBgmUi(false);
    }
    if (cutsceneHud) cutsceneHud.classList.remove("is-visible");
    setScrollLock(false);
    const act3 = document.getElementById("act-3");
    if (act3) setTimeout(() => scrollToElement(act3, 1.2), 120);
  }

  function startIntroCutscene() {
    if (introPlayed || cutsceneMode !== "none") return;
    introPlayed = true;
    cutsceneMode = "intro";
    bgmPausedForIntro = true;
    if (bgmAudio && !bgmAudio.paused) bgmAudio.pause();
    updateBgmUi(false);
    setScrollLock(true);

    if (cutsceneLabel) cutsceneLabel.textContent = "SAIXORA Assistant";
    if (cutsceneCap) {
      cutsceneCap.textContent = "Hi, I am your SAIXORA Assistant. Welcome to SAIXORA Technology \u2014 the parent company turning bold ideas into fast, reliable software, built around one belief: You Think, I Built. From lean digital ecosystems to flagship security platforms, everything here is engineered for real-world control with zero bloat. Let's explore SAIXORA Technology \u2014 come with me.";
    }
    if (eqBars) eqBars.style.display = "inline-flex";
    if (btnMuteVoice) btnMuteVoice.style.display = "inline-block";
    if (btnEnableVoice) btnEnableVoice.style.display = "none";
    if (cutsceneFill) cutsceneFill.style.width = "0%";
    if (cutsceneHud) cutsceneHud.classList.add("is-visible");

    if (introAudio) {
      setupAnalyser();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      introAudio.muted = audioMuted;
      introAudio.currentTime = 0;
      introAudio.onended = finishIntroCutscene;
      const playPromise = introAudio.play();
      if (playPromise) {
        playPromise.catch(() => {
          if (btnEnableVoice) btnEnableVoice.style.display = "inline-block";
          if (cutsceneLabel) cutsceneLabel.textContent = "Tap to Enable Voice";
        });
      }
    } else {
      introFallbackTimer = setTimeout(finishIntroCutscene, 6000);
    }
  }

  if (btnStartTour) {
    btnStartTour.addEventListener("click", () => {
      primeBgmSilently();
      const act2 = document.getElementById("act-2");
      if (act2) window.scrollTo({ top: act2.offsetTop - 40, behavior: "smooth" });
      startIntroCutscene();
    });
  }

  if (btnEnableVoice) {
    btnEnableVoice.addEventListener("click", () => {
      primeBgmSilently();
      if (!introAudio) return;
      setupAnalyser();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      introAudio.play().then(() => {
        btnEnableVoice.style.display = "none";
        if (cutsceneLabel) cutsceneLabel.textContent = "SAIXORA Assistant";
      }).catch(() => {});
    });
  }

  if (btnMuteVoice) {
    btnMuteVoice.addEventListener("click", () => {
      audioMuted = !audioMuted;
      if (introAudio) introAudio.muted = audioMuted;
      btnMuteVoice.textContent = audioMuted ? "Unmute" : "Mute";
    });
  }

  // --- ACT 6: CLEAN 5-SECOND STAGE DROP ---
  const SPEED_LINES = Array.from({ length: 84 }, () => ({
    angle: Math.random() * Math.PI * 2,
    inner: 0.28 + Math.random() * 0.24,
    width: 1.0 + Math.random() * 2.5,
    speed: 0.75 + Math.random() * 1.45,
    cyan: Math.random() > 0.35
  }));

  function resizeSpeedCanvas() {
    if (!speedCanvas) return;
    speedCanvas.width = window.innerWidth;
    speedCanvas.height = window.innerHeight;
  }
  resizeSpeedCanvas();

  function drawSpeedLines(intensity, elapsed) {
    if (!speedCtx || !speedCanvas) return;
    const w = speedCanvas.width, h = speedCanvas.height;
    speedCtx.clearRect(0, 0, w, h);
    if (intensity <= 0.02) return;

    const cx = w * 0.5, cy = h * 0.48;
    const maxR = Math.hypot(w, h) * 0.62;

    for (const ln of SPEED_LINES) {
      const pulse = 0.52 + 0.48 * Math.sin(elapsed * 24 * ln.speed + ln.angle * 5);
      const r0 = maxR * (ln.inner + 0.07 * pulse);
      const r1 = maxR * 1.08;
      speedCtx.beginPath();
      speedCtx.moveTo(cx + Math.cos(ln.angle) * r0, cy + Math.sin(ln.angle) * r0);
      speedCtx.lineTo(cx + Math.cos(ln.angle) * r1, cy + Math.sin(ln.angle) * r1);
      speedCtx.strokeStyle = ln.cyan
        ? `rgba(56, 212, 255, ${(0.52 * intensity * pulse).toFixed(3)})`
        : `rgba(240, 246, 255, ${(0.58 * intensity * pulse).toFixed(3)})`;
      speedCtx.lineWidth = ln.width;
      speedCtx.stroke();
    }
  }

  function finishFallCutscene() {
    if (cutsceneMode !== "fall") return;
    cutsceneMode = "none";
    document.body.classList.remove("is-falling-stage");
    canvas.classList.remove("is-falling-blur");
    fallStreaksGroup.visible = false;
    if (speedCanvas) speedCanvas.classList.remove("is-active");
    drawSpeedLines(0, 0);
    setScrollLock(false);
    const act7 = document.getElementById("act-7");
    if (act7) setTimeout(() => scrollToElement(act7, 0.9), 80);
  }

  function startFallCutscene() {
    if (cutsceneMode !== "none") return;
    fallPlayed = true;
    fallElapsed = 0;
    cutsceneMode = "fall";
    setScrollLock(true);
    if (cutsceneHud) cutsceneHud.classList.remove("is-visible");
    document.body.classList.add("is-falling-stage");
  }

  if (btnSkipCut) {
    btnSkipCut.addEventListener("click", () => {
      if (cutsceneMode === "intro") finishIntroCutscene();
      else if (cutsceneMode === "fall") finishFallCutscene();
    });
  }

  if (btnFallSkip) {
    btnFallSkip.addEventListener("click", finishFallCutscene);
  }

  // =========================================================================
  // 9. SCROLL & POINTER SAMPLING
  // =========================================================================
  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });

  let rawScroll = 0;
  let targetProgress = 0;
  let smoothProgress = 0;

  function sampleScroll() {
    const rect = stageEl.getBoundingClientRect();
    const scrollable = Math.max(1, stageEl.offsetHeight - window.innerHeight);
    rawScroll = -rect.top / scrollable;

    if (chapterRail) chapterRail.classList.toggle("is-hidden", rawScroll > 1.02);
    if (heroTopIntro) heroTopIntro.classList.toggle("is-gone", rawScroll > 0.045);

    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progressRail && docH > 0) {
      progressRail.style.width = `${Math.max(0, Math.min(100, (window.scrollY / docH) * 100)).toFixed(2)}%`;
    }

    let actIdx = 0;
    const mid = window.innerHeight * 0.46;
    actSections.forEach((sec, i) => {
      if (sec.getBoundingClientRect().top <= mid) actIdx = i;
    });
    const activeId = actSections[actIdx] ? actSections[actIdx].id : "act-1";
    const railTarget = activeId === "act-6" ? "#act-7" : "#" + activeId;
    railLinks.forEach((item) => item.classList.toggle("active", item.getAttribute("href") === railTarget));

    if (!introPlayed && rawScroll > 0.055 && rawScroll < 0.22 && cutsceneMode === "none") {
      startIntroCutscene();
    }

    const act6 = document.getElementById("act-6");
    if (!fallPlayed && act6 && cutsceneMode === "none") {
      const r6 = act6.getBoundingClientRect();
      if (r6.top < window.innerHeight * 0.55 && r6.bottom > window.innerHeight * 0.35) {
        startFallCutscene();
      }
    }

    // Trigger End-of-Scroll Jump onto the Chat Box once user scrolls past Act 7
    if (cutsceneMode === "none") {
      if (!chatPerchActive && rawScroll >= 1.005) {
        chatPerchActive = true;
        document.body.classList.add("is-chat-perched");
        triggerChatHop(0.92);
      } else if (chatPerchActive && rawScroll < 0.94) {
        chatPerchActive = false;
        chatHopActive = false;
        document.body.classList.remove("is-chat-perched");
      }
    }

    const act4 = document.getElementById("act-4");
    if (act4 && stepCards.length > 0) {
      const r4 = act4.getBoundingClientRect();
      if (r4.top < window.innerHeight * 0.85 && r4.bottom > window.innerHeight * 0.15) {
        let best = 0, bestDist = Infinity;
        stepCards.forEach((card, i) => {
          const rc = card.getBoundingClientRect();
          const d = Math.abs(rc.top + rc.height * 0.5 - window.innerHeight * 0.5);
          if (d < bestDist) { bestDist = d; best = i; }
        });
        setPhoneScreen(best);
      }
    }

    return Math.max(0, Math.min(1, rawScroll));
  }

  window.addEventListener("scroll", () => { targetProgress = sampleScroll(); }, { passive: true });
  targetProgress = sampleScroll();

  function band(p, a, b, c, d) {
    if (p <= a || p >= d) return 0;
    if (p >= b && p <= c) return 1;
    const t = p < b ? (p - a) / (b - a) : (d - p) / (d - c);
    return t * t * (3 - 2 * t);
  }

  window.addEventListener("resize", () => {
    isMobile = window.innerWidth <= 860;
    isPortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 900;
    camera.fov = isMobile ? BASE_FOV_MOBILE : BASE_FOV_DESKTOP;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.85));
    renderer.setSize(window.innerWidth, window.innerHeight);
    resizeSpeedCanvas();
  });

  // =========================================================================
  // 10. MAIN 60-120HZ ANIMATION LOOP
  // =========================================================================
  const clock = new THREE.Clock();
  let lastNow = performance.now();
  let blinkTimer = 2.8;
  let isHidden = false;

  document.addEventListener("visibilitychange", () => {
    isHidden = document.hidden;
    if (!isHidden) { lastNow = performance.now(); clock.getDelta(); }
  });

  function animate(now) {
    requestAnimationFrame(animate);
    if (isHidden) return;
    if (lenis) lenis.raf(now);

    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const elapsed = clock.getElapsedTime();

    const damp = 1 - Math.exp(-7.0 * dt);
    const pDamp = 1 - Math.exp(-5.5 * dt);

    if (!isScrollLocked) targetProgress = sampleScroll();
    smoothProgress += (targetProgress - smoothProgress) * damp;
    pointer.x += (pointer.tx - pointer.x) * pDamp;
    pointer.y += (pointer.ty - pointer.y) * pDamp;

    const p = smoothProgress;

    // --- VOICE & CHAT LIP-SYNC ---
    let mouthAmp = 0;
    if (cutsceneMode === "intro" && introAudio) {
      if (introAudio.duration > 0 && cutsceneFill) {
        cutsceneFill.style.width = `${Math.min(100, (introAudio.currentTime / introAudio.duration) * 100).toFixed(1)}%`;
      }
      if (!introAudio.paused && analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 2; i < 24; i++) sum += freqData[i];
        mouthAmp = Math.min(1, (sum / 22) / 95);
      } else if (!introAudio.paused) {
        mouthAmp = 0.35 + 0.35 * Math.abs(Math.sin(elapsed * 14));
      }
    } else if (chatPerchActive && chatBotTalking) {
      mouthAmp = 0.28 + 0.34 * Math.abs(Math.sin(elapsed * 13));
    }

    // --- CLEAN 5-SECOND FALL TIMELINE ---
    let fallSubPhase = "none";
    let fallYOffset = 0;
    let fallTiltZ = 0;
    let camShakeX = 0, camShakeY = 0;
    const baseFov = isMobile ? BASE_FOV_MOBILE : BASE_FOV_DESKTOP;
    let targetFov = baseFov;

    if (cutsceneMode === "fall") {
      fallElapsed += dt;
      const JUMP_END = 0.90;
      const DROP_END = 2.55;
      const LAND_END = 3.70;

      if (fallElapsed < JUMP_END) {
        fallSubPhase = "jump";
        const jt = fallElapsed / JUMP_END;
        fallYOffset = Math.sin(jt * Math.PI) * 1.15;
        fallStreaksGroup.visible = false;
      } else if (fallElapsed < DROP_END) {
        fallSubPhase = "drop";
        const dropT = (fallElapsed - JUMP_END) / (DROP_END - JUMP_END);
        canvas.classList.add("is-falling-blur");
        if (speedCanvas) speedCanvas.classList.add("is-active");
        drawSpeedLines(0.95, elapsed);

        fallStreaksGroup.visible = true;
        for (const st of fallStreakMeshes) {
          st.position.y += st.userData.speed * dt;
          if (st.position.y > 8.5) st.position.y = -8.5;
        }

        targetFov = baseFov + 10 * Math.sin(Math.min(1, dropT * 1.25) * Math.PI * 0.5);
        fallYOffset = 0.32 + Math.sin(elapsed * 7.5) * 0.14;
        fallTiltZ = Math.sin(elapsed * 3.8) * 0.08;
        camShakeX = (Math.random() - 0.5) * 0.055;
        camShakeY = (Math.random() - 0.5) * 0.055;
      } else if (fallElapsed < LAND_END) {
        fallSubPhase = "land";
        canvas.classList.remove("is-falling-blur");
        fallStreaksGroup.visible = false;
        if (speedCanvas) speedCanvas.classList.remove("is-active");
        drawSpeedLines(0, elapsed);
        const lt = (fallElapsed - DROP_END) / (LAND_END - DROP_END);
        shockRing.scale.setScalar(1 + lt * 8.0);
        shockRingMat.opacity = Math.max(0, (1 - lt) * 0.9);
      } else {
        shockRingMat.opacity = 0;
        finishFallCutscene();
      }
    } else {
      shockRingMat.opacity = 0;
      fallStreaksGroup.visible = false;
    }

    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, damp);
      camera.updateProjectionMatrix();
    }

    // --- CHARACTER ANIMATION STATE ---
    if (mixer) {
      if (cutsceneMode === "fall") {
        if (fallSubPhase === "jump" && actions.jump) playAnimation("jump", 0.14, true);
        else if (fallSubPhase === "drop") {
          if (actions.falling) playAnimation("falling", 0.18, false);
          else if (actions.jump) playAnimation("jump", 0.14, false);
        } else if (fallSubPhase === "land") {
          if (actions.landing) playAnimation("landing", 0.12, true);
          else playAnimation("idle", 0.25, false);
        }
      } else if (chatPerchActive) {
        if (chatHopActive) {
          if (actions.jump) playAnimation("jump", 0.14, true);
        } else if (actions.sitting) {
          playAnimation("sitting", 0.28, false);
        } else {
          playAnimation("idle", 0.28, false);
        }
      } else if (cutsceneMode === "intro" || p < 0.08) {
        if (actions.sitting) playAnimation("sitting", 0.35, false);
        else playAnimation("idle", 0.3, false);
      } else if (p < 0.15) {
        if (actions.stand_up) playAnimation("stand_up", 0.3, true);
        else playAnimation("idle", 0.3, false);
      } else if (p < 0.21) {
        if (actions.walk) playAnimation("walk", 0.35, false);
      } else if (p < 0.65) {
        if (actions.present) playAnimation("present", 0.4, false);
        else playAnimation("idle", 0.4, false);
      } else if (p < 0.86) {
        if (actions.idle) playAnimation("idle", 0.4, false);
      } else {
        if (actions.thanking) playAnimation("thanking", 0.45, false);
        else playAnimation("idle", 0.45, false);
      }
      mixer.update(dt);
    }

    // --- VRM LIP-SYNC, BLINK & HAIR PHYSICS ---
    if (activeVrm) {
      if (activeVrm.expressionManager) {
        blinkTimer -= dt;
        let blinkVal = 0;
        if (blinkTimer < 0.14 && blinkTimer > 0) blinkVal = Math.sin((blinkTimer / 0.14) * Math.PI);
        else if (blinkTimer <= 0) blinkTimer = 3.0 + Math.random() * 2.5;
        activeVrm.expressionManager.setValue("blink", blinkVal);

        activeVrm.expressionManager.setValue("aa", mouthAmp * 0.85);
        activeVrm.expressionManager.setValue("oh", mouthAmp * 0.32 * Math.abs(Math.sin(elapsed * 9)));
        activeVrm.expressionManager.setValue("ih", mouthAmp * 0.22);
      }
      activeVrm.update(dt);
    }

    // --- PROCEDURAL MOTION FOR UNRIGGED GLB CHARACTER (murgi.glb) ---
    if (activeStaticChar) {
      let offY = 0;
      let rotX = 0;
      let rotZ = 0;
      let sx = 1, sy = 1, sz = 1;

      if (cutsceneMode === "fall") {
        if (fallSubPhase === "drop") {
          offY = Math.sin(elapsed * 14) * 0.04;
          rotX = Math.sin(elapsed * 5.2) * 0.24;
          rotZ = Math.sin(elapsed * 8.5) * 0.22;
          sx = 0.94; sy = 1.09; sz = 0.94;
        } else if (fallSubPhase === "land") {
          sx = 1.16; sy = 0.80; sz = 1.16;
        } else {
          sx = 0.92; sy = 1.12; sz = 0.92;
        }
      } else if (chatPerchActive) {
        if (chatHopActive) {
          sx = 0.92; sy = 1.12; sz = 0.92;
        } else {
          const br = Math.sin(elapsed * 3.4) * 0.022;
          offY = mouthAmp * 0.08;
          rotX = -mouthAmp * 0.08;
          sx = 1 - br * 0.5;
          sy = 1 + br + mouthAmp * 0.05;
          sz = 1 - br * 0.5;
        }
      } else if (cutsceneMode === "intro") {
        offY = mouthAmp * 0.09;
        rotX = -mouthAmp * 0.1;
        rotZ = Math.sin(elapsed * 3.0) * 0.04;
        sy = 1 + mouthAmp * 0.06;
        sx = 1 - mouthAmp * 0.03;
        sz = 1 - mouthAmp * 0.03;
      } else if (p >= 0.15 && p < 0.21) {
        offY = Math.abs(Math.sin(elapsed * 9.5)) * 0.14;
        rotZ = Math.sin(elapsed * 9.5) * 0.10;
      } else if (p >= 0.21 && p < 0.65) {
        offY = Math.sin(elapsed * 4.2) * 0.035;
        rotX = Math.sin(elapsed * 2.1) * 0.05;
        rotZ = Math.sin(elapsed * 1.8) * 0.03;
      } else if (p >= 0.86) {
        rotX = 0.22 + Math.sin(elapsed * 2.4) * 0.10;
        offY = Math.sin(elapsed * 2.4) * 0.02;
      } else {
        const br = Math.sin(elapsed * 2.6) * 0.024;
        sx = 1 - br * 0.5;
        sy = 1 + br;
        sz = 1 - br * 0.5;
        rotZ = Math.sin(elapsed * 1.4) * 0.03;
      }

      activeStaticChar.position.y = THREE.MathUtils.lerp(activeStaticChar.position.y, offY, 0.25);
      activeStaticChar.rotation.x = THREE.MathUtils.lerp(activeStaticChar.rotation.x, rotX, 0.2);
      activeStaticChar.rotation.y = MURGI_YAW_OFFSET;
      activeStaticChar.rotation.z = THREE.MathUtils.lerp(activeStaticChar.rotation.z, rotZ, 0.2);
      activeStaticChar.scale.lerp(new THREE.Vector3(sx, sy, sz), 0.22);
    }

    // --- 3D TITLE & LOGO (Hidden during fall & chat perch) ---
    const wTitle = (cutsceneMode === "fall" || chatPerchActive) ? 0 : (cutsceneMode === "intro" ? 1 : band(p, -0.1, 0.0, 0.09, 0.17));
    titleGroup.visible = wTitle > 0.01;
    heroLogoGroup.visible = wTitle > 0.01;
    const viewAspect = window.innerWidth / Math.max(1, window.innerHeight);
    const portraitBaseTitle = Math.min(0.56, Math.max(0.42, viewAspect * 1.12));
    const tScale = (isPortrait ? portraitBaseTitle : (isMobile ? 0.58 : 0.96)) * (0.65 + 0.35 * wTitle);

    if (titleGroup.visible) {
      titleGroup.scale.setScalar(tScale);
      titleGroup.position.set(pointer.x * 0.12, (isPortrait ? 0.42 : 0.02) - (1 - wTitle) * 1.4, -0.12);
      titleGroup.rotation.y = pointer.x * 0.09;
      titleGroup.rotation.x = -pointer.y * 0.04;

      heroLogoGroup.scale.setScalar((isPortrait ? 0.60 : (isMobile ? 0.68 : 0.95)) * wTitle);
      heroLogoGroup.position.set(pointer.x * 0.06, (isPortrait ? 1.05 : 0.72) + Math.sin(elapsed * 1.1) * 0.08, -1.7);
      heroLogoMat.opacity = 0.82 * wTitle;
    }

    // Calibrate scale-invariant hip offset while sitting in Act 1
    if (activeVrm && currentActionKey === "sitting" && !chatPerchActive && (p < 0.09 || cutsceneMode === "intro")) {
      charPivot.updateMatrixWorld(true);
      const hipsNode = activeVrm.humanoid?.getNormalizedBoneNode("hips");
      if (hipsNode && charPivot.scale.y > 0.1) {
        hipsNode.getWorldPosition(tmpHipPos);
        const unitRaw = (tmpHipPos.y - charPivot.position.y) / charPivot.scale.y;
        if (unitRaw > 0.2 && unitRaw < 1.5) {
          seatedHipOffsetUnit = THREE.MathUtils.lerp(seatedHipOffsetUnit, unitRaw - 0.13, 0.18);
        }
      }
    }

    const heroCharScale = isPortrait ? 0.64 : (isMobile ? 0.74 : 0.94);
    const seatX = titleGroup.position.x + seatMetrics.x * tScale;
    const seatY = titleGroup.position.y + seatMetrics.topY * tScale - seatedHipOffsetUnit * heroCharScale;
    const seatZ = titleGroup.position.z + seatMetrics.z * tScale;

    // --- CAMERA UPDATE (Updated BEFORE chat-perch screen-to-world projection) ---
    const portraitCamZ = Math.min(10.4, Math.max(8.8, 4.35 / Math.max(0.40, viewAspect)));
    const stageFloorY  = isPortrait ? 0.56 : -1.05;

    let targetCamX = (isPortrait ? pointer.x * 0.1 : pointer.x * 0.28) + camShakeX;
    let targetCamY = isPortrait
      ? THREE.MathUtils.lerp(0.62, 0.42, Math.min(1, p * 2.2)) + camShakeY
      : THREE.MathUtils.lerp(isMobile ? 0.78 : 0.8, 0.18, Math.min(1, p * 2.4)) + pointer.y * 0.16 + camShakeY;
    let targetCamZ = isPortrait ? portraitCamZ : (isMobile ? 9.0 : 7.15);
    let lookX = 0;
    let lookY = isPortrait
      ? THREE.MathUtils.lerp(0.26, 0.20, Math.min(1, p * 2.0))
      : THREE.MathUtils.lerp(0.24, -0.1, Math.min(1, p * 2.0));

    if (chatPerchActive) {
      targetCamX = 0;
      targetCamY = 0;
      targetCamZ = isPortrait ? portraitCamZ : (isMobile ? 9.0 : 7.15);
      lookX = 0;
      lookY = 0;
    } else if (cutsceneMode === "intro") {
      targetCamX = seatX * 0.55 + pointer.x * 0.12;
      targetCamY = seatY + (isPortrait ? 0.90 : 1.05);
      targetCamZ = isPortrait ? 5.65 : (isMobile ? 5.1 : 4.25);
      lookX = seatX * 0.82;
      lookY = seatY + (isPortrait ? 0.74 : 0.92);
    } else if (cutsceneMode === "fall") {
      targetCamX = camShakeX;
      targetCamY = (fallSubPhase === "drop" ? 0.22 : (isPortrait ? 0.35 : 0.15)) + camShakeY;
      targetCamZ = fallSubPhase === "drop" ? (isPortrait ? 6.2 : (isMobile ? 5.8 : 4.65)) : (isPortrait ? 7.6 : (isMobile ? 7.2 : 5.8));
      lookX = 0;
      lookY = fallSubPhase === "drop" ? 0.12 : (isPortrait ? 0.15 : -0.15);
    }

    camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), chatPerchActive ? 0.3 : damp);
    camera.lookAt(lookX, lookY, 0);
    camera.updateMatrixWorld(true);

    // --- CHARACTER POSITION, SCALE & END-OF-SCROLL JUMP TO CHAT BOX ---
    let cx = seatX, cy = seatY, cz = seatZ, cyaw = seatMetrics.yaw;
    let targetCharScale = heroCharScale;

    if (chatPerchActive) {
      const anchor = getChatTargetScreenAnchor();
      const perchZ = 1.65;
      const worldTarget = screenToWorldAtZ(anchor.x, anchor.y, perchZ);
      targetCharScale = anchor.scale;

      const landX = worldTarget.x;
      const landY = worldTarget.y - seatedHipOffsetUnit * targetCharScale;
      const landZ = perchZ;

      if (chatHopActive) {
        chatHopTime += dt;
        const u = Math.min(1, chatHopTime / chatHopDuration);
        const ease = u * u * (3 - 2 * u);
        const arcHeight = Math.sin(u * Math.PI) * 1.25;

        cx = THREE.MathUtils.lerp(chatHopStart.x, landX, ease);
        cy = THREE.MathUtils.lerp(chatHopStart.y, landY, ease) + arcHeight;
        cz = THREE.MathUtils.lerp(chatHopStart.z, landZ, ease);
        cyaw = anchor.yaw;

        charPivot.position.set(cx, cy, cz);
        charPivot.scale.setScalar(THREE.MathUtils.lerp(charPivot.scale.x, targetCharScale, 0.16));
        if (u >= 1) {
          chatHopActive = false;
        }
      } else {
        const followRate = window.SX_CHAT_DRAGGING ? 0.92 : 0.38;
        charPivot.position.lerp(new THREE.Vector3(landX, landY, landZ), followRate);
        charPivot.scale.setScalar(THREE.MathUtils.lerp(charPivot.scale.x, targetCharScale, 0.22));
        cyaw = anchor.yaw + pointer.x * 0.14;
      }

      charPivot.rotation.y = THREE.MathUtils.lerp(charPivot.rotation.y, cyaw, damp);
      charPivot.rotation.z = THREE.MathUtils.lerp(charPivot.rotation.z, 0, damp);
    } else {
      if (cutsceneMode === "fall") {
        cx = 0;
        cy = (fallSubPhase === "drop" ? (isPortrait ? -0.35 : -0.68) : stageFloorY) + fallYOffset;
        cz = 0.55;
        cyaw = fallSubPhase === "drop" ? Math.sin(elapsed * 1.8) * 0.22 : 0.0;
        if (isPortrait) targetCharScale = 0.74;
      } else if (cutsceneMode === "intro" || p < 0.09) {
        cx = seatX; cy = seatY; cz = seatZ;
        cyaw = seatMetrics.yaw + pointer.x * 0.12;
      } else if (p < 0.18) {
        const t = (p - 0.09) / 0.09;
        const e = t * t * (3 - 2 * t);
        cx = THREE.MathUtils.lerp(seatX, isPortrait ? -0.82 : (isMobile ? -0.45 : -2.1), e);
        cy = THREE.MathUtils.lerp(seatY, stageFloorY, e);
        cz = THREE.MathUtils.lerp(seatZ, 0.45, e);
        cyaw = THREE.MathUtils.lerp(seatMetrics.yaw, 0.45, e);
      } else if (p < 0.34) {
        cx = isPortrait ? -0.82 : (isMobile ? -0.68 : -2.55);
        cy = stageFloorY;
        cz = isPortrait ? 0.48 : 0.58;
        cyaw = 0.50 + pointer.x * 0.1;
        if (isPortrait) targetCharScale = 0.62;
      } else if (p < 0.65) {
        cx = isPortrait ? -0.80 : (isMobile ? -0.82 : -2.35);
        cy = isPortrait ? stageFloorY : (isMobile ? -0.88 : -1.05);
        cz = isPortrait ? 0.48 : 0.55;
        cyaw = 0.52 + pointer.x * 0.1;
        if (isPortrait) targetCharScale = 0.62;
      } else if (p < 0.79) {
        cx = isPortrait ? 0.0 : (isMobile ? -0.78 : -2.55);
        cy = isPortrait ? (stageFloorY + 0.08) : -1.05;
        cz = 0.56;
        cyaw = isPortrait ? (0.08 + pointer.x * 0.1) : (0.42 + pointer.x * 0.12);
        if (isPortrait) targetCharScale = 0.68;
      } else if (p < 0.87) {
        cx = 0; cy = stageFloorY; cz = 0.45; cyaw = 0;
        if (isPortrait) targetCharScale = 0.68;
      } else {
        cx = isPortrait ? 0.0 : (isMobile ? -0.85 : -2.75);
        cy = isPortrait ? (stageFloorY + 0.10) : -1.05;
        cz = 0.55;
        cyaw = isPortrait ? (0.08 + pointer.x * 0.1) : (0.48 + pointer.x * 0.12);
        if (isPortrait) targetCharScale = 0.64;
      }

      charPivot.position.lerp(new THREE.Vector3(cx, cy, cz), (p < 0.09 || cutsceneMode === "fall") ? 0.32 : damp * 1.15);
      charPivot.rotation.y = THREE.MathUtils.lerp(charPivot.rotation.y, cyaw, damp);
      charPivot.rotation.z = THREE.MathUtils.lerp(charPivot.rotation.z, fallTiltZ, damp);
      charPivot.scale.setScalar(THREE.MathUtils.lerp(charPivot.scale.x, targetCharScale, 0.18));
    }

    // --- STAGE PROPS (Framed in Upper Stage on Portrait Phones) ---
    const wBoard = (cutsceneMode === "none" && !chatPerchActive) ? band(p, 0.15, 0.21, 0.31, 0.37) : 0;
    boardGroup.visible = wBoard > 0.01;
    if (boardGroup.visible) {
      if (isPortrait) {
        boardGroup.position.set(0.46, stageFloorY + 0.86, 0.16);
        boardGroup.scale.setScalar(0.46 * (0.45 + 0.55 * wBoard));
        boardGroup.rotation.y = -0.10 + pointer.x * 0.06;
      } else {
        boardGroup.position.set(isMobile ? 0.34 : -0.92, isMobile ? 0.76 : 0.16, 0.28);
        boardGroup.scale.setScalar((isMobile ? 0.58 : 0.96) * (0.45 + 0.55 * wBoard));
        boardGroup.rotation.y = -0.14 + pointer.x * 0.09;
      }
    }

    const wPhone = (cutsceneMode === "none" && !chatPerchActive) ? band(p, 0.33, 0.39, 0.61, 0.67) : 0;
    devicePivot.visible = wPhone > 0.01;
    if (devicePivot.visible) {
      if (isPortrait) {
        devicePivot.position.set(0.50, stageFloorY + 0.88 + Math.sin(elapsed * 1.2) * 0.04, 0.52);
        devicePivot.scale.setScalar(0.56 * (0.45 + 0.55 * wPhone));
        devicePivot.rotation.y = -0.20 + pointer.x * 0.12;
        devicePivot.rotation.x = -0.04;
      } else {
        devicePivot.position.set(
          (isMobile ? 0.52 : -0.82) + pointer.x * 0.1,
          (isMobile ? 0.55 : 0.12) + Math.sin(elapsed * 1.2) * 0.06,
          0.65
        );
        devicePivot.scale.setScalar((isMobile ? 0.66 : 0.98) * (0.45 + 0.55 * wPhone));
        devicePivot.rotation.y = -0.26 + pointer.x * 0.18;
        devicePivot.rotation.x = -0.04 - pointer.y * 0.1;
      }
    }

    const hideStage = (cutsceneMode === "fall" && fallSubPhase === "drop") || chatPerchActive;
    const wFloor = hideStage ? 0 : band(p, 0.1, 0.18, 1.08, 1.2);
    gridHelper.material.opacity = wFloor * 0.24;
    runwayMat.opacity = wFloor * 0.72;
    railGlowMat.opacity = wFloor * 0.45;
    floorGroup.position.y = THREE.MathUtils.lerp(floorGroup.position.y, stageFloorY, damp);
    floorGroup.position.z = ((elapsed * (p >= 0.14 && p < 0.22 ? 1.65 : 0.24)) % 0.76);
    shockRing.position.y = floorGroup.position.y + 0.03;

    eclipseGroup.visible = !hideStage;
    eclipseMat.uniforms.uTime.value = elapsed;
    eclipseGroup.position.set(
      Math.sin(p * Math.PI * 2.0) * (isPortrait ? 0.35 : (isMobile ? 0.55 : 1.45)) + pointer.x * 0.2,
      THREE.MathUtils.lerp(isPortrait ? -3.8 : -4.6, isPortrait ? -1.1 : -2.1, Math.sin(p * Math.PI)),
      -5.8
    );

    starField.visible = !chatPerchActive;
    starField.position.y = (cutsceneMode === "fall" && fallSubPhase === "drop") ? ((elapsed * 22) % 10) : 0;
    starField.rotation.y = elapsed * 0.014;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();