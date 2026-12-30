import * as THREE from "three";

(() => {
  "use strict";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (document.getElementById("menu-fx-canvas")) return;

  const NAV_HEIGHT = 128;
  const fxCanvas = document.createElement("canvas");
  fxCanvas.id = "menu-fx-canvas";
  fxCanvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(fxCanvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: fxCanvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance"
    });
  } catch {
    fxCanvas.remove();
    return;
  }

  let vw = window.innerWidth;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(vw, NAV_HEIGHT, false);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, vw, 0, -NAV_HEIGHT, -200, 200);
  camera.position.z = 100;

  // 1. Hover 3D Wireframe Ring + Soft Orbiting Particles
  const hoverGroup = new THREE.Group();
  hoverGroup.visible = false;
  scene.add(hoverGroup);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const hoverRing = new THREE.Mesh(new THREE.RingGeometry(18, 20.5, 40), ringMat);
  hoverGroup.add(hoverRing);

  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0x38d4ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(11, 12.6, 32), innerRingMat);
  hoverGroup.add(innerRing);

  const ORBIT_COUNT = 16;
  const orbitPos = new Float32Array(ORBIT_COUNT * 3);
  const orbitAngles = new Float32Array(ORBIT_COUNT);
  const orbitRadii = new Float32Array(ORBIT_COUNT);
  for (let i = 0; i < ORBIT_COUNT; i++) {
    orbitAngles[i] = (i / ORBIT_COUNT) * Math.PI * 2;
    orbitRadii[i] = 20 + (i % 3) * 5;
  }
  const orbitGeo = new THREE.BufferGeometry();
  orbitGeo.setAttribute("position", new THREE.BufferAttribute(orbitPos, 3));
  const orbitMat = new THREE.PointsMaterial({
    color: 0xe8f6ff,
    size: 3.2,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const orbitPoints = new THREE.Points(orbitGeo, orbitMat);
  hoverGroup.add(orbitPoints);

  // 2. Click / Hover Burst 3D Particle Pool
  const BURST_MAX = 72;
  const burstPos = new Float32Array(BURST_MAX * 3);
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    color: 0x7ae2ff,
    size: 3.6,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  scene.add(burstPoints);

  const particles = Array.from({ length: BURST_MAX }, () => ({
    x: -9999, y: -9999, vx: 0, vy: 0, life: 0, maxLife: 1
  }));
  let cursorIdx = 0;

  function spawnBurst(cx, cy, count = 18, speed = 135) {
    for (let i = 0; i < count; i++) {
      const p = particles[cursorIdx];
      cursorIdx = (cursorIdx + 1) % BURST_MAX;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.x = cx;
      p.y = -cy;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd;
      p.life = 1;
      p.maxLife = 0.36 + Math.random() * 0.28;
    }
    wakeLoop();
  }

  // Hover state & magnetic button tilt
  let hoveredEl = null;
  let targetX = 0, targetY = -40, targetW = 70, targetH = 32;
  let curX = 0, curY = -40, hoverAlpha = 0;
  let running = false;
  let lastT = performance.now();

  function updateTargetFromEl(el) {
    const r = el.getBoundingClientRect();
    if (r.top > NAV_HEIGHT) return false;
    targetX = r.left + r.width * 0.5;
    targetY = -(r.top + r.height * 0.5);
    targetW = Math.max(44, r.width);
    targetH = Math.max(24, r.height);
    return true;
  }

  const menuTargets = Array.from(
    document.querySelectorAll(".navbar .nav-links a, .navbar .btn-nav-white, .navbar #nav-toggle, .navbar .nav-brand")
  );

  menuTargets.forEach((el) => {
    el.classList.add("sx-menu-fx-item");

    el.addEventListener("pointerenter", () => {
      if (!updateTargetFromEl(el)) return;
      hoveredEl = el;
      curX = targetX;
      curY = targetY;
      spawnBurst(targetX, -targetY, 10, 90);
      wakeLoop();
    });

    el.addEventListener("pointermove", (e) => {
      if (hoveredEl !== el) return;
      const r = el.getBoundingClientRect();
      const rx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      const ry = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      el.style.transform = `perspective(320px) rotateX(${(-ry * 8).toFixed(2)}deg) rotateY(${(rx * 10).toFixed(2)}deg) translateY(-1px)`;
      targetX = r.left + r.width * 0.5 + rx * 6;
      targetY = -(r.top + r.height * 0.5 + ry * 3);
    });

    el.addEventListener("pointerleave", () => {
      el.style.transform = "";
      if (hoveredEl === el) hoveredEl = null;
      wakeLoop();
    });

    el.addEventListener("pointerdown", () => {
      const r = el.getBoundingClientRect();
      spawnBurst(r.left + r.width * 0.5, r.top + r.height * 0.5, 22, 165);
    });
  });

  window.addEventListener("resize", () => {
    vw = window.innerWidth;
    camera.right = vw;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(vw, NAV_HEIGHT, false);
  });

  function wakeLoop() {
    if (running) return;
    running = true;
    lastT = performance.now();
    requestAnimationFrame(tick);
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now * 0.001;

    const wantAlpha = hoveredEl ? 1 : 0;
    hoverAlpha += (wantAlpha - hoverAlpha) * Math.min(1, dt * 11);

    if (hoveredEl) updateTargetFromEl(hoveredEl);
    curX += (targetX - curX) * Math.min(1, dt * 14);
    curY += (targetY - curY) * Math.min(1, dt * 14);

    hoverGroup.visible = hoverAlpha > 0.015;
    if (hoverGroup.visible) {
      hoverGroup.position.set(curX, curY, 0);
      const sx = Math.max(1, targetW / 44);
      const sy = Math.max(0.75, targetH / 38);
      hoverRing.scale.set(sx * (0.94 + 0.06 * Math.sin(t * 5)), sy, 1);
      hoverRing.rotation.z = t * 1.1;
      hoverRing.rotation.x = 0.55 + Math.sin(t * 2.4) * 0.14;
      ringMat.opacity = hoverAlpha * 0.42;

      innerRing.scale.set(sx * 0.78, sy * 0.85, 1);
      innerRing.rotation.z = -t * 1.8;
      innerRing.rotation.y = Math.sin(t * 3.1) * 0.35;
      innerRingMat.opacity = hoverAlpha * 0.52;

      const posAttr = orbitGeo.attributes.position;
      for (let i = 0; i < ORBIT_COUNT; i++) {
        const a = orbitAngles[i] + t * (1.7 + (i % 3) * 0.45);
        posAttr.setXYZ(
          i,
          Math.cos(a) * orbitRadii[i] * sx * 0.92,
          Math.sin(a) * orbitRadii[i] * sy * 0.55,
          Math.sin(a * 2) * 8
        );
      }
      posAttr.needsUpdate = true;
      orbitMat.opacity = hoverAlpha * 0.85;
    }

    let aliveCount = 0;
    const bAttr = burstGeo.attributes.position;
    for (let i = 0; i < BURST_MAX; i++) {
      const p = particles[i];
      if (p.life > 0) {
        p.life -= dt / p.maxLife;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
        if (p.life > 0) {
          aliveCount++;
          bAttr.setXYZ(i, p.x, p.y, 12);
        } else {
          bAttr.setXYZ(i, -9999, -9999, 0);
        }
      } else {
        bAttr.setXYZ(i, -9999, -9999, 0);
      }
    }
    bAttr.needsUpdate = true;
    burstMat.opacity = aliveCount > 0 ? 0.92 : 0;

    renderer.render(scene, camera);

    if (hoverAlpha > 0.015 || aliveCount > 0 || hoveredEl) {
      requestAnimationFrame(tick);
    } else {
      running = false;
      renderer.clear();
    }
  }
})();