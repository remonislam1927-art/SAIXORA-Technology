import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";

(() => {
  "use strict";

  // Strictly for subpages only — never run on Home page
  if (document.getElementById("experience-3d")) return;

  const canvas = document.getElementById("subpage-webgl-canvas");
  if (!canvas) return;

  let isMobile = window.innerWidth <= 860;

  // Browser Cache API helper -> instant loading when navigating between pages
  const CACHE_NAME = "saixora-3d-v1";
  async function resolveCachedUrl(relUrl) {
    try {
      if ("caches" in window) {
        const absUrl = new URL(relUrl, window.location.href).href;
        const cache = await caches.open(CACHE_NAME);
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

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    isMobile ? 46 : 36,
    window.innerWidth / window.innerHeight,
    0.1,
    80
  );
  camera.position.set(0, 0, isMobile ? 8.8 : 7.15);
  camera.lookAt(0, 0, 0);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  scene.add(new THREE.AmbientLight(0xd2e2ff, 0.86));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(3.2, 5.5, 6.0);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x38d4ff, 9, 18, 1.5);
  rimLight.position.set(-3.5, 2.0, 3.0);
  scene.add(rimLight);

  // Subtle matte-dark circular pad under her feet while walking in place
  const walkPad = new THREE.Group();
  const padDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 40),
    new THREE.MeshBasicMaterial({ color: 0x0d0e12, transparent: true, opacity: 0.72 })
  );
  padDisc.rotation.x = -Math.PI / 2;
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(0.44, 0.48, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
  );
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.y = 0.005;
  walkPad.add(padDisc, padRing);
  scene.add(walkPad);

  const charPivot = new THREE.Group();
  scene.add(charPivot);

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/");
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);
  gltfLoader.register((parser) => new VRMLoaderPlugin(parser));
  const fbxLoader = new FBXLoader();

  let activeVrm = null;
  let mixer = null;
  const actions = {};
  let currentActionKey = "";
  let seatedHipOffsetUnit = 0.66;
  const tmpHipPos = new THREE.Vector3();

  // State: walking in place at corner vs perched on chat popup grid line
  let chatOpen = false;
  let hopActive = false;
  let hopTime = 0;
  let hopDuration = 0.78;
  const hopStart = new THREE.Vector3();
  let chatTalking = false;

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
        // Keep X and Z at 0 so she walks strictly in one place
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

  function playAnimation(key, fadeDuration = 0.25, loopOnce = false) {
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

  const tmpProj = new THREE.Vector3();
  const tmpDir  = new THREE.Vector3();
  const tmpOut  = new THREE.Vector3();

  function screenToWorldAtZ(px, py, targetZ) {
    const ndcX = (px / window.innerWidth) * 2 - 1;
    const ndcY = -(py / window.innerHeight) * 2 + 1;
    tmpProj.set(ndcX, ndcY, 0.5).unproject(camera);
    tmpDir.copy(tmpProj).sub(camera.position).normalize();
    const dist = (targetZ - camera.position.z) / (tmpDir.z || -1);
    return tmpOut.copy(camera.position).addScaledVector(tmpDir, dist);
  }

  function getWalkAnchor() {
    const x = isMobile ? 64 : 112;
    const y = window.innerHeight - (isMobile ? 28 : 42);
    return { x, y, z: 1.4, scale: isMobile ? 0.54 : 0.72, yaw: 0.34 };
  }

  function getChatGridAnchor() {
    const popupEl = document.getElementById("sx-chat-popup");
    if (popupEl) {
      const r = popupEl.getBoundingClientRect();
      return {
        x: r.right - 72,
        y: r.top + 3,
        z: 1.65,
        scale: isMobile ? 0.35 : 0.43,
        yaw: -0.22
      };
    }
    return { x: window.innerWidth - 110, y: window.innerHeight - 360, z: 1.65, scale: 0.42, yaw: -0.22 };
  }

  function triggerHop(duration = 0.75) {
    hopActive = true;
    hopTime = 0;
    hopDuration = duration;
    hopStart.copy(charPivot.position);
    if (actions.jump) playAnimation("jump", 0.12, true);
  }

  window.addEventListener("sx-chat-state", (e) => {
    const nextOpen = Boolean(e.detail && e.detail.open);
    if (nextOpen === chatOpen) return;
    chatOpen = nextOpen;
    document.body.classList.toggle("is-chat-perched", chatOpen);
    triggerHop(chatOpen ? 0.76 : 0.65);
  });

  window.addEventListener("sx-chat-talking", (e) => {
    chatTalking = Boolean(e.detail && e.detail.talking);
  });

  // Prioritize walk first, then jump & sitting
  const SUBPAGE_ANIMS = [
    { key: "walk",    file: "../assets/models/character/girl_walk.fbx" },
    { key: "jump",    file: "../assets/models/character/girl_jump.fbx" },
    { key: "sitting", file: "../assets/models/character/girl_sitting.fbx" },
    { key: "idle",    file: "../assets/models/character/girl_idle.fbx" }
  ];

  resolveCachedUrl("../assets/models/character/girl.vrm").then(({ url, revoke }) => {
    gltfLoader.load(url, (gltf) => {
      if (revoke) URL.revokeObjectURL(url);
      const vrm = gltf.userData.vrm;
      if (!vrm) return;

      if (VRMUtils.removeUnnecessaryVertices) VRMUtils.removeUnnecessaryVertices(gltf.scene);
      if (VRMUtils.combineSkeletons) VRMUtils.combineSkeletons(gltf.scene);
      VRMUtils.rotateVRM0(vrm);
      vrm.scene.traverse((obj) => { if (obj.isMesh) obj.frustumCulled = false; });

      const box = new THREE.Box3().setFromObject(vrm.scene);
      const sz = new THREE.Vector3();
      box.getSize(sz);
      vrm.scene.scale.setScalar(1.66 / (sz.y || 1.6));

      // Relax arms immediately so zero T-pose flash occurs while walk.fbx streams
      const lArm = vrm.humanoid?.getNormalizedBoneNode("leftUpperArm");
      const rArm = vrm.humanoid?.getNormalizedBoneNode("rightUpperArm");
      if (lArm) lArm.rotation.z = 1.15;
      if (rArm) rArm.rotation.z = -1.15;

      activeVrm = vrm;
      charPivot.add(vrm.scene);
      mixer = new THREE.AnimationMixer(vrm.scene);
      if (vrm.expressionManager) vrm.expressionManager.setValue("happy", 0.16);

      // Snap straight to corner walk anchor on frame 1
      const initA = getWalkAnchor();
      const initW = screenToWorldAtZ(initA.x, initA.y, initA.z);
      charPivot.position.set(initW.x, initW.y, initA.z);
      charPivot.scale.setScalar(initA.scale);
      charPivot.rotation.y = initA.yaw;

      SUBPAGE_ANIMS.forEach((cfg) => {
        resolveCachedUrl(cfg.file).then(({ url: fUrl, revoke: fRev }) => {
          fbxLoader.load(fUrl, (fbx) => {
            if (fRev) URL.revokeObjectURL(fUrl);
            const clip = buildRetargetedClip(fbx, vrm, cfg.key);
            if (clip) {
              actions[cfg.key] = mixer.clipAction(clip);
              if (cfg.key === "walk" && !chatOpen && !hopActive) {
                playAnimation("walk", 0.18, false);
              } else if (cfg.key === "sitting" && chatOpen && !hopActive) {
                playAnimation("sitting", 0.2, false);
              }
            }
          });
        });
      });
    });
  });

  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });

  window.addEventListener("resize", () => {
    isMobile = window.innerWidth <= 860;
    camera.fov = isMobile ? 46 : 36;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.position.z = isMobile ? 8.8 : 7.15;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.8));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  let lastNow = performance.now();
  let blinkTimer = 2.6;
  let isHidden = false;

  document.addEventListener("visibilitychange", () => {
    isHidden = document.hidden;
    if (!isHidden) { lastNow = performance.now(); clock.getDelta(); }
  });

  function animate(now) {
    requestAnimationFrame(animate);
    if (isHidden) return;

    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const elapsed = clock.getElapsedTime();
    const damp = 1 - Math.exp(-8.0 * dt);

    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-5.0 * dt));

    if (mixer) {
      if (hopActive) {
        if (actions.jump) playAnimation("jump", 0.12, true);
      } else if (chatOpen) {
        if (actions.sitting) playAnimation("sitting", 0.24, false);
        else if (actions.idle) playAnimation("idle", 0.24, false);
      } else {
        if (actions.walk) playAnimation("walk", 0.28, false);
        else if (actions.idle) playAnimation("idle", 0.24, false);
      }
      mixer.update(dt);
    }

    if (activeVrm) {
      if (activeVrm.expressionManager) {
        blinkTimer -= dt;
        let blinkVal = 0;
        if (blinkTimer < 0.14 && blinkTimer > 0) blinkVal = Math.sin((blinkTimer / 0.14) * Math.PI);
        else if (blinkTimer <= 0) blinkTimer = 3.0 + Math.random() * 2.4;
        activeVrm.expressionManager.setValue("blink", blinkVal);

        const mouthAmp = (chatOpen && chatTalking) ? (0.3 + 0.35 * Math.abs(Math.sin(elapsed * 13))) : 0;
        activeVrm.expressionManager.setValue("aa", mouthAmp * 0.85);
        activeVrm.expressionManager.setValue("oh", mouthAmp * 0.30 * Math.abs(Math.sin(elapsed * 9)));
      }

      if (currentActionKey === "sitting" && chatOpen && !hopActive && charPivot.scale.y > 0.1) {
        charPivot.updateMatrixWorld(true);
        const hipsNode = activeVrm.humanoid?.getNormalizedBoneNode("hips");
        if (hipsNode) {
          hipsNode.getWorldPosition(tmpHipPos);
          const unitRaw = (tmpHipPos.y - charPivot.position.y) / charPivot.scale.y;
          if (unitRaw > 0.2 && unitRaw < 1.5) {
            seatedHipOffsetUnit = THREE.MathUtils.lerp(seatedHipOffsetUnit, unitRaw - 0.13, 0.18);
          }
        }
      }

      activeVrm.update(dt);
    }

    const walkA = getWalkAnchor();
    const walkW = screenToWorldAtZ(walkA.x, walkA.y, walkA.z);
    walkPad.position.set(walkW.x, walkW.y - 0.01, walkA.z);
    walkPad.scale.setScalar(walkA.scale);
    walkPad.visible = !chatOpen && !hopActive && Boolean(activeVrm);

    const anchor = chatOpen ? getChatGridAnchor() : walkA;
    const worldTarget = screenToWorldAtZ(anchor.x, anchor.y, anchor.z);
    const landX = worldTarget.x;
    const landY = chatOpen ? (worldTarget.y - seatedHipOffsetUnit * anchor.scale) : worldTarget.y;
    const landZ = anchor.z;

    if (hopActive) {
      hopTime += dt;
      const u = Math.min(1, hopTime / hopDuration);
      const ease = u * u * (3 - 2 * u);
      const arc = Math.sin(u * Math.PI) * 1.15;
      charPivot.position.set(
        THREE.MathUtils.lerp(hopStart.x, landX, ease),
        THREE.MathUtils.lerp(hopStart.y, landY, ease) + arc,
        THREE.MathUtils.lerp(hopStart.z, landZ, ease)
      );
      charPivot.scale.setScalar(THREE.MathUtils.lerp(charPivot.scale.x, anchor.scale, 0.18));
      charPivot.rotation.y = THREE.MathUtils.lerp(charPivot.rotation.y, anchor.yaw, damp);
      if (u >= 1) hopActive = false;
    } else {
      const followRate = (chatOpen && window.SX_CHAT_DRAGGING) ? 0.92 : 0.32;
      charPivot.position.lerp(new THREE.Vector3(landX, landY, landZ), followRate);
      charPivot.scale.setScalar(THREE.MathUtils.lerp(charPivot.scale.x, anchor.scale, 0.2));
      charPivot.rotation.y = THREE.MathUtils.lerp(charPivot.rotation.y, anchor.yaw + pointer.x * 0.12, damp);
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();