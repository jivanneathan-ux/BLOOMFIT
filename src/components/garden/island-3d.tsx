"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import type { Group, Material, MeshStandardMaterial } from "three";
import { islandPlotFor, type IslandPlot } from "@/lib/island";
import { cn } from "@/lib/utils";

export interface IslandMonth {
  label: string;
  workouts: number;
}

interface Scene {
  setRunning: (running: boolean) => void;
  nudge: (turn: number, tilt: number) => void;
  dispose: () => void;
}

/**
 * Her island: a little world that grows with her training. Each month
 * she trained plants something — a bush for showing up, a tree for a
 * solid month, a palm for a dozen workouts. Drag to walk around it.
 */
export function Island3D({
  months,
  fallback,
  className,
}: {
  months: IslandMonth[];
  fallback: ReactNode;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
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
        sceneRef.current = scene;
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
        /* No WebGL here: the flat summary simply stays. */
      }
    })();

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
      if (sceneRef.current === scene) sceneRef.current = null;
    };
    // The island is built once for the months she arrives with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const turn = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const tilt = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!turn && !tilt) return;
    event.preventDefault();
    sceneRef.current?.nudge(turn, tilt);
  };

  return (
    <div
      className={cn(
        "relative touch-pan-y overflow-hidden select-none focus-visible:ring-2 focus-visible:ring-rose-ink/50 focus-visible:ring-inset focus-visible:outline-none",
        className,
      )}
      role="group"
      aria-roledescription="interactive 3D scene"
      aria-label="Her island in 3D, growing with every month she trains: bushes, trees and palms. Drag, or use the arrow keys, to walk around it."
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 grid place-items-center transition-opacity duration-700",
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

function buildScene(THREE: Three, host: HTMLDivElement, months: IslandMonth[]): Scene {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);

  scene.add(new THREE.HemisphereLight(0xfff6e0, 0xbfe3f2, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(4, 6, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6;
  sun.shadow.camera.right = 6;
  sun.shadow.camera.top = 6;
  sun.shadow.camera.bottom = -6;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xd6ecff, 0.4);
  fill.position.set(-4, 2.5, -2);
  scene.add(fill);

  const mat = (color: number, roughness = 0.9, extra: { transparent?: boolean; opacity?: number } = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
  const ball = (r: number, material: MeshStandardMaterial, w = 20, h = 14) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, w, h), material);
    mesh.castShadow = true;
    return mesh;
  };

  const n = months.length;
  const R = Math.min(3.6, Math.max(2.4, 2.2 + n * 0.18));
  const GRASS_Y = 0.62;

  /* The sea stays still while the island turns */
  const fadeCanvas = document.createElement("canvas");
  fadeCanvas.width = fadeCanvas.height = 256;
  const fadeCtx = fadeCanvas.getContext("2d");
  const waterFade = fadeCtx ? new THREE.CanvasTexture(fadeCanvas) : null;
  if (fadeCtx) {
    const gradient = fadeCtx.createRadialGradient(128, 128, 30, 128, 128, 128);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.72, "#ffffff");
    gradient.addColorStop(1, "#000000");
    fadeCtx.fillStyle = gradient;
    fadeCtx.fillRect(0, 0, 256, 256);
  }
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(R * 2.7, 48),
    new THREE.MeshStandardMaterial({
      color: 0x9fd4e8,
      roughness: 0.25,
      metalness: 0,
      transparent: true,
      opacity: 0.85,
      ...(waterFade ? { alphaMap: waterFade } : {}),
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.03;
  scene.add(water);

  const island = new THREE.Group();
  scene.add(island);

  const sand = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.8, 0.55, 48), mat(0xeed9a8, 1));
  sand.position.y = 0.275;
  sand.receiveShadow = true;
  island.add(sand);

  const grass = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, 0.14, 48), mat(0x9ccb8a, 1));
  grass.position.y = 0.55;
  grass.receiveShadow = true;
  island.add(grass);

  const foam = new THREE.Mesh(new THREE.TorusGeometry(R * 0.84, 0.06, 10, 64), mat(0xffffff, 0.6));
  foam.rotation.x = Math.PI / 2;
  foam.position.y = 0.05;
  island.add(foam);

  /* Rocks on the shore */
  const rockMat = mat(0xb9b3ac, 1);
  for (let k = 0; k < 3; k++) {
    const angle = 0.9 + k * 2.1;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 + (k % 2) * 0.1, 0), rockMat);
    rock.position.set(Math.cos(angle) * (R - 0.3), GRASS_Y - 0.08, Math.sin(angle) * (R - 0.3));
    rock.rotation.set(k * 1.3, k * 2.1, k * 0.7);
    rock.castShadow = true;
    island.add(rock);
  }

  const trunkMat = mat(0xb08a5e, 0.9);
  const leafMats = [mat(0x7fb98a, 0.85), mat(0x8fbf8a, 0.85), mat(0x6fae6d, 0.85)];
  const frondGeometry = petalGeometry(THREE, 0.18, 0.9, 0.05);
  const frondGroups: { group: Group; phase: number }[] = [];

  const makePalm = (height: number, lean: number, phase: number) => {
    const g = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.4, height * 0.55, 0),
      new THREE.Vector3(lean, height, lean * 0.3),
    );
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.065, 8), trunkMat);
    trunk.castShadow = true;
    g.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(lean, height, lean * 0.3);
    for (let i = 0; i < 7; i++) {
      const yaw = new THREE.Group();
      yaw.rotation.y = (i / 7) * Math.PI * 2 + phase;
      const tilt = new THREE.Group();
      tilt.rotation.x = 1.15;
      const frond = new THREE.Mesh(frondGeometry, leafMats[i % 3]);
      frond.castShadow = true;
      tilt.add(frond);
      yaw.add(tilt);
      crown.add(yaw);
    }
    for (const [dx, dy, dz] of [
      [0.1, -0.08, 0.05],
      [-0.08, -0.1, -0.04],
    ] as const) {
      const coconut = ball(0.09, mat(0x7a6a4a, 0.8), 12, 10);
      coconut.position.set(dx, dy, dz);
      crown.add(coconut);
    }
    g.add(crown);
    frondGroups.push({ group: crown, phase });
    return g;
  };

  const makeTree = () => {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.8, 10), trunkMat);
    trunk.position.y = 0.4;
    trunk.castShadow = true;
    g.add(trunk);
    const blobs: [number, number, number, number][] = [
      [0, 1.08, 0, 0.42],
      [0.26, 0.86, 0.1, 0.3],
      [-0.24, 0.9, -0.08, 0.28],
    ];
    blobs.forEach(([x, y, z, r], i) => {
      const blob = ball(r, leafMats[i % 3], 18, 14);
      blob.position.set(x, y, z);
      g.add(blob);
    });
    return g;
  };

  const makeBush = (seed: number) => {
    const g = new THREE.Group();
    const blobs: [number, number, number, number][] = [
      [0, 0.2, 0, 0.24],
      [0.18, 0.16, 0.06, 0.18],
      [-0.16, 0.17, -0.05, 0.19],
    ];
    blobs.forEach(([x, y, z, r], i) => {
      const blob = ball(r, leafMats[(i + seed) % 3], 16, 12);
      blob.position.set(x, y, z);
      g.add(blob);
    });
    const petalMat = mat(0xf2a9c6, 0.7);
    for (let i = 0; i < 4; i++) {
      const dot = ball(0.045, petalMat, 8, 6);
      const a = seed * 1.7 + i * 1.9;
      dot.position.set(Math.cos(a) * 0.16, 0.34 + (i % 2) * 0.07, Math.sin(a) * 0.16);
      dot.castShadow = false;
      g.add(dot);
    }
    return g;
  };

  const plotHeight: Record<IslandPlot, number> = { palm: 2.1, tree: 1.6, bush: 0.55, empty: 0 };
  months.forEach((month, i) => {
    const plot = islandPlotFor(month.workouts);
    if (plot === "empty") return;
    const angle = i * 2.39996 + 0.6;
    const radius = (0.18 + 0.72 * Math.sqrt((i + 1) / (n + 0.001))) * (R - 0.55);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const item =
      plot === "palm"
        ? makePalm(1.5 + (i % 3) * 0.22, (i % 2 === 0 ? 1 : -1) * 0.28, i * 1.3)
        : plot === "tree"
          ? makeTree()
          : makeBush(i);
    item.position.set(x, GRASS_Y, z);
    island.add(item);

    const tex = labelTexture(THREE, month.label);
    if (tex) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }),
      );
      sprite.scale.set(0.84, 0.26, 1);
      sprite.renderOrder = 10;
      sprite.position.set(x, GRASS_Y + plotHeight[plot] + 0.32, z);
      island.add(sprite);
    }
  });

  /* Clouds drifting overhead */
  const clouds: { group: Group; baseX: number; phase: number }[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    transparent: true,
    opacity: 0.92,
  });
  for (let k = 0; k < 3; k++) {
    const cloud = new THREE.Group();
    const puffs: [number, number, number, number][] = [
      [0, 0, 0, 0.42],
      [0.4, -0.05, 0.08, 0.3],
      [-0.38, -0.04, -0.05, 0.32],
    ];
    for (const [x, y, z, r] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat);
      puff.position.set(x, y, z);
      puff.scale.y = 0.6;
      cloud.add(puff);
    }
    const baseX = (k - 1) * (R * 0.9);
    cloud.position.set(baseX, 3.3 + (k % 2) * 0.5, -1.5 + k * 0.9);
    scene.add(cloud);
    clouds.push({ group: cloud, baseX, phase: k * 2.2 });
  }

  /* Interaction: drag to wander around the island */
  let targetY = 0.4;
  let targetX = 0.3;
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
    targetX = Math.min(0.55, Math.max(0.08, targetX + dy * 0.005));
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

  /* Sizing: fit the island in view. The camera orbits in the loop below. */
  let fitDistance = 8;
  const resize = () => {
    const width = host.clientWidth || 320;
    const height = host.clientHeight || 288;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const halfFovTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distV = 5.9 / (2 * halfFovTan);
    const distH = (2 * R + 2.4) / camera.aspect / (2 * halfFovTan);
    fitDistance = Math.max(distV, distH);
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

    if (!reduced && !dragging && performance.now() - lastTouch > 3500) targetY += delta * 0.1;
    const ease = reduced ? 1 : 0.08;
    rotY += (targetY - rotY) * ease;
    rotX += (targetX - rotX) * ease;
    /* The camera wanders around her; the island itself stays level in its sea. */
    const elevation = 0.12 + rotX;
    camera.position.set(
      Math.sin(rotY) * Math.cos(elevation) * fitDistance,
      1.0 + Math.sin(elevation) * fitDistance,
      Math.cos(rotY) * Math.cos(elevation) * fitDistance,
    );
    camera.lookAt(0, 1.0, 0);

    if (!reduced) {
      for (const { group, phase } of frondGroups) {
        group.rotation.z = Math.sin(t * 0.8 + phase) * 0.05;
        group.rotation.x = Math.cos(t * 0.6 + phase) * 0.04;
      }
      for (const { group, baseX, phase } of clouds) {
        group.position.x = baseX + Math.sin(t * 0.07 + phase) * (R * 0.35);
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
    nudge: (turn, tilt) => {
      targetY += turn * 0.45;
      targetX = Math.min(0.55, Math.max(0.08, targetX + tilt * 0.12));
      lastTouch = performance.now();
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
            withMap.alphaMap?.dispose();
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
