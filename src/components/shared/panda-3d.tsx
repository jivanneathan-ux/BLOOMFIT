"use client";

import { useEffect, useRef, useState } from "react";
import type { Euler, Group, Material, MeshStandardMaterial, Vector3 } from "three";
import { Pinky } from "@/components/illustrations/pinky";
import type { PandaAccessory, PandaMood } from "@/lib/panda-mood";
import { cn } from "@/lib/utils";

export type { PandaAccessory, PandaMood };

interface Scene {
  setRunning: (running: boolean) => void;
  setMood: (mood: PandaMood) => void;
  dispose: () => void;
}

/**
 * Pinky in 3D: drag to turn her, tap to make her wave. three.js loads only
 * where she appears; her painted portraits stand in until then and remain
 * the fallback without WebGL.
 *
 * Moods: "idle" (her usual wave-on-tap self), "cheer" (waves on her own
 * every few seconds), "sleepy" (nightcap on, heavy eyelids, slow nodding)
 * and "dance" (twirling, arms up, hearts — for celebrations).
 * `letter` puts a sealed envelope in her paws; `accessory` is a badge win she wears.
 * "squat"/"press"/"stretch" are her workout-buddy loops beside an exercise.
 * `interactive={false}` is for decorative spots inside links: she still
 * sways and turns on her own, but taps pass through.
 */
export function Panda3D({
  className,
  mood = "idle",
  interactive = true,
  spin = true,
  letter = false,
  accessory = "none",
  hint,
}: {
  className?: string;
  mood?: PandaMood;
  interactive?: boolean;
  /** Slow auto-turn while idle. Turn off for small ambient placements, where she sways in place instead. */
  spin?: boolean;
  /** She holds a sealed letter at her belly, arms folded around it. */
  letter?: boolean;
  /** A win from her badges, worn on every appearance. */
  accessory?: PandaAccessory;
  /** Hint line under her; defaults to the drag/tap hint when interactive. */
  hint?: string | false;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const latestMood = useRef(mood);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    latestMood.current = mood;
    sceneRef.current?.setMood(mood);
  }, [mood]);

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
        scene = buildScene(THREE, host, latestMood.current, spin, letter, accessory);
        sceneRef.current = scene;
        scene.setMood(latestMood.current);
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
        /* No WebGL here: her portrait simply stays. */
      }
    })();

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
      if (sceneRef.current === scene) sceneRef.current = null;
    };
    // The scene is built once; later mood changes go through setMood below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fallbackVariant = mood === "sleepy" ? "sleep" : mood === "idle" ? "note" : "cheer";
  const hintText = hint ?? (interactive ? "Drag to turn her · tap to say hello" : false);

  return (
    <div
      className={cn("relative touch-pan-y overflow-hidden select-none", className)}
      {...(interactive
        ? {
            role: "img" as const,
            "aria-label": "Pinky, her little panda companion, in 3D. Drag to turn her, tap to say hello.",
          }
        : { "aria-hidden": true })}
    >
      <div
        aria-hidden
        className={cn(
          "absolute inset-0 grid place-items-center transition-opacity duration-700",
          ready && "pointer-events-none opacity-0",
        )}
      >
        <Pinky variant={fallbackVariant} sizes="160px" className="h-full aspect-[2/3]" />
      </div>
      <div
        ref={hostRef}
        className={cn(
          "absolute inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full",
          !interactive && "pointer-events-none",
        )}
      />
      {hintText ? (
        <p
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[0.8125rem] whitespace-nowrap text-muted-foreground"
        >
          {hintText}
        </p>
      ) : null}
    </div>
  );
}

type Three = typeof import("three");

const CREAM = 0xfdf3e7;
const COCOA = 0xa9716a;
const PINK = 0xf6b3c1;

function buildScene(
  THREE: Three,
  host: HTMLDivElement,
  initialMood: PandaMood,
  spin: boolean,
  letter: boolean,
  accessory: PandaAccessory,
): Scene {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  const DISTANCE = 4.8;
  camera.position.set(0, 1.55, DISTANCE);
  camera.lookAt(0, 1.12, 0);

  scene.add(new THREE.HemisphereLight(0xfff3e4, 0xe3b3c9, 1.05));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 5.5, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -2.5;
  sun.shadow.camera.right = 2.5;
  sun.shadow.camera.top = 4;
  sun.shadow.camera.bottom = -1;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffd9e8, 0.45);
  fill.position.set(-4, 2.5, -2);
  scene.add(fill);

  const mat = (color: number, roughness = 0.9) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
  const ball = (r: number, material: MeshStandardMaterial, w = 28, h = 22) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, w, h), material);
    mesh.castShadow = true;
    return mesh;
  };

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 40),
    new THREE.ShadowMaterial({ opacity: 0.15 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  const panda = new THREE.Group();
  scene.add(panda);

  const cream = mat(CREAM, 0.95);
  const cocoa = mat(COCOA, 0.9);

  /* Body, legs, feet, tail */
  const body = ball(0.62, cream);
  body.scale.set(1, 1.02, 0.88);
  body.position.y = 0.78;
  panda.add(body);

  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.22, 6, 14), cocoa);
    leg.castShadow = true;
    leg.position.set(side * 0.27, 0.34, 0.02);
    leg.rotation.x = -0.12;
    panda.add(leg);
    const foot = ball(0.17, cocoa);
    foot.scale.set(1.05, 0.55, 1.3);
    foot.position.set(side * 0.27, 0.1, 0.12);
    panda.add(foot);
  }
  const tail = ball(0.17, cream);
  tail.position.set(0, 0.62, -0.52);
  panda.add(tail);

  /* A tiny tulip stitched on her belly, like the paintings */
  const bellyFlower = new THREE.Group();
  const tulipPink = mat(0xf2a9c6, 0.8);
  for (let i = -1; i <= 1; i++) {
    const petal = ball(0.045, tulipPink, 12, 10);
    petal.scale.set(0.8, 1.3, 0.5);
    petal.position.set(i * 0.045, 0.03, 0);
    petal.rotation.z = i * -0.35;
    bellyFlower.add(petal);
  }
  const stemPart = ball(0.03, mat(0x7fae7d, 0.8), 10, 8);
  stemPart.scale.set(0.6, 2.2, 0.4);
  stemPart.position.set(0.01, -0.07, -0.01);
  bellyFlower.add(stemPart);
  bellyFlower.position.set(0.2, 0.52, 0.53);
  bellyFlower.rotation.x = -0.25;
  panda.add(bellyFlower);

  /* Arms on shoulder pivots so the right one can wave */
  const armGeometry = new THREE.CapsuleGeometry(0.135, 0.26, 6, 14);
  armGeometry.translate(0, -0.21, 0);
  const makeArm = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.55, 1.14, 0.04);
    const arm = new THREE.Mesh(armGeometry, cocoa);
    arm.castShadow = true;
    pivot.add(arm);
    panda.add(pivot);
    return pivot;
  };
  const armLeft = makeArm(-1);
  armLeft.rotation.set(-0.35, 0, -0.55);
  const armRight = makeArm(1);
  const WAVE_BASE = 2.45;
  armRight.rotation.z = WAVE_BASE;
  if (letter) {
    armLeft.rotation.x = -0.85;
    armRight.rotation.x = -0.85;
  }

  /* Head */
  const head = new THREE.Group();
  head.position.y = 1.58;
  panda.add(head);
  const skull = ball(0.58, cream);
  skull.scale.set(1.06, 0.94, 0.92);
  head.add(skull);

  for (const side of [-1, 1] as const) {
    const ear = ball(0.2, cocoa);
    ear.scale.set(1, 1, 0.6);
    ear.position.set(side * 0.44, 0.44, -0.02);
    head.add(ear);
    const inner = ball(0.11, mat(0xe8a7a0, 0.9), 18, 14);
    inner.scale.set(1, 1, 0.4);
    inner.position.set(side * 0.44, 0.44, 0.08);
    head.add(inner);
  }

  const eyeGroups: Group[] = [];
  for (const side of [-1, 1] as const) {
    const patch = ball(0.16, cocoa, 20, 16);
    patch.scale.set(0.95, 1.32, 0.4);
    patch.position.set(side * 0.22, 0.05, 0.46);
    patch.rotation.z = side * -0.28;
    head.add(patch);

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.22, 0.06, 0.52);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0x46281f, roughness: 0.18 }),
    );
    eyeGroup.add(eye);
    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    shine.position.set(0.03, 0.035, 0.07);
    eyeGroup.add(shine);
    const shine2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    shine2.position.set(-0.028, -0.032, 0.075);
    eyeGroup.add(shine2);
    head.add(eyeGroup);
    eyeGroups.push(eyeGroup);

    const blush = ball(0.095, mat(PINK, 0.95), 16, 12);
    blush.scale.set(1.25, 0.75, 0.3);
    blush.position.set(side * 0.34, -0.13, 0.45);
    blush.castShadow = false;
    head.add(blush);
  }

  const muzzle = ball(0.16, mat(0xfffaf2, 0.95), 20, 16);
  muzzle.scale.set(1.15, 0.75, 0.6);
  muzzle.position.set(0, -0.14, 0.49);
  head.add(muzzle);
  const nose = ball(0.055, mat(0x7c4a3c, 0.5), 16, 12);
  nose.scale.set(1.25, 0.8, 0.7);
  nose.position.set(0, -0.07, 0.62);
  head.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20, Math.PI), mat(0x7c4a3c, 0.6));
  mouth.position.set(0, -0.145, 0.6);
  mouth.rotation.set(-0.25, 0, Math.PI);
  head.add(mouth);

  /* The little flower by her ear */
  const earFlower = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const petal = ball(0.055, tulipPink, 12, 10);
    petal.scale.set(0.85, 1.35, 0.5);
    petal.position.set((i - 1) * 0.05, 0.04, 0);
    petal.rotation.z = (i - 1) * -0.45;
    earFlower.add(petal);
  }
  const earLeaf = ball(0.045, mat(0x7fae7d, 0.85), 10, 8);
  earLeaf.scale.set(1.5, 0.6, 0.4);
  earLeaf.position.set(0.09, -0.03, -0.01);
  earLeaf.rotation.z = -0.5;
  earFlower.add(earLeaf);
  earFlower.position.set(0.52, 0.5, 0.14);
  earFlower.rotation.z = -0.3;
  head.add(earFlower);

  /* Her nightcap, for when she is sleepy */
  const nightcap = new THREE.Group();
  const capMat = mat(0xb3a1e6, 0.85);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.075, 10, 28), cream);
  band.castShadow = true;
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.08, 0.95, 1);
  nightcap.add(band);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 20), capMat);
  cone.castShadow = true;
  cone.position.set(0.12, 0.2, -0.02);
  cone.rotation.z = -0.8;
  nightcap.add(cone);
  const pompom = ball(0.09, cream, 14, 12);
  pompom.position.set(0, 0.29, 0);
  cone.add(pompom);
  nightcap.position.set(0, 0.48, 0);
  nightcap.rotation.z = 0.12;
  nightcap.visible = false;
  head.add(nightcap);

  /* A straw sun hat, for sunny streaks */
  const sunHat = new THREE.Group();
  const straw = mat(0xeed9a8, 0.9);
  const dome = ball(0.3, straw);
  dome.scale.set(1, 0.55, 1);
  dome.position.y = 0.03;
  sunHat.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.028, 28), straw);
  brim.castShadow = true;
  sunHat.add(brim);
  const hatRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 28), mat(PINK, 0.8));
  hatRibbon.rotation.x = Math.PI / 2;
  hatRibbon.position.y = 0.02;
  sunHat.add(hatRibbon);
  sunHat.position.set(0, 0.42, 0);
  sunHat.rotation.set(-0.06, 0, 0.1);
  sunHat.visible = accessory === "hat";
  head.add(sunHat);

  /* Lavender bow at her neck */
  const bow = new THREE.Group();
  const bowMat = mat(0xb3a1e6, 0.75);
  for (const side of [-1, 1] as const) {
    const loop = ball(0.11, bowMat, 16, 12);
    loop.scale.set(1.5, 0.78, 0.45);
    loop.position.set(side * 0.145, 0.015, 0);
    loop.rotation.z = side * 0.42;
    bow.add(loop);
    const tailPart = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 4), bowMat);
    tailPart.castShadow = true;
    tailPart.scale.set(1, 1, 0.35);
    tailPart.position.set(side * 0.075, -0.14, -0.01);
    tailPart.rotation.z = Math.PI + side * 0.35;
    bow.add(tailPart);
  }
  const knot = ball(0.055, bowMat, 14, 12);
  bow.add(knot);
  bow.position.set(0, 1.16, 0.5);
  panda.add(bow);

  /* A winner's medal */
  const medal = new THREE.Group();
  const ribbonMat = mat(0xd88ead, 0.7);
  for (const side of [-1, 1] as const) {
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.016), ribbonMat);
    ribbon.position.set(side * 0.065, 0.11, 0);
    ribbon.rotation.z = side * -0.38;
    medal.add(ribbon);
  }
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.028, 24),
    new THREE.MeshStandardMaterial({ color: 0xe8b954, roughness: 0.35, metalness: 0.65 }),
  );
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, -0.02, 0.01);
  disc.castShadow = true;
  medal.add(disc);
  const discInner = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.034, 24), ribbonMat);
  discInner.rotation.x = Math.PI / 2;
  discInner.position.copy(disc.position);
  medal.add(discInner);
  medal.position.set(0, 1.0, 0.52);
  medal.visible = accessory === "medal";
  panda.add(medal);

  /* A cozy scarf for steady weeks */
  const scarf = new THREE.Group();
  const scarfMat = mat(0xd88ead, 0.9);
  const scarfKnot = ball(0.1, scarfMat, 16, 12);
  scarfKnot.scale.set(1.3, 0.8, 0.7);
  scarf.add(scarfKnot);
  for (const side of [-1, 1] as const) {
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.04), scarfMat);
    scarfTail.castShadow = true;
    scarfTail.position.set(side * 0.09, -0.16, -0.01);
    scarfTail.rotation.z = side * -0.18;
    scarf.add(scarfTail);
  }
  scarf.position.set(0, 1.16, 0.52);
  scarf.visible = accessory === "scarf";
  panda.add(scarf);

  /* The sealed letter she carries */
  const envelope = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.035), mat(0xfffaf2, 0.85));
  paper.castShadow = true;
  envelope.add(paper);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.018), mat(0xf7ead9, 0.85));
  flap.position.set(0, 0.13, 0.02);
  flap.rotation.x = 0.5;
  envelope.add(flap);
  const seal = new THREE.Mesh(heartGeometryOf(THREE), mat(0xf28bb4, 0.6));
  seal.scale.setScalar(0.34);
  seal.position.set(0, 0.01, 0.035);
  envelope.add(seal);
  envelope.position.set(0, 0.8, 0.52);
  envelope.rotation.x = -0.12;
  envelope.visible = letter;
  panda.add(envelope);

  /* Hearts for saying hello */
  const BURST = 14;
  const heartGeometry = heartGeometryOf(THREE);
  const burstMesh = new THREE.InstancedMesh(
    heartGeometry,
    new THREE.MeshStandardMaterial({ color: 0xf28bb4, roughness: 0.55, side: THREE.DoubleSide }),
    BURST,
  );
  burstMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  burstMesh.frustumCulled = false;
  scene.add(burstMesh);
  interface Spark {
    pos: Vector3;
    vel: Vector3;
    rot: Euler;
    spin: Vector3;
    life: number;
  }
  let sparks: Spark[] = [];
  const dummy = new THREE.Object3D();
  const hideSparks = () => {
    dummy.position.set(0, -10, 0);
    dummy.scale.setScalar(0.0001);
    dummy.updateMatrix();
    for (let i = 0; i < BURST; i++) burstMesh.setMatrixAt(i, dummy.matrix);
    burstMesh.instanceMatrix.needsUpdate = true;
  };
  hideSparks();

  /* Interaction: drag to turn, tap to wave */
  let targetY = 0.35;
  let targetX = 0.08;
  let rotY = targetY;
  let rotX = targetX;
  let lastTouch = performance.now();
  let elapsed = 0;
  let waveAt = -10;
  let nextBlink = 2.4;
  let blinkAt = -10;
  let nextCheerAt = 10;
  let nextDanceHeartsAt = 10;

  let mood: PandaMood = initialMood;
  let armLeftBase = -0.55;
  let armRightBase = WAVE_BASE;

  const burstHearts = () => {
    const origin = new THREE.Vector3(0.4, 1.95, 0.3);
    sparks = Array.from({ length: BURST }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 0.8;
      return {
        pos: origin.clone(),
        vel: new THREE.Vector3(
          Math.cos(angle) * speed * 0.5,
          0.85 + Math.random() * 0.7,
          Math.sin(angle) * speed * 0.5,
        ),
        rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5,
        ),
        life: 0,
      };
    });
  };

  const sayHello = () => {
    waveAt = elapsed;
    burstHearts();
  };

  /** Applies a mood's resting pose; the loop adds its motion from there. */
  const applyMood = (next: PandaMood) => {
    mood = next;
    nightcap.visible = next === "sleepy";
    armRightBase = letter ? 1.15 : next === "sleepy" ? 1.3 : WAVE_BASE;
    armLeftBase = letter ? -0.25 : next === "sleepy" ? -0.3 : -0.55;
    armRight.rotation.z = next === "dance" ? 2.55 : armRightBase;
    armLeft.rotation.z = next === "dance" ? -2.55 : armLeftBase;
    const holdX = letter ? -0.85 : 0;
    armRight.rotation.x = holdX;
    armLeft.rotation.x = holdX;
    /* Resting poses for her workout loops — what reduced-motion players see. */
    panda.position.y = 0;
    panda.rotation.x = rotX;
    if (next === "squat") {
      armLeft.rotation.set(-0.75, 0, armLeftBase + 0.12);
      armRight.rotation.set(-0.75, 0, armRightBase - 0.12);
      panda.position.y = -0.2;
      panda.rotation.x = rotX + 0.28;
    } else if (next === "press") {
      armLeft.rotation.set(-0.85, 0, -0.55);
      armRight.rotation.set(-0.5, 0, 0.45);
    } else if (next === "stretch") {
      armLeft.rotation.set(0, 0, -2.5);
      armRight.rotation.set(0, 0, 2.5);
    }
    if (next === "cheer") nextCheerAt = elapsed + 0.25;
    if (next === "dance") nextDanceHeartsAt = elapsed + 0.4;
  };

  let dragging = false;
  let dragMoved = 0;
  let dragStart = 0;
  let lastX = 0;
  let lastY = 0;
  const canvas = renderer.domElement;
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "grab";
  const onDown = (event: PointerEvent) => {
    dragging = true;
    canvas.style.cursor = "grabbing";
    dragMoved = 0;
    dragStart = performance.now();
    lastX = event.clientX;
    lastY = event.clientY;
    lastTouch = dragStart;
    canvas.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    targetY += dx * 0.008;
    targetX = Math.min(0.35, Math.max(-0.15, targetX + dy * 0.005));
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
    if (dragMoved < 7 && performance.now() - dragStart < 350) sayHello();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  /* Sizing */
  const resize = () => {
    const width = host.clientWidth || 200;
    const height = host.clientHeight || 192;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const fitHeight = Math.max(3.1, 2.0 / camera.aspect);
    camera.position.z = fitHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.lookAt(0, 1.12, 0);
    camera.updateProjectionMatrix();
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  applyMood(initialMood);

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

    if (
      spin &&
      !reduced &&
      !dragging &&
      mood !== "sleepy" &&
      mood !== "dance" &&
      mood !== "squat" &&
      mood !== "press" &&
      mood !== "stretch" &&
      performance.now() - lastTouch > 3500
    ) {
      targetY += delta * 0.2;
    }
    if (!reduced && !dragging && mood === "dance") targetY += delta * 0.7;
    const ease = reduced ? 1 : 0.08;
    rotY += (targetY - rotY) * ease;
    rotX += (targetX - rotX) * ease;
    panda.rotation.y = rotY + (!spin && mood !== "dance" && !reduced ? Math.sin(t * 0.45) * 0.1 : 0);
    panda.rotation.x = rotX;

    if (!reduced) {
      const sleepy = mood === "sleepy";
      const breatheFreq = sleepy ? 0.8 : 1.5;
      const breatheAmp = sleepy ? 0.02 : 0.012;
      const breathe = 1 + Math.sin(t * breatheFreq) * breatheAmp;
      body.scale.set(breathe, 1.02 * (1 - (breathe - 1) * 0.6), 0.88 * breathe);
      head.position.y = 1.58 + Math.sin(t * breatheFreq) * breatheAmp;

      if (mood === "dance") {
        head.rotation.z = Math.sin(t * 3) * 0.09;
        head.rotation.x = -0.06 + Math.sin(t * 6) * 0.03;
      } else if (sleepy) {
        head.rotation.z = Math.sin(t * 0.4) * 0.04;
        head.rotation.x = 0.14 + Math.sin(t * 0.5) * 0.05;
      } else {
        head.rotation.z = Math.sin(t * 0.6) * 0.03;
        head.rotation.x = 0;
      }

      if (t > nextBlink) {
        blinkAt = t;
        nextBlink = t + (sleepy ? 3.5 + Math.random() * 2.5 : 2.6 + Math.random() * 2.6);
      }
      const blinkDur = sleepy ? 0.5 : 0.22;
      const blinkAge = t - blinkAt;
      const lid = blinkAge < blinkDur ? Math.sin((blinkAge / blinkDur) * Math.PI) : 0;
      const eyeBase = sleepy ? 0.45 : 1;
      const eyeScale = eyeBase - lid * (eyeBase - 0.08);
      eyeGroups.forEach((group) => group.scale.set(1, eyeScale, 1));

      if (mood === "cheer" && t > nextCheerAt) {
        sayHello();
        nextCheerAt = t + 3.4 + Math.random() * 1.4;
      }
      if (mood === "dance" && t > nextDanceHeartsAt) {
        burstHearts();
        nextDanceHeartsAt = t + 2.4 + Math.random();
      }

      const waveAge = t - waveAt;
      const wave = waveAge < 1.8 ? Math.sin((waveAge / 1.8) * Math.PI) : 0;
      if (mood === "dance") {
        armRight.rotation.z = 2.55 + Math.sin(t * 6) * 0.35 + Math.sin(waveAge * 11) * 0.38 * wave;
        armLeft.rotation.z = -2.55 + Math.sin(t * 6 + Math.PI) * 0.35;
      } else if (mood === "squat") {
        const bend = Math.pow((Math.sin(t * 2.6) + 1) / 2, 1.4);
        armLeft.rotation.x = -bend * 0.85;
        armRight.rotation.x = -bend * 0.85;
        armLeft.rotation.z = armLeftBase + bend * 0.15;
        armRight.rotation.z = armRightBase - bend * 0.15;
        panda.position.y = -bend * 0.26;
        panda.rotation.x = rotX + bend * 0.3;
        head.rotation.x = bend * 0.18;
      } else if (mood === "press") {
        const punchRight = (Math.sin(t * 3.4) + 1) / 2;
        const punchLeft = (Math.sin(t * 3.4 + Math.PI) + 1) / 2;
        armRight.rotation.x = -0.5 - punchRight * 0.85;
        armLeft.rotation.x = -0.5 - punchLeft * 0.85;
        armRight.rotation.z = 0.45 + punchRight * 0.3;
        armLeft.rotation.z = -0.45 - punchLeft * 0.3;
        panda.position.y = Math.abs(Math.sin(t * 3.4)) * 0.04;
        panda.rotation.y = rotY + Math.sin(t * 3.4) * 0.09;
      } else if (mood === "stretch") {
        armRight.rotation.x = 0;
        armLeft.rotation.x = 0;
        armRight.rotation.z = 2.5 + Math.sin(t * 1.5) * 0.35;
        armLeft.rotation.z = -2.5 + Math.sin(t * 1.5 + Math.PI) * 0.35;
        panda.position.y = Math.abs(Math.sin(t * 1.5)) * 0.03;
      } else {
        armRight.rotation.z = armRightBase + Math.sin(t * 1.8) * 0.07 + Math.sin(waveAge * 11) * 0.38 * wave;
        armLeft.rotation.z = armLeftBase;
      }
      const waveHop = waveAge < 0.9 ? Math.abs(Math.sin(waveAge * 5.2)) * 0.14 * wave : 0;
      const danceBounce = mood === "dance" ? Math.abs(Math.sin(t * 6)) * 0.09 : 0;
      if (mood !== "squat" && mood !== "press" && mood !== "stretch") {
        panda.position.y = waveHop + danceBounce;
      }
      head.rotation.z += Math.sin(waveAge * 5.2) * 0.08 * wave;
    }

    if (sparks.length > 0) {
      let alive = false;
      sparks.forEach((spark, index) => {
        spark.life += delta;
        const life01 = spark.life / 1.15;
        if (life01 >= 1) {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        } else {
          alive = true;
          spark.vel.y -= 1.6 * delta;
          spark.pos.addScaledVector(spark.vel, delta);
          spark.rot.x += spark.spin.x * delta;
          spark.rot.y += spark.spin.y * delta;
          spark.rot.z += spark.spin.z * delta;
          dummy.position.copy(spark.pos);
          dummy.rotation.copy(spark.rot);
          dummy.scale.setScalar(Math.sin(Math.min(1, life01) * Math.PI) * 0.55 + 0.08);
        }
        dummy.updateMatrix();
        burstMesh.setMatrixAt(index, dummy.matrix);
      });
      burstMesh.instanceMatrix.needsUpdate = true;
      if (!alive) sparks = [];
    }

    renderer.render(scene, camera);
  };
  tick();

  return {
    setRunning: (next) => {
      running = next;
      lastT = performance.now();
    },
    setMood: applyMood,
    dispose: () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      scene.traverse((object) => {
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const material = object.material as Material | Material[];
          (Array.isArray(material) ? material : [material]).forEach((entry) => entry.dispose());
        }
      });
      renderer.dispose();
      /* Hand the WebGL context straight back: phones only allow a few at a time. */
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

function heartGeometryOf(THREE: Three) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.3);
  shape.bezierCurveTo(0, -0.12, -0.22, 0.02, -0.22, 0.16);
  shape.bezierCurveTo(-0.22, 0.3, -0.11, 0.38, 0, 0.3);
  shape.bezierCurveTo(0.11, 0.38, 0.22, 0.3, 0.22, 0.16);
  shape.bezierCurveTo(0.22, 0.02, 0, -0.12, 0, -0.3);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geometry.translate(0, -0.03, -0.035);
  return geometry;
}
