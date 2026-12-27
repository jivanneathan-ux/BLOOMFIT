"use client";

import { useEffect, useRef, useState } from "react";
import type { Euler, Group, Material, MeshStandardMaterial, SphereGeometry, Vector3 } from "three";
import { GrowthFlower } from "@/components/illustrations/flower";
import {
  TULIP_FLOWER,
  flowerPose,
  type FlowerPose,
  type MonthFlower,
} from "@/lib/flower";
import { stageInfo, type GrowthStage } from "@/lib/rewards";
import { cn } from "@/lib/utils";

interface Scene {
  applyPose: (pose: FlowerPose) => void;
  setRunning: (running: boolean) => void;
  dispose: () => void;
}

/**
 * Her monthly flower in 3D: drag to turn her, tap to water her.
 * three.js loads only on this page; until (or unless) it arrives, the flat
 * illustration stands in so the card never waits on WebGL.
 */
export function Flower3D({
  stage,
  progress,
  flower = TULIP_FLOWER,
  className,
  interactive = true,
}: {
  stage: GrowthStage;
  /** 0–100 through the current stage, as stageProgress reports. */
  progress: number;
  /** This month's species; December's tulip everywhere it is not passed. */
  flower?: MonthFlower;
  className?: string;
  /** False where the flower sits inside a link: it still sways and turns on its own, but ignores touches. */
  interactive?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const initialRef = useRef({ stage, progress });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    sceneRef.current?.applyPose(flowerPose(stage, progress / 100));
  }, [stage, progress]);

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
        scene = buildScene(THREE, host, flower);
        sceneRef.current = scene;
        scene.applyPose(flowerPose(initialRef.current.stage, initialRef.current.progress / 100));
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
        /* No WebGL here: the illustration simply stays. */
      }
    })();

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [flower]);

  const name = stageInfo(stage).name;
  return (
    <div
      className={cn("relative touch-pan-y overflow-hidden select-none", className)}
      {...(interactive
        ? {
            role: "img" as const,
            "aria-label": `Her ${flower.name.toLowerCase()} at the ${name} stage, in 3D. Drag to turn it, tap to water it.`,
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
        <GrowthFlower stage={stage} flower={flower} className="h-full" />
      </div>
      <div
        ref={hostRef}
        className={cn(
          "absolute inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full",
          !interactive && "pointer-events-none",
        )}
      />
      {interactive ? (
        <p
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-1 text-center text-[0.8125rem] text-muted-foreground"
        >
          Drag to turn her · tap to water her
        </p>
      ) : null}
    </div>
  );
}

type Three = typeof import("three");

function buildScene(THREE: Three, host: HTMLDivElement, species: MonthFlower): Scene {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  const DISTANCE = 6.4;
  camera.position.set(0, 1.95, DISTANCE);
  camera.lookAt(0, 1.35, 0);

  scene.add(new THREE.HemisphereLight(0xfff3e4, 0xe3b3c9, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(3.2, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -2.5;
  sun.shadow.camera.right = 2.5;
  sun.shadow.camera.top = 4;
  sun.shadow.camera.bottom = -1;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffd9e8, 0.5);
  fill.position.set(-4, 3, -2);
  scene.add(fill);

  const mat = (color: number | string, roughness = 0.65) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });

  /* Pot and soil */
  const plant = new THREE.Group();
  scene.add(plant);
  const potProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.52, 0),
    new THREE.Vector2(0.58, 0.08),
    new THREE.Vector2(0.66, 0.42),
    new THREE.Vector2(0.74, 0.46),
    new THREE.Vector2(0.74, 0.58),
    new THREE.Vector2(0.64, 0.58),
    new THREE.Vector2(0.6, 0.5),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 40), mat(0xd98e73, 0.8));
  pot.castShadow = true;
  pot.receiveShadow = true;
  plant.add(pot);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), mat(0x6e5646, 1));
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.5;
  soil.receiveShadow = true;
  plant.add(soil);

  /* Ground shadow catcher */
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 40),
    new THREE.ShadowMaterial({ opacity: 0.16 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  /* Stem */
  const STEM_TOP = 2.08;
  const STEM_BASE = 0.5;
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, STEM_BASE, 0),
    new THREE.Vector3(0.05, 1.05, 0.01),
    new THREE.Vector3(-0.03, 1.55, -0.01),
    new THREE.Vector3(0.06, STEM_TOP, 0),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 24, 0.04, 10), mat(0x69a97b, 0.7));
  stem.castShadow = true;
  plant.add(stem);

  /* Leaves: yaw around the stem, then tilt out. One group per axis so the
     tilt is always radial, never sideways. */
  const leafGeometry = petalGeometry(THREE, 0.34, 0.62, 0.08);
  const makeLeaf = (yaw: number, at: number, tilt: number) => {
    const holder = new THREE.Group();
    holder.position.y = at;
    holder.rotation.y = yaw;
    const pivot = new THREE.Group();
    pivot.rotation.x = tilt;
    const leaf = new THREE.Mesh(leafGeometry, mat(0x7fb98a, 0.75));
    leaf.castShadow = true;
    pivot.add(leaf);
    holder.add(pivot);
    plant.add(holder);
    return holder;
  };
  const leaves = [makeLeaf(-0.6, 0.98, 0.95), makeLeaf(Math.PI + 0.6, 1.32, 1.1)];

  /* Flower head: this month's species, tilted toward her so the bloom
     faces up and out. Petal counts, shapes and colours come from the
     species; the growth pose still only decides how open it is. */
  const head = new THREE.Group();
  head.rotation.x = species.headTilt;
  plant.add(head);
  head.position.y = STEM_TOP;

  const centreGroup = new THREE.Group();
  head.add(centreGroup);
  const outerMat = mat(species.petal[0], 0.55);
  const innerMat = mat(species.petal[1], 0.55);

  if (species.key === "lavender") {
    /* A spike of buds climbing the stem, widest at the bottom. */
    const budGeo = new THREE.SphereGeometry(0.11, 12, 10);
    budGeo.scale(0.85, 1.35, 0.85);
    for (let i = 0; i < 12; i++) {
      const rowT = i / 11;
      const bud = new THREE.Mesh(budGeo, i % 2 ? innerMat : outerMat);
      const angle = i * 2.4;
      const radius = 0.09 * (1 - rowT * 0.55);
      bud.position.set(Math.cos(angle) * radius, 0.16 + i * 0.062, Math.sin(angle) * radius);
      bud.castShadow = true;
      centreGroup.add(bud);
    }
    const tip = new THREE.Mesh(budGeo, outerMat);
    tip.position.y = 0.98;
    tip.scale.setScalar(0.8);
    centreGroup.add(tip);
  } else if (species.centreKind === "disc") {
    /* Sunflower: a seeded disc the rays sit behind. */
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 28), mat(species.centre, 0.8));
    disc.position.y = 0.05;
    disc.castShadow = true;
    centreGroup.add(disc);
    const seedMat = mat(0x5d3a17, 0.85);
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), seedMat);
      seed.position.set(Math.cos(angle) * 0.22, 0.11, Math.sin(angle) * 0.22);
      centreGroup.add(seed);
    }
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), seedMat);
    heart.position.y = 0.11;
    centreGroup.add(heart);
  } else if (species.centreKind === "cone") {
    /* Rose heart / orchid throat: a little cone at the middle. */
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 20), mat(species.centre, 0.55));
    cone.position.y = 0.1;
    cone.castShadow = true;
    centreGroup.add(cone);
  } else if (species.centreKind === "stamens") {
    /* Lily: stamens leaning out, tipped with pollen. */
    const stalkMat = mat(0xf3e3d3, 0.6);
    const tipMat = mat(species.centre, 0.6);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const holder = new THREE.Group();
      holder.rotation.y = angle;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 6), stalkMat);
      stalk.position.set(0, 0.2, 0.16);
      stalk.rotation.x = 0.7;
      holder.add(stalk);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), tipMat);
      tip.position.set(0, 0.36, 0.3);
      tip.scale.set(1, 0.7, 1.6);
      holder.add(tip);
      centreGroup.add(holder);
    }
  } else {
    /* dome: the soft peachy heart the tulip had, tinted per species */
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 20), mat(species.centre, 0.55));
    dome.scale.set(1, 0.62, 1);
    dome.castShadow = true;
    centreGroup.add(dome);
  }

  const petalOuterGeo = petalGeometry(THREE, species.petalWidth, species.petalLength, species.petalCurl);
  const petalInnerGeo = petalGeometry(
    THREE,
    species.petalWidth * 0.72,
    species.petalLength * 0.72,
    species.petalCurl,
  );

  interface Ring { tilts: Group[]; closed: number; openTilt: number }
  const rings: Ring[] = [];
  const makePetals = (
    count: number,
    geometry: SphereGeometry,
    material: MeshStandardMaterial,
    offset: number,
    lift: number,
    phase: number,
  ) => {
    const tilts: Group[] = [];
    for (let i = 0; i < count; i++) {
      const yaw = new THREE.Group();
      yaw.rotation.y = (i / count) * Math.PI * 2 + phase;
      const tilt = new THREE.Group();
      const petal = new THREE.Mesh(geometry, material);
      petal.position.set(0, lift, offset);
      petal.castShadow = true;
      tilt.add(petal);
      yaw.add(tilt);
      head.add(yaw);
      tilts.push(tilt);
    }
    return tilts;
  };
  if (species.outerCount > 0) {
    rings.push({
      tilts: makePetals(species.outerCount, petalOuterGeo, outerMat, species.petalLength * 0.2, 0.02, 0),
      closed: species.tiltClosed,
      openTilt: species.tiltOpen,
    });
  }
  if (species.innerCount > 0) {
    rings.push({
      tilts: makePetals(
        species.innerCount,
        petalInnerGeo,
        innerMat,
        species.petalLength * 0.14,
        0.1,
        Math.PI / Math.max(1, species.innerCount),
      ),
      closed: species.tiltClosed * 0.5,
      openTilt: species.tiltOpen,
    });
  }

  /* Petal burst for watering */
  const BURST = 26;
  const burstMesh = new THREE.InstancedMesh(
    petalGeometry(THREE, 0.16, 0.22, 0.05),
    new THREE.MeshStandardMaterial({ color: species.petal[0], roughness: 0.6, side: THREE.DoubleSide }),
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

  const applyPose = (pose: FlowerPose) => {
    stem.scale.y = pose.stem;
    head.position.y = STEM_BASE + (STEM_TOP - STEM_BASE) * pose.stem;
    head.position.x = 0.06 * pose.stem;
    head.scale.setScalar(Math.max(0.0001, pose.head));
    const centreScale = 0.35 + 0.65 * pose.open;
    if (species.key === "lavender") {
      centreGroup.scale.set(centreScale, 0.3 + 0.7 * pose.open, centreScale);
    } else {
      centreGroup.scale.setScalar(centreScale);
    }
    for (const ring of rings) {
      const tilt = ring.closed + pose.open * (ring.openTilt - ring.closed);
      ring.tilts.forEach((group) => (group.rotation.x = tilt));
    }
    leaves[0].position.y = STEM_BASE + 0.3 * pose.stem * (STEM_TOP - STEM_BASE);
    leaves[1].position.y = STEM_BASE + 0.52 * pose.stem * (STEM_TOP - STEM_BASE);
    const leafScale = Math.max(0.0001, pose.leaf);
    leaves.forEach((leaf) => leaf.scale.setScalar(leafScale));
  };

  /* Interaction: drag to turn, tap to water */
  let targetY = 0.4;
  let targetX = 0.1;
  let rotY = targetY;
  let rotX = targetX;
  let lastTouch = performance.now();
  let elapsed = 0;
  let bounceAt = -10;

  const water = () => {
    bounceAt = elapsed;
    const origin = new THREE.Vector3(head.position.x, head.position.y + 0.35, 0.15);
    sparks = Array.from({ length: BURST }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.7 + Math.random() * 1.1;
      return {
        pos: origin.clone(),
        vel: new THREE.Vector3(
          Math.cos(angle) * speed * 0.55,
          1.5 + Math.random() * 1.3,
          Math.sin(angle) * speed * 0.55,
        ),
        rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6,
        ),
        life: 0,
      };
    });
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
    targetX = Math.min(0.5, Math.max(-0.18, targetX + dy * 0.005));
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
    if (dragMoved < 7 && performance.now() - dragStart < 350) water();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  /* Sizing */
  const resize = () => {
    const width = host.clientWidth || 300;
    const height = host.clientHeight || 256;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = camera.aspect < 1 ? DISTANCE / Math.max(0.55, camera.aspect) : DISTANCE;
    camera.lookAt(0, 1.35, 0);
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

    if (!reduced && !dragging && performance.now() - lastTouch > 3500) targetY += delta * 0.22;
    const ease = reduced ? 1 : 0.08;
    rotY += (targetY - rotY) * ease;
    rotX += (targetX - rotX) * ease;
    plant.rotation.y = rotY;
    plant.rotation.x = rotX;
    if (!reduced) head.rotation.z = Math.sin(t * 0.7) * 0.04;

    const bounceAge = t - bounceAt;
    const bounce = bounceAge < 0.9 ? Math.sin(bounceAge * 10) * 0.05 * (1 - bounceAge / 0.9) : 0;
    plant.scale.set(1 + bounce * 0.5, 1 + bounce, 1 + bounce * 0.5);

    if (sparks.length > 0) {
      let alive = false;
      sparks.forEach((spark, index) => {
        spark.life += delta;
        const life01 = spark.life / 1.25;
        if (life01 >= 1) {
          dummy.position.set(0, -10, 0);
          dummy.scale.setScalar(0.0001);
        } else {
          alive = true;
          spark.vel.y -= 2.4 * delta;
          spark.pos.addScaledVector(spark.vel, delta);
          spark.rot.x += spark.spin.x * delta;
          spark.rot.y += spark.spin.y * delta;
          spark.rot.z += spark.spin.z * delta;
          dummy.position.copy(spark.pos);
          dummy.rotation.copy(spark.rot);
          dummy.scale.setScalar(Math.sin(Math.min(1, life01) * Math.PI) * 0.9 + 0.1);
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
    applyPose,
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

/** A petal shaped from a squashed sphere with its tip curled back. */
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
