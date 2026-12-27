"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Group, Material, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { flowerPose, type MonthFlower } from "@/lib/flower";
import type { GrowthStage } from "@/lib/rewards";
import { cn } from "@/lib/utils";

export interface FlowerbedMonth {
  monthKey: string;
  label: string;
  stage: GrowthStage;
  /** That month's species, so past months keep the flower they grew. */
  species: MonthFlower;
}

interface Scene {
  setRunning: (running: boolean) => void;
  dispose: () => void;
}

/**
 * Every past month as one little flower in a shared bed: drag to wander
 * around her garden. The flat summary grid stands in until WebGL is
 * ready and remains the fallback without it.
 */
export function Flowerbed3D({
  months,
  fallback,
  className,
}: {
  months: FlowerbedMonth[];
  fallback: ReactNode;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let scene: Scene | null = null;
    const cleanups: (() => void)[] = [];

    void (async () => {
      try {
        const THREE = await import("three");
        if (disposed || !host.isConnected) return;
        scene = buildScene(THREE, host, months);
        setReady(true);

        let inView = true;
        const update = () => scene?.setRunning(inView && !document.hidden);
        const observer = new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? false;
            update();
          },
          { threshold: 0.05 },
        );
        observer.observe(host);
        document.addEventListener("visibilitychange", update);
        cleanups.push(() => {
          observer.disconnect();
          document.removeEventListener("visibilitychange", update);
        });
      } catch {
        /* No WebGL here: the flat summaries simply stay. */
      }
    })();

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
    };
    // The bed is built once for the months she arrives with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={cn("relative touch-pan-y overflow-hidden select-none", className)}
      role="img"
      aria-label="Her flowerbed in 3D: one flower for each month she has grown through. Drag to wander around it."
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 overflow-y-auto transition-opacity duration-700",
          ready && "pointer-events-none opacity-0",
        )}
      >
        {fallback}
      </div>
      <div ref={hostRef} className="absolute inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full" />
    </div>
  );
}

type Three = typeof import("three");

function buildScene(THREE: Three, host: HTMLDivElement, months: FlowerbedMonth[]): Scene {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

  scene.add(new THREE.HemisphereLight(0xfff3e4, 0xe3b3c9, 1.05));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3.5, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffd9e8, 0.45);
  fill.position.set(-4, 2.5, -2);
  scene.add(fill);

  const mat = (color: number | string, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });

  const n = months.length;
  const R = Math.min(3.4, Math.max(1.9, 1.5 + n * 0.42));
  const SOIL_Y = 0.63;

  const bed = new THREE.Group();
  scene.add(bed);

  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.55, R + 0.34, 0.55, 48),
    mat(0xd98e73, 0.8),
  );
  planter.position.y = 0.275;
  planter.castShadow = true;
  planter.receiveShadow = true;
  bed.add(planter);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.42, R + 0.42, 0.16, 48), mat(0x6e5646, 1));
  soil.position.y = 0.55;
  soil.receiveShadow = true;
  bed.add(soil);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(R + 2.4, 40),
    new THREE.ShadowMaterial({ opacity: 0.15 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  /* Leaves are shared; each flower's head is built from its own species. */
  const leafGeometry = petalGeometry(THREE, 0.26, 0.45, 0.06);
  const stemMat = mat(0x69a97b, 0.7);
  const leafMat = mat(0x7fb98a, 0.75);

  const heads: { group: Group; phase: number }[] = [];

  const makeFlower = (month: FlowerbedMonth, x: number, z: number, phase: number) => {
    const pose = flowerPose(month.stage, 0.85);
    const flower = new THREE.Group();
    flower.position.set(x, SOIL_Y, z);

    const stemH = 0.3 + pose.stem * 1.05;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, stemH, 8), stemMat);
    stem.position.y = stemH / 2;
    stem.castShadow = true;
    flower.add(stem);

    const leafScale = Math.max(0.001, pose.leaf);
    for (const [yaw, at] of [
      [-0.7, 0.45],
      [Math.PI + 0.7, 0.68],
    ] as const) {
      const holder = new THREE.Group();
      holder.position.y = stemH * at;
      holder.rotation.y = yaw;
      const pivot = new THREE.Group();
      pivot.rotation.x = 1.0;
      const leaf = new THREE.Mesh(leafGeometry, leafMat);
      leaf.castShadow = true;
      pivot.add(leaf);
      holder.add(pivot);
      holder.scale.setScalar(leafScale);
      flower.add(holder);
    }

    const species = month.species;
    const head = new THREE.Group();
    head.position.y = stemH;
    head.rotation.x = species.headTilt;
    head.scale.setScalar(Math.max(0.001, pose.head));
    const centreScale = 0.35 + 0.65 * pose.open;
    const centreMat = mat(species.centre, 0.6);
    let centre: Mesh;
    if (species.key === "lavender") {
      centre = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.6, 12), mat(species.petal[0], 0.6));
      centre.position.y = 0.28;
    } else if (species.centreKind === "disc") {
      centre = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 20), centreMat);
      centre.position.y = 0.04;
    } else if (species.centreKind === "cone") {
      centre = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 14), centreMat);
      centre.position.y = 0.08;
    } else if (species.centreKind === "stamens") {
      centre = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), centreMat);
    } else {
      centre = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), centreMat);
      centre.scale.set(1, 0.62, 1);
    }
    centre.scale.x *= centreScale;
    centre.scale.z *= centreScale;
    centre.scale.y *= species.centreKind === "dome" ? centreScale : Math.max(centreScale, 0.55);
    centre.castShadow = true;
    head.add(centre);

    const ring = (
      count: number,
      geometry: SphereGeometry,
      material: MeshStandardMaterial,
      offset: number,
      lift: number,
      tiltValue: number,
    ) => {
      for (let i = 0; i < count; i++) {
        const yaw = new THREE.Group();
        yaw.rotation.y = (i / count) * Math.PI * 2 + phase;
        const tilt = new THREE.Group();
        tilt.rotation.x = tiltValue;
        const petal = new THREE.Mesh(geometry, material);
        petal.position.set(0, lift, offset);
        petal.castShadow = true;
        tilt.add(petal);
        yaw.add(tilt);
        head.add(yaw);
      }
    };
    const openTilt = (closed: number) => closed + pose.open * (species.tiltOpen - closed);
    /* Normalise petal size so neighbours in the bed stay comparable. */
    const petalScale = Math.min(1.15, Math.max(0.7, 0.62 / species.petalLength));
    const bedLen = species.petalLength * petalScale;
    const outerGeo = petalGeometry(THREE, species.petalWidth * petalScale, bedLen, species.petalCurl);
    const innerGeo = petalGeometry(THREE, species.petalWidth * 0.72 * petalScale, bedLen * 0.72, species.petalCurl);
    if (species.outerCount > 0) {
      ring(species.outerCount, outerGeo, mat(species.petal[0], 0.55), bedLen * 0.2, 0.02, openTilt(species.tiltClosed));
    }
    if (species.innerCount > 0) {
      ring(species.innerCount, innerGeo, mat(species.petal[1], 0.55), bedLen * 0.14, 0.09, openTilt(species.tiltClosed * 0.5));
    }
    flower.add(head);
    heads.push({ group: head, phase });

    if (pose.head < 0.06) {
      const nub = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), mat(0x9cc48f, 0.8));
      nub.position.y = stemH + 0.04;
      flower.add(nub);
    }

    bed.add(flower);

    const tex = labelTexture(THREE, month.label);
    if (tex) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }),
      );
      const labelScale = n > 6 ? 0.78 * (6 / n) + 0.18 : 0.78;
      sprite.scale.set(labelScale, labelScale * 0.314, 1);
      sprite.renderOrder = 10;
      sprite.position.set(x, SOIL_Y + stemH + 0.52, z);
      bed.add(sprite);
    }
  };

  const spread = Math.max(0, R - 0.75);
  months.forEach((month, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    makeFlower(month, -spread + 2 * spread * t, -0.25 + Math.sin(t * Math.PI) * 0.55, i * 1.7);
  });

  /* Little grass tufts between the flowers */
  const tuftMat = mat(0x8fbf8a, 0.9);
  for (let k = 0; k < n * 3 + 3; k++) {
    const angle = k * 2.39996;
    const radius = 0.35 + (((k * 53) % 10) / 10) * (R - 0.2);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 6), tuftMat);
    tuft.position.set(Math.cos(angle) * radius, SOIL_Y + 0.07, Math.sin(angle) * radius);
    bed.add(tuft);
  }

  /* Interaction: drag to wander around the bed */
  let targetY = 0.15;
  let targetX = 0.06;
  let rotY = targetY;
  let rotX = targetX;
  let lastTouch = performance.now();
  let elapsed = 0;

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  const canvas = renderer.domElement;
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "grab";
  const onDown = (event: PointerEvent) => {
    dragging = true;
    canvas.style.cursor = "grabbing";
    lastX = event.clientX;
    lastY = event.clientY;
    lastTouch = performance.now();
    canvas.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    targetY += dx * 0.008;
    targetX = Math.min(0.35, Math.max(-0.05, targetX + dy * 0.005));
    lastTouch = performance.now();
  };
  const onUp = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = "grab";
    try {
      canvas.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  /* Sizing: fit the whole bed in view */
  const resize = () => {
    const width = host.clientWidth || 320;
    const height = host.clientHeight || 288;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const halfFovTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distV = 4.9 / (2 * halfFovTan);
    const distH = (2 * R + 2.6) / camera.aspect / (2 * halfFovTan);
    camera.position.set(0, 1.7, Math.max(distV, distH));
    camera.lookAt(0, 0.95, 0);
    camera.updateProjectionMatrix();
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  /* Loop */
  let running = true;
  let raf = 0;
  let lastT = performance.now();
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!running || document.hidden) return;
    const now = performance.now();
    const delta = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    elapsed += delta;
    const t = elapsed;

    if (!reduced && !dragging && performance.now() - lastTouch > 3500) targetY += delta * 0.12;
    const ease = reduced ? 1 : 0.08;
    rotY += (targetY - rotY) * ease;
    rotX += (targetX - rotX) * ease;
    bed.rotation.set(rotX, rotY, 0);

    if (!reduced) {
      for (const { group, phase } of heads) {
        group.rotation.z = Math.sin(t * 0.9 + phase) * 0.045;
      }
    }

    renderer.render(scene, camera);
  };
  tick();

  return {
    setRunning: (next) => {
      running = next;
      lastT = performance.now();
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
          object.geometry?.dispose();
          const material = object.material as Material | Material[];
          (Array.isArray(material) ? material : [material]).forEach((entry) => {
            const withMap = entry as MeshStandardMaterial;
            withMap.map?.dispose();
            entry.dispose();
          });
        }
      });
      renderer.dispose();
      /* Hand the WebGL context straight back: phones only allow a few at a time. */
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

function labelTexture(THREE: Three, text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "rgba(255, 250, 243, 0.88)";
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(18, 12, 220, 56, 28);
  else ctx.rect(18, 12, 220, 56);
  ctx.fill();
  /* Long month names ("September") shrink to fit inside the pill. */
  let fontSize = 40;
  ctx.font = `600 ${fontSize}px ui-rounded, system-ui, sans-serif`;
  while (ctx.measureText(text).width > 196 && fontSize > 16) {
    fontSize -= 2;
    ctx.font = `600 ${fontSize}px ui-rounded, system-ui, sans-serif`;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#8a4a63";
  ctx.fillText(text, 128, 42);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function petalGeometry(THREE: Three, width: number, length: number, thickness: number) {
  const geometry = new THREE.SphereGeometry(1, 24, 18);
  geometry.translate(0, 1, 0);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i) * length * 0.58;
    const curl = Math.pow(Math.max(0, y), 2) * 0.16;
    positions.setXYZ(i, positions.getX(i) * width * 0.5, y, positions.getZ(i) * thickness - curl);
  }
  geometry.computeVertexNormals();
  return geometry;
}
