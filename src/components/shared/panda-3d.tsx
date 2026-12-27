"use client";

import { useEffect, useRef, useState } from "react";
import type { Euler, Group, Material, MeshStandardMaterial, Vector3 } from "three";
import { Pinky } from "@/components/illustrations/pinky";
import type { PandaAccessory, PandaMood } from "@/lib/panda-mood";
import { DEFAULT_PANDA_LOOK, type PandaLook } from "@/lib/panda-look";
import { cn } from "@/lib/utils";

export type { PandaAccessory, PandaMood };

interface Scene {
  setRunning: (running: boolean) => void;
  setMood: (mood: PandaMood) => void;
  setLook: (look: PandaLook) => void;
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
 * `letter` puts a sealed envelope in her paws; `accessory` is a badge win she wears;
 * `look` is the outfit she picked for Pinky in the dressing room.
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
  look = DEFAULT_PANDA_LOOK,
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
  /** The outfit saved in her dressing room; a badge win shows through while she has not dressed Pinky herself. */
  look?: PandaLook;
  /** Hint line under her; defaults to the drag/tap hint when interactive. */
  hint?: string | false;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const latestMood = useRef(mood);
  const latestLook = useRef(look);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    latestMood.current = mood;
    sceneRef.current?.setMood(mood);
  }, [mood]);

  useEffect(() => {
    latestLook.current = look;
    sceneRef.current?.setLook(look);
  }, [look]);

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
        scene = buildScene(THREE, host, latestMood.current, spin, letter, accessory, latestLook.current);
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

const CREAM = 0xfff8ee;
const PINK = 0xe7549c;
const PINK_SOFT = 0xf6b3c1;

function buildScene(
  THREE: Three,
  host: HTMLDivElement,
  initialMood: PandaMood,
  spin: boolean,
  letter: boolean,
  accessory: PandaAccessory,
  initialLook: PandaLook,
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
  camera.position.set(0, 1.35, DISTANCE);
  camera.lookAt(0, 0.98, 0);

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
  /* Fur with a soft sheen rim, so she reads plush rather than plastic. */
  const fur = (color: number) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 1,
      metalness: 0,
      sheen: 0.7,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color(0xffe3f0),
    });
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

  const cream = fur(CREAM);
  const pink = fur(PINK);

  /* Chibi proportions, like the reference mascots: a huge head over a small
     round body, short pink legs and big feet turned out at the front. The
     `hips` group carries everything above the legs, so a squat can bend at
     the hips while her feet stay planted. */
  const HIPS_Y = 0.36;
  const hips = new THREE.Group();
  hips.position.y = HIPS_Y;
  panda.add(hips);

  const body = ball(0.52, cream);
  body.scale.set(1.04, 1.08, 0.92);
  body.position.y = 0.26;
  hips.add(body);

  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.14, 6, 14), pink);
    leg.castShadow = true;
    leg.position.set(side * 0.26, 0.2, 0.1);
    leg.rotation.set(-0.7, 0, side * -0.25);
    panda.add(leg);
    const foot = ball(0.19, pink);
    foot.scale.set(1.1, 0.55, 1.35);
    foot.position.set(side * 0.33, 0.09, 0.3);
    foot.rotation.y = side * 0.4;
    panda.add(foot);
  }
  const tail = ball(0.14, cream);
  tail.position.set(0, 0.34, -0.44);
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
  bellyFlower.position.set(0.18, 0.14, 0.47);
  bellyFlower.rotation.x = -0.25;
  hips.add(bellyFlower);

  /* Arms in two pieces — shoulder and elbow — so waves bend, punches extend
     and dance arms really dance, instead of one rigid stick rotating. */
  interface Arm {
    shoulder: Group;
    elbow: Group;
  }
  const upperGeometry = new THREE.CapsuleGeometry(0.145, 0.16, 6, 14);
  upperGeometry.translate(0, -0.15, 0);
  const foreGeometry = new THREE.CapsuleGeometry(0.125, 0.14, 6, 14);
  foreGeometry.translate(0, -0.13, 0);
  const makeArm = (side: 1 | -1): Arm => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.52, 0.5, 0.08);
    const upper = new THREE.Mesh(upperGeometry, pink);
    upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    const fore = new THREE.Mesh(foreGeometry, pink);
    fore.castShadow = true;
    elbow.add(fore);
    const paw = ball(0.135, pink);
    paw.scale.set(1, 0.9, 1);
    paw.position.y = -0.27;
    elbow.add(paw);
    shoulder.add(elbow);
    hips.add(shoulder);
    return { shoulder, elbow };
  };
  const leftArm = makeArm(-1);
  const armLeft = leftArm.shoulder;
  const elbowLeft = leftArm.elbow;
  leftArm.shoulder.rotation.set(-0.3, 0, -0.5);
  const rightArm = makeArm(1);
  const armRight = rightArm.shoulder;
  const elbowRight = rightArm.elbow;
  const WAVE_BASE = 2.5;
  armRight.rotation.z = WAVE_BASE;
  elbowRight.rotation.z = -0.45;
  if (letter) {
    armLeft.rotation.x = -0.8;
    armRight.rotation.x = -0.8;
  }

  /* Head: big and low over the body, neckless like the reference mascots.
     Ears sit on pivots so they can lag and flop with secondary motion. */
  const head = new THREE.Group();
  head.position.y = 0.9;
  hips.add(head);
  const skull = ball(0.72, cream, 36, 28);
  skull.scale.set(1.04, 0.94, 0.9);
  head.add(skull);

  const earPivots: Group[] = [];
  for (const side of [-1, 1] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.5, 0.52, -0.08);
    pivot.rotation.z = side * -0.18;
    const ear = ball(0.185, cream);
    ear.scale.set(1, 1, 0.55);
    ear.position.y = 0.07;
    pivot.add(ear);
    const inner = ball(0.115, pink, 18, 14);
    inner.scale.set(1, 1, 0.4);
    inner.position.set(0, 0.07, 0.07);
    pivot.add(inner);
    head.add(pivot);
    earPivots.push(pivot);
  }

  const eyeGroups: Group[] = [];
  for (const side of [-1, 1] as const) {
    /* The big pink eye-patches are the signature: large ovals angled
       diagonally, wider at the top, with a tiny beady eye low inside. */
    const patch = ball(0.27, pink, 24, 18);
    patch.scale.set(1.02, 1.28, 0.34);
    patch.position.set(side * 0.28, 0.0, 0.55);
    patch.rotation.z = side * 0.5;
    head.add(patch);

    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.25, -0.05, 0.66);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 18, 14),
      new THREE.MeshStandardMaterial({ color: 0x2e1a22, roughness: 0.15 }),
    );
    eyeGroup.add(eye);
    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    shine.position.set(0.018, 0.02, 0.042);
    eyeGroup.add(shine);
    head.add(eyeGroup);
    eyeGroups.push(eyeGroup);

    const blush = ball(0.085, mat(PINK_SOFT, 0.95), 16, 12);
    blush.scale.set(1.3, 0.7, 0.28);
    blush.position.set(side * 0.46, -0.24, 0.44);
    blush.castShadow = false;
    head.add(blush);
  }

  const muzzle = ball(0.19, mat(0xfffaf2, 0.95), 20, 16);
  muzzle.scale.set(1.2, 0.72, 0.55);
  muzzle.position.set(0, -0.22, 0.56);
  head.add(muzzle);
  const nose = ball(0.047, mat(0x8a3b5e, 0.5), 16, 12);
  nose.scale.set(1.3, 0.75, 0.6);
  nose.position.set(0, -0.16, 0.68);
  head.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 20, Math.PI), mat(0x8a3b5e, 0.6));
  mouth.position.set(0, -0.225, 0.66);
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
  earFlower.position.set(0.48, 0.42, 0.3);
  earFlower.scale.setScalar(0.55);
  earFlower.rotation.z = -0.3;
  head.add(earFlower);

  /* Her nightcap, for when she is sleepy */
  const nightcap = new THREE.Group();
  const capMat = mat(0xb3a1e6, 0.85);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.085, 10, 28), cream);
  band.castShadow = true;
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.08, 0.95, 1);
  nightcap.add(band);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 20), capMat);
  cone.castShadow = true;
  cone.position.set(0.12, 0.2, -0.02);
  cone.rotation.z = -0.8;
  nightcap.add(cone);
  const pompom = ball(0.09, cream, 14, 12);
  pompom.position.set(0, 0.29, 0);
  cone.add(pompom);
  nightcap.position.set(0, 0.6, 0);
  nightcap.rotation.z = 0.12;
  nightcap.visible = false;
  head.add(nightcap);

  /* A straw sun hat, for sunny streaks */
  const sunHat = new THREE.Group();
  const straw = mat(0xeed9a8, 0.9);
  const dome = ball(0.38, straw);
  dome.scale.set(1, 0.55, 1);
  dome.position.y = 0.03;
  sunHat.add(dome);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.028, 28), straw);
  brim.castShadow = true;
  sunHat.add(brim);
  const hatRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 10, 28), mat(PINK, 0.8));
  hatRibbon.rotation.x = Math.PI / 2;
  hatRibbon.position.y = 0.02;
  sunHat.add(hatRibbon);
  sunHat.position.set(0, 0.55, 0);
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
  bow.position.set(0, 0.4, 0.44);
  bow.scale.setScalar(0.9);
  /* A badge win sits where the bow would, so she never wears both at once. */
  bow.visible = accessory === "none";
  hips.add(bow);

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
  medal.position.set(0, 0.5, 0.54);
  medal.visible = accessory === "medal";
  hips.add(medal);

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
  scarf.position.set(0, 0.58, 0.48);
  scarf.visible = accessory === "scarf";
  hips.add(scarf);

  /* ---- Her dressing-room wardrobe --------------------------------------
     Every piece is built once and toggled by refreshWardrobe. Anchors:
     hats sit on the skull (head local, top ≈ y 0.68), glasses at her eyes
     (±0.25, -0.05, 0.72), outfits wrap the body (hips local), and props
     hang from her right paw (elbow local, paw at y -0.27). */
  let lookState: PandaLook = initialLook;
  let moodState: PandaMood = initialMood;

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b954, roughness: 0.35, metalness: 0.65 });
  const mesh = (geometry: ConstructorParameters<typeof THREE.Mesh>[0], material: Material) => {
    const m = new THREE.Mesh(geometry as never, material);
    m.castShadow = true;
    return m;
  };

  /* Hats */
  const partyHat = new THREE.Group();
  {
    const coneMesh = mesh(new THREE.ConeGeometry(0.3, 0.55, 24), mat(0xf28bb4, 0.7));
    coneMesh.position.y = 0.29;
    partyHat.add(coneMesh);
    const bandMesh = mesh(new THREE.TorusGeometry(0.29, 0.045, 10, 28), mat(0xfffaf2, 0.8));
    bandMesh.rotation.x = Math.PI / 2;
    bandMesh.position.y = 0.03;
    partyHat.add(bandMesh);
    const pom = ball(0.1, cream, 14, 12);
    pom.position.y = 0.6;
    partyHat.add(pom);
    for (const [x, y, z] of [
      [-0.13, 0.2, 0.18],
      [0.13, 0.2, 0.18],
      [0, 0.38, 0.13],
      [-0.07, 0.47, 0.09],
      [0.08, 0.47, 0.09],
    ] as const) {
      const dot = ball(0.045, mat(0xfffaf2, 0.8), 10, 8);
      dot.position.set(x, y, z);
      dot.scale.set(1, 1, 0.5);
      partyHat.add(dot);
    }
    partyHat.position.set(0.1, 0.6, 0);
    partyHat.rotation.z = -0.16;
  }
  head.add(partyHat);

  const crown = new THREE.Group();
  {
    const bandMesh = mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.2, 24), goldMat);
    bandMesh.position.y = 0.1;
    crown.add(bandMesh);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = mesh(new THREE.ConeGeometry(0.075, 0.19, 10), goldMat);
      spike.position.set(Math.sin(a) * 0.34, 0.29, Math.cos(a) * 0.34);
      crown.add(spike);
      const tip = ball(0.04, mat(0xf28bb4, 0.5), 10, 8);
      tip.position.set(Math.sin(a) * 0.34, 0.4, Math.cos(a) * 0.34);
      crown.add(tip);
    }
    for (const [a, color] of [
      [-0.55, 0xf28bb4],
      [0, 0xe0483e],
      [0.55, 0xf28bb4],
    ] as const) {
      const gem = ball(0.05, mat(color, 0.3), 12, 10);
      gem.position.set(Math.sin(a) * 0.38, 0.1, Math.cos(a) * 0.38);
      crown.add(gem);
    }
    crown.position.set(0, 0.58, 0);
    crown.rotation.set(-0.08, 0, 0.07);
  }
  head.add(crown);

  const capHat = new THREE.Group();
  {
    const domeMesh = mesh(new THREE.SphereGeometry(0.76, 28, 18, 0, Math.PI * 2, 0, 1.25), fur(PINK));
    domeMesh.scale.set(1.05, 0.95, 0.92);
    capHat.add(domeMesh);
    const buttonMesh = ball(0.07, mat(0xd13f83, 0.7), 12, 10);
    buttonMesh.position.y = 0.72;
    capHat.add(buttonMesh);
    const brimMesh = ball(0.34, mat(0xd13f83, 0.7));
    brimMesh.scale.set(1.15, 0.2, 1);
    brimMesh.position.set(0, 0.3, 0.66);
    brimMesh.rotation.x = 0.1;
    capHat.add(brimMesh);
    capHat.position.y = 0.06;
  }
  head.add(capHat);

  const beanie = new THREE.Group();
  {
    const domeMesh = mesh(new THREE.SphereGeometry(0.77, 28, 18, 0, Math.PI * 2, 0, 1.35), fur(0xb3a1e6));
    domeMesh.scale.set(1.05, 0.95, 0.92);
    beanie.add(domeMesh);
    const rim = mesh(new THREE.TorusGeometry(0.7, 0.1, 12, 32), fur(0x9a86d9));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.34;
    rim.scale.set(1.05, 0.92, 1);
    beanie.add(rim);
    const pom = ball(0.13, cream, 16, 12);
    pom.position.y = 0.76;
    beanie.add(pom);
    beanie.position.y = 0.04;
  }
  head.add(beanie);

  const catEars = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const earMount = new THREE.Group();
    earMount.position.set(side * 0.44, 0.55, -0.02);
    earMount.rotation.set(-0.12, 0, side * -0.28);
    const outerEar = mesh(new THREE.ConeGeometry(0.17, 0.34, 20), cream);
    outerEar.position.y = 0.12;
    earMount.add(outerEar);
    const innerEar = mesh(new THREE.ConeGeometry(0.1, 0.22, 16), pink);
    innerEar.position.set(0, 0.08, 0.08);
    innerEar.scale.set(1, 1, 0.5);
    earMount.add(innerEar);
    catEars.add(earMount);
  }
  head.add(catEars);

  const flowerCrown = new THREE.Group();
  {
    const ringMesh = mesh(new THREE.TorusGeometry(0.58, 0.055, 10, 36), mat(0x7fae7d, 0.85));
    ringMesh.rotation.x = Math.PI / 2;
    flowerCrown.add(ringMesh);
    const blossomColors = [0xf2a9c6, 0xfffaf2, 0xd9bff0];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const x = Math.cos(a) * 0.58;
      const z = Math.sin(a) * 0.58;
      const blossom = ball(0.075, mat(blossomColors[i % 3], 0.7), 12, 10);
      blossom.scale.set(1, 0.75, 1);
      blossom.position.set(x, 0.05, z);
      flowerCrown.add(blossom);
      const heartDot = ball(0.032, mat(0xe8b954, 0.6), 10, 8);
      heartDot.position.set(x * 1.04, 0.1, z * 1.04);
      flowerCrown.add(heartDot);
      if (i % 2 === 0) {
        const leafBit = ball(0.06, mat(0x7fae7d, 0.85), 10, 8);
        leafBit.scale.set(1.4, 0.5, 0.8);
        leafBit.position.set(Math.cos(a + 0.35) * 0.6, -0.02, Math.sin(a + 0.35) * 0.6);
        leafBit.rotation.y = -a;
        flowerCrown.add(leafBit);
      }
    }
    flowerCrown.position.set(0, 0.46, 0.04);
    flowerCrown.rotation.set(0.22, 0, 0.1);
    flowerCrown.scale.set(1.04, 1, 0.92);
  }
  head.add(flowerCrown);

  /* Glasses, all riding at her eyes */
  const glassesFrame = (material: Material, templeLength = 0.6) => {
    const group = new THREE.Group();
    const bridge = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), material);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, -0.01, 0.73);
    group.add(bridge);
    for (const side of [-1, 1] as const) {
      const temple = mesh(new THREE.BoxGeometry(0.035, 0.035, templeLength), material);
      temple.position.set(side * 0.46, -0.02, 0.73 - templeLength / 2);
      group.add(temple);
    }
    return group;
  };

  const roundGlasses = glassesFrame(mat(0x7a3b52, 0.5));
  for (const side of [-1, 1] as const) {
    const rimMesh = mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 28), mat(0x7a3b52, 0.5));
    rimMesh.position.set(side * 0.25, -0.05, 0.73);
    roundGlasses.add(rimMesh);
  }
  head.add(roundGlasses);

  const darkLens = new THREE.MeshStandardMaterial({ color: 0x2e1a22, roughness: 0.15, metalness: 0.15 });
  const sunglasses = glassesFrame(mat(0x2e1a22, 0.4), 0.55);
  for (const side of [-1, 1] as const) {
    const lens = mesh(new THREE.SphereGeometry(0.17, 20, 14), darkLens);
    lens.scale.set(1.2, 0.82, 0.4);
    lens.position.set(side * 0.25, -0.05, 0.71);
    sunglasses.add(lens);
  }
  head.add(sunglasses);

  const heartGlasses = glassesFrame(mat(0xe7549c, 0.45), 0.5);
  for (const side of [-1, 1] as const) {
    const lens = mesh(heartGeometryOf(THREE), mat(0xf28bb4, 0.35));
    lens.scale.setScalar(0.62);
    lens.position.set(side * 0.25, -0.03, 0.68);
    heartGlasses.add(lens);
  }
  head.add(heartGlasses);

  const starGlasses = glassesFrame(goldMat, 0.5);
  for (const side of [-1, 1] as const) {
    const lens = mesh(starGeometryOf(THREE), goldMat);
    lens.position.set(side * 0.25, -0.04, 0.7);
    starGlasses.add(lens);
  }
  head.add(starGlasses);

  /* Outfits that wrap her body (the bow, medal and scarf keep their groups) */
  const overlay = (color: number, x = 1.06, y = 1.05, z = 0.95) => {
    const piece = ball(0.55, fur(color));
    piece.scale.set(x, y, z);
    piece.position.y = 0.28;
    return piece;
  };

  const dress = new THREE.Group();
  {
    const bodice = ball(0.545, fur(0xef6fa8));
    bodice.scale.set(1.05, 0.92, 0.95);
    bodice.position.y = 0.34;
    dress.add(bodice);
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0xf08bb0, roughness: 0.8, side: THREE.DoubleSide });
    const skirt = mesh(new THREE.CylinderGeometry(0.38, 0.6, 0.48, 26, 1, true), skirtMat);
    skirt.position.y = 0.1;
    dress.add(skirt);
    const hem = mesh(new THREE.TorusGeometry(0.59, 0.035, 10, 36), mat(0xfffaf2, 0.8));
    hem.rotation.x = Math.PI / 2;
    hem.position.y = -0.13;
    dress.add(hem);
    const collar = mesh(new THREE.TorusGeometry(0.3, 0.07, 10, 28), mat(0xfffaf2, 0.8));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.66;
    dress.add(collar);
  }
  hips.add(dress);

  const cape = new THREE.Group();
  {
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xe0483e, roughness: 0.85, side: THREE.DoubleSide });
    const cloth = mesh(new THREE.CylinderGeometry(0.52, 0.68, 0.78, 24, 1, true, Math.PI - 1.15, 2.3), clothMat);
    cloth.position.set(0, 0.22, -0.04);
    cape.add(cloth);
    const collar = mesh(new THREE.TorusGeometry(0.34, 0.07, 10, 28), mat(0xc23a32, 0.8));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.58;
    cape.add(collar);
    const emblem = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 20), goldMat);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0, 0.42, 0.5);
    cape.add(emblem);
  }
  hips.add(cape);

  const hoodie = new THREE.Group();
  {
    hoodie.add(overlay(0x9fd8c0));
    const pocket = mesh(new THREE.BoxGeometry(0.34, 0.2, 0.08), fur(0x8acbb0));
    pocket.position.set(0, 0.02, 0.5);
    pocket.rotation.x = -0.25;
    hoodie.add(pocket);
    const hood = mesh(new THREE.TorusGeometry(0.3, 0.13, 12, 28), fur(0x9fd8c0));
    hood.position.set(0, 0.6, -0.28);
    hood.rotation.x = 1.1;
    hoodie.add(hood);
    for (const side of [-1, 1] as const) {
      const string = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 6), mat(0xfffaf2, 0.9));
      string.position.set(side * 0.09, 0.5, 0.52);
      string.rotation.z = side * 0.15;
      hoodie.add(string);
    }
  }
  hips.add(hoodie);

  const pyjamas = new THREE.Group();
  {
    pyjamas.add(overlay(0xa8c8ec));
    const dotMat = mat(0xfffaf2, 0.85);
    for (const [x, y, z] of [
      [-0.25, 0.45, 0.42],
      [0.25, 0.45, 0.42],
      [0, 0.3, 0.5],
      [-0.38, 0.2, 0.36],
      [0.38, 0.2, 0.36],
      [-0.2, 0.05, 0.47],
      [0.2, 0.05, 0.47],
      [0, -0.08, 0.46],
      [-0.32, -0.12, 0.4],
      [0.32, -0.12, 0.4],
    ] as const) {
      const dot = ball(0.045, dotMat, 10, 8);
      dot.position.set(x, y, z);
      dot.scale.set(1, 1, 0.4);
      dot.castShadow = false;
      pyjamas.add(dot);
    }
    const collar = mesh(new THREE.TorusGeometry(0.28, 0.06, 10, 28), mat(0xf6b3c1, 0.85));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.64;
    pyjamas.add(collar);
  }
  hips.add(pyjamas);

  const tuxedo = new THREE.Group();
  {
    tuxedo.add(overlay(0x4a4450));
    const shirt = ball(0.5, fur(0xfffaf2));
    shirt.scale.set(0.55, 0.85, 0.55);
    shirt.position.set(0, 0.32, 0.28);
    tuxedo.add(shirt);
    for (const y of [0.36, 0.22]) {
      const buttonMesh = ball(0.03, mat(0x2e1a22, 0.4), 10, 8);
      buttonMesh.position.set(0, y, 0.56);
      tuxedo.add(buttonMesh);
    }
    const tieMat = mat(0xd13f4e, 0.7);
    for (const side of [-1, 1] as const) {
      const wing = mesh(new THREE.ConeGeometry(0.07, 0.15, 4), tieMat);
      wing.scale.set(1, 1, 0.4);
      wing.position.set(side * 0.075, 0.64, 0.44);
      wing.rotation.z = side * (Math.PI / 2);
      tuxedo.add(wing);
    }
    const tieKnot = ball(0.04, tieMat, 10, 8);
    tieKnot.position.set(0, 0.64, 0.45);
    tuxedo.add(tieKnot);
  }
  hips.add(tuxedo);

  /* Props in her right paw. Props are built pointing +y; the anchor flips
     them to continue past the paw along the forearm (-y in elbow space). */
  const propAnchor = new THREE.Group();
  propAnchor.position.set(0, -0.3, 0.08);
  propAnchor.rotation.z = Math.PI;
  elbowRight.add(propAnchor);

  const balloonProp = new THREE.Group();
  {
    const stringMesh = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), mat(0xb08968, 0.9));
    stringMesh.position.set(0.06, 0.15, 0);
    stringMesh.rotation.z = -0.22;
    balloonProp.add(stringMesh);
    const balloonMesh = mesh(
      new THREE.SphereGeometry(0.19, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xf28bb4, roughness: 0.25 }),
    );
    balloonMesh.scale.set(1, 1.15, 1);
    balloonMesh.position.set(0.13, 0.47, 0);
    balloonProp.add(balloonMesh);
    const knotMesh = mesh(new THREE.ConeGeometry(0.035, 0.07, 10), mat(0xf28bb4, 0.5));
    knotMesh.rotation.x = Math.PI;
    knotMesh.position.set(0.1, 0.27, 0);
    balloonProp.add(knotMesh);
  }
  propAnchor.add(balloonProp);

  const cupcakeProp = new THREE.Group();
  {
    const wrapper = mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.13, 14), mat(0xc98f6b, 0.85));
    wrapper.position.y = 0.02;
    cupcakeProp.add(wrapper);
    const frosting = ball(0.1, mat(0xf8c8da, 0.7), 16, 12);
    frosting.scale.set(1.1, 0.7, 1.1);
    frosting.position.y = 0.12;
    cupcakeProp.add(frosting);
    const cherry = ball(0.04, mat(0xd13f4e, 0.3), 12, 10);
    cherry.position.set(0.02, 0.2, 0.02);
    cupcakeProp.add(cherry);
  }
  propAnchor.add(cupcakeProp);

  const wandProp = new THREE.Group();
  {
    const stick = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), mat(0xb08968, 0.7));
    stick.position.y = 0.16;
    wandProp.add(stick);
    const star = mesh(starGeometryOf(THREE), goldMat);
    star.scale.setScalar(1.15);
    star.position.y = 0.44;
    wandProp.add(star);
    wandProp.rotation.z = -0.35;
  }
  propAnchor.add(wandProp);

  const icecreamProp = new THREE.Group();
  {
    const coneMesh = mesh(new THREE.ConeGeometry(0.09, 0.2, 14), mat(0xc98f6b, 0.85));
    coneMesh.rotation.x = Math.PI;
    icecreamProp.add(coneMesh);
    const scoop = ball(0.1, mat(0xf8c8da, 0.65), 16, 12);
    scoop.position.y = 0.13;
    icecreamProp.add(scoop);
    const scoop2 = ball(0.08, cream, 14, 12);
    scoop2.position.set(0.03, 0.23, 0);
    icecreamProp.add(scoop2);
    const cherry = ball(0.035, mat(0xd13f4e, 0.3), 12, 10);
    cherry.position.set(0.03, 0.31, 0.02);
    icecreamProp.add(cherry);
  }
  propAnchor.add(icecreamProp);

  const plushProp = new THREE.Group();
  {
    const miniBody = ball(0.17, cream, 18, 14);
    miniBody.position.y = 0.08;
    plushProp.add(miniBody);
    const miniHead = ball(0.19, cream, 20, 16);
    miniHead.position.y = 0.32;
    plushProp.add(miniHead);
    for (const side of [-1, 1] as const) {
      const miniEar = ball(0.06, pink, 12, 10);
      miniEar.position.set(side * 0.13, 0.47, -0.02);
      plushProp.add(miniEar);
      const miniPatch = ball(0.05, pink, 12, 10);
      miniPatch.scale.set(1, 1.25, 0.4);
      miniPatch.position.set(side * 0.07, 0.3, 0.16);
      miniPatch.rotation.z = side * 0.5;
      plushProp.add(miniPatch);
    }
    plushProp.position.y = 0.02;
    plushProp.scale.setScalar(0.85);
  }
  propAnchor.add(plushProp);

  const hatGroups: Partial<Record<PandaLook["hat"], Group>> = {
    party: partyHat,
    crown,
    cap: capHat,
    beanie,
    "cat-ears": catEars,
    "flower-crown": flowerCrown,
  };
  const glassesGroups: Partial<Record<PandaLook["glasses"], Group>> = {
    round: roundGlasses,
    sunglasses,
    hearts: heartGlasses,
    stars: starGlasses,
  };
  const outfitGroups: Partial<Record<PandaLook["outfit"], Group>> = {
    dress,
    cape,
    hoodie,
    pyjamas,
    tuxedo,
  };
  const propGroups: Partial<Record<PandaLook["prop"], Group>> = {
    balloon: balloonProp,
    cupcake: cupcakeProp,
    wand: wandProp,
    icecream: icecreamProp,
    plush: plushProp,
  };

  /**
   * Shows the saved look. While she has not dressed Pinky herself
   * (outfit still the signature bow), a badge win shows through instead —
   * the medal or scarf at her neck, the sun hat on her head.
   */
  const refreshWardrobe = () => {
    const sleepy = moodState === "sleepy";
    const badgeSunHat = accessory === "hat" && lookState.hat === "none";
    for (const [key, group] of Object.entries(hatGroups)) {
      if (group) group.visible = !sleepy && lookState.hat === key;
    }
    sunHat.visible = !sleepy && (lookState.hat === "sunhat" || badgeSunHat);
    nightcap.visible = sleepy;
    for (const [key, group] of Object.entries(glassesGroups)) {
      if (group) group.visible = lookState.glasses === key;
    }
    let outfit: string = lookState.outfit;
    if (outfit === "bow" && (accessory === "medal" || accessory === "scarf")) outfit = accessory;
    bow.visible = outfit === "bow";
    medal.visible = outfit === "medal";
    scarf.visible = outfit === "scarf";
    for (const [key, group] of Object.entries(outfitGroups)) {
      if (group) group.visible = outfit === key;
    }
    for (const [key, group] of Object.entries(propGroups)) {
      if (group) group.visible = !letter && lookState.prop === key;
    }
  };
  refreshWardrobe();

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
  envelope.position.set(0, 0.24, 0.5);
  envelope.scale.setScalar(1.25);
  envelope.rotation.x = -0.12;
  envelope.visible = letter;
  hips.add(envelope);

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
  let targetY = -0.3;
  let targetX = 0.08;
  let rotY = targetY;
  let rotX = targetX;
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
    const origin = new THREE.Vector3(0.55, 1.8, 0.35);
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

  /** A new outfit deserves a little celebration. */
  const applyLook = (next: PandaLook) => {
    lookState = next;
    refreshWardrobe();
    waveAt = elapsed;
    burstHearts();
  };

  /** Applies a mood's resting pose; the loop adds its motion from there. */
  const applyMood = (next: PandaMood) => {
    mood = next;
    moodState = next;
    refreshWardrobe();
    armRightBase = letter ? 0.3 : next === "sleepy" ? 1.3 : WAVE_BASE;
    armLeftBase = letter ? -0.3 : next === "sleepy" ? -0.3 : -0.55;
    armRight.rotation.z = next === "dance" ? 2.7 : armRightBase;
    armLeft.rotation.z = next === "dance" ? -2.7 : armLeftBase;
    const holdX = letter ? -0.7 : 0;
    armRight.rotation.x = holdX;
    armLeft.rotation.x = holdX;
    /* Holding the letter: forearms bend up and in, paws at its front corners. */
    elbowRight.rotation.set(letter ? -1.1 : 0, 0, letter ? -0.55 : -0.45);
    elbowLeft.rotation.set(letter ? -1.1 : 0, 0, letter ? 0.55 : 0.05);
    /* Resting poses for her workout loops — what reduced-motion players see.
       Squats bend at the hips (feet planted); presses chamber the elbows. */
    panda.position.y = 0;
    panda.rotation.x = rotX;
    hips.position.y = HIPS_Y;
    hips.rotation.x = 0;
    if (next === "squat") {
      armLeft.rotation.set(-0.9, 0, -0.3);
      armRight.rotation.set(-0.9, 0, 0.3);
      elbowLeft.rotation.set(-0.8, 0, 0.15);
      elbowRight.rotation.set(-0.8, 0, -0.15);
      hips.position.y = HIPS_Y - 0.14;
      hips.rotation.x = 0.2;
    } else if (next === "press") {
      armLeft.rotation.set(-0.85, 0, -0.55);
      armRight.rotation.set(-0.5, 0, 0.45);
      elbowLeft.rotation.set(-0.95, 0, 0.1);
      elbowRight.rotation.set(-0.95, 0, -0.1);
    } else if (next === "stretch") {
      armLeft.rotation.set(0, 0, -2.8);
      armRight.rotation.set(0, 0, 2.8);
      elbowLeft.rotation.set(0, 0, 0.35);
      elbowRight.rotation.set(0, 0, -0.35);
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
    const fitHeight = Math.max(2.5, 1.95 / camera.aspect);
    camera.position.z = fitHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.lookAt(0, 0.98, 0);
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

    if (!reduced && !dragging && mood === "dance") targetY += delta * 0.7;
    const ease = reduced ? 1 : 0.08;
    rotY += (targetY - rotY) * ease;
    rotX += (targetX - rotX) * ease;
    /* She sways around the way you left her instead of spinning away: the
       dance twirl above is the only full turn now. */
    const sway =
      reduced || dragging || mood === "dance"
        ? 0
        : Math.sin(t * 0.42) * (spin ? 0.5 : 0.1) * (mood === "sleepy" ? 0.25 : 1);
    panda.rotation.y = rotY + sway;
    panda.rotation.x = rotX;

    if (!reduced) {
      const sleepy = mood === "sleepy";
      const breatheFreq = sleepy ? 0.8 : 1.5;
      const breatheAmp = sleepy ? 0.02 : 0.012;
      const breathe = 1 + Math.sin(t * breatheFreq) * breatheAmp;
      body.scale.set(1.04 * breathe, 1.08 * (1 - (breathe - 1) * 0.6), 0.92 * breathe);
      head.position.y = 0.9 + Math.sin(t * breatheFreq) * breatheAmp * 1.4;
      if (mood !== "squat") hips.position.y = HIPS_Y + Math.sin(t * breatheFreq) * 0.012;
      /* Ears lag behind the head's rhythm — small, but it is what makes
         movement feel plush instead of mechanical. */
      earPivots.forEach((pivot, index) => {
        const side = index === 0 ? -1 : 1;
        pivot.rotation.z =
          side * -0.18 +
          Math.sin(t * 2.3 - index * 0.9) * 0.07 +
          (mood === "dance" ? Math.sin(t * 6 - index) * 0.13 : 0);
        pivot.rotation.x = Math.sin(t * 1.9 - index * 1.1) * 0.07;
      });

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
      if (balloonProp.visible) {
        /* Counter the arm so the balloon always floats upright above her paw. */
        balloonProp.rotation.z =
          -(armRight.rotation.z + elbowRight.rotation.z + Math.PI) + Math.sin(t * 1.4) * 0.1;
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
        const beat = Math.sin(t * 6);
        armRight.rotation.z = 2.7 + beat * 0.22 + Math.sin(waveAge * 11) * 0.3 * wave;
        armLeft.rotation.z = -2.7 + Math.sin(t * 6 + Math.PI) * 0.22;
        elbowRight.rotation.z = -0.28 + Math.sin(t * 6 + 0.8) * 0.3;
        elbowLeft.rotation.z = 0.28 + Math.sin(t * 6 + Math.PI + 0.8) * 0.3;
        /* Squash as she lands from each bounce. */
        const squash = Math.max(0, Math.sin(t * 6 - 1.2)) * 0.07;
        body.scale.set(1.04 * (1 + squash * 0.5), 1.08 * (1 - squash), 0.92 * (1 + squash * 0.5));
      } else if (mood === "squat") {
        const bend = Math.pow((Math.sin(t * 2.6) + 1) / 2, 1.4);
        armLeft.rotation.x = -0.35 - bend * 0.55;
        armRight.rotation.x = -0.35 - bend * 0.55;
        armLeft.rotation.z = -(0.3 + bend * 0.18);
        armRight.rotation.z = 0.3 + bend * 0.18;
        elbowLeft.rotation.x = -0.25 - bend * 0.55;
        elbowRight.rotation.x = -0.25 - bend * 0.55;
        /* Feet stay planted: hips drop and lean, body squashes at the bottom. */
        hips.position.y = HIPS_Y - bend * 0.15;
        hips.rotation.x = bend * 0.22;
        head.rotation.x = bend * 0.1;
        body.scale.set(1.04 * (1 + bend * 0.09), 1.08 * (1 - bend * 0.13), 0.92 * (1 + bend * 0.07));
      } else if (mood === "press") {
        const punchRight = (Math.sin(t * 3.4) + 1) / 2;
        const punchLeft = (Math.sin(t * 3.4 + Math.PI) + 1) / 2;
        armRight.rotation.x = -0.5 - punchRight * 0.4;
        armLeft.rotation.x = -0.5 - punchLeft * 0.4;
        armRight.rotation.z = 0.45 + punchRight * 0.3;
        armLeft.rotation.z = -0.45 - punchLeft * 0.3;
        /* The elbow extends to throw the punch, then chambers again. */
        elbowRight.rotation.x = -0.15 - punchRight * 0.95;
        elbowLeft.rotation.x = -0.15 - punchLeft * 0.95;
        hips.position.y = HIPS_Y + Math.abs(Math.sin(t * 3.4)) * 0.03;
      } else if (mood === "stretch") {
        armRight.rotation.x = 0;
        armLeft.rotation.x = 0;
        armRight.rotation.z = 2.8 + Math.sin(t * 1.5) * 0.2;
        armLeft.rotation.z = -2.8 + Math.sin(t * 1.5 + Math.PI) * 0.2;
        elbowRight.rotation.z = -0.35 + Math.sin(t * 1.5) * 0.3;
        elbowLeft.rotation.z = 0.35 + Math.sin(t * 1.5 + Math.PI) * 0.3;
        hips.position.y = HIPS_Y + Math.abs(Math.sin(t * 1.5)) * 0.035;
      } else {
        armRight.rotation.z = armRightBase + Math.sin(t * 1.8) * 0.07 + Math.sin(waveAge * 11) * 0.3 * wave;
        armLeft.rotation.z = armLeftBase;
        /* The wave lives in the elbow now: forearm flaps, shoulder stays soft. */
        elbowRight.rotation.z = (letter ? -0.55 : -0.45) + Math.sin(waveAge * 11) * 0.6 * wave;
        elbowLeft.rotation.z = (letter ? 0.55 : 0.05) + Math.sin(t * 1.8) * 0.05;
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
    setLook: applyLook,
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

function starGeometryOf(THREE: Three) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.09 : 0.2;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 1,
  });
  geometry.translate(0, 0, -0.02);
  return geometry;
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
