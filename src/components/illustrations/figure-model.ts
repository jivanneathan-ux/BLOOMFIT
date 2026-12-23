/**
 * A tiny skeleton for the exercise illustrations. Hands and feet are placed where they
 * touch the equipment, and elbows and knees are solved from there, so limbs always keep
 * their length while the figure moves.
 */
export type Vec = readonly [number, number];

export type Limb =
  | { type: "reach"; to: Vec; bend: 1 | -1 }
  | { type: "angles"; upper: number; lower: number }
  | { type: "points"; mid: Vec; end: Vec };

export interface SidePose {
  view: "side";
  hip: Vec;
  /** Direction from hip to shoulder in degrees. -90 is upright, 0 points right. */
  torso: number;
  head: number;
  nearArm: Limb;
  farArm: Limb;
  nearLeg: Limb;
  farLeg: Limb;
  nearToe: number;
  farToe: number;
}

export interface FrontPose {
  view: "front";
  /** Middle of the hips and of the shoulders. */
  hip: Vec;
  shoulder: Vec;
  /** Right-hand side of the picture. The other side is mirrored. */
  arm: Limb;
  leg: Limb;
}

export type Pose = SidePose | FrontPose;

export const SIZE = {
  torso: 38,
  neck: 17,
  upperArm: 21,
  forearm: 21,
  thigh: 32,
  shin: 31,
  foot: 10,
} as const;

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixVec = (a: Vec, b: Vec, t: number): Vec => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
/**
 * Browsers and Node disagree about the last digits of sine and cosine. Snapping to a fine
 * grid gives the server and every phone exactly the same drawing.
 */
export const snap = (value: number) => Math.round(value * 64) / 64;
const snapVec = ([x, y]: Vec): Vec => [snap(x), snap(y)];
export const project = (from: Vec, degrees: number, length: number): Vec => [
  snap(from[0] + Math.cos(rad(degrees)) * length),
  snap(from[1] + Math.sin(rad(degrees)) * length),
];
export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];

export const reach = (x: number, y: number, bend: 1 | -1): Limb => ({ type: "reach", to: [x, y], bend });
export const angles = (upper: number, lower = upper): Limb => ({ type: "angles", upper, lower });
export const points = (mx: number, my: number, ex: number, ey: number): Limb => ({
  type: "points",
  mid: [mx, my],
  end: [ex, ey],
});

/** Finds the middle joint and the end of a limb. */
export function solveLimb(root: Vec, limb: Limb, upper: number, lower: number): { mid: Vec; end: Vec } {
  if (limb.type === "points") return { mid: limb.mid, end: limb.end };
  if (limb.type === "angles") {
    const mid = project(root, limb.upper, upper);
    return { mid, end: project(mid, limb.lower, lower) };
  }
  const dx = limb.to[0] - root[0];
  const dy = limb.to[1] - root[1];
  const distance = Math.min(Math.max(Math.hypot(dx, dy), 0.001), upper + lower - 0.01);
  const direction = Math.atan2(dy, dx);
  const cosine = (upper ** 2 + distance ** 2 - lower ** 2) / (2 * upper * distance);
  const offset = Math.acos(Math.min(1, Math.max(-1, cosine))) * limb.bend;
  const mid: Vec = [
    snap(root[0] + Math.cos(direction + offset) * upper),
    snap(root[1] + Math.sin(direction + offset) * upper),
  ];
  const end: Vec = [
    snap(root[0] + Math.cos(direction) * distance),
    snap(root[1] + Math.sin(direction) * distance),
  ];
  return { mid, end };
}

function mixLimb(a: Limb, b: Limb, t: number): Limb {
  if (a.type === "reach" && b.type === "reach")
    return { type: "reach", to: mixVec(a.to, b.to, t), bend: a.bend };
  if (a.type === "angles" && b.type === "angles")
    return { type: "angles", upper: mix(a.upper, b.upper, t), lower: mix(a.lower, b.lower, t) };
  if (a.type === "points" && b.type === "points")
    return { type: "points", mid: mixVec(a.mid, b.mid, t), end: mixVec(a.end, b.end, t) };
  return t < 0.5 ? a : b;
}

/** A movement between two positions. t is 0 at the start and 1 at the end. */
export function between<P extends Pose>(from: P, to: P): (t: number) => P {
  return (t) => {
    if (from.view === "side" && to.view === "side") {
      return {
        view: "side",
        hip: mixVec(from.hip, to.hip, t),
        torso: mix(from.torso, to.torso, t),
        head: mix(from.head, to.head, t),
        nearArm: mixLimb(from.nearArm, to.nearArm, t),
        farArm: mixLimb(from.farArm, to.farArm, t),
        nearLeg: mixLimb(from.nearLeg, to.nearLeg, t),
        farLeg: mixLimb(from.farLeg, to.farLeg, t),
        nearToe: mix(from.nearToe, to.nearToe, t),
        farToe: mix(from.farToe, to.farToe, t),
      } as P;
    }
    if (from.view === "front" && to.view === "front") {
      return {
        view: "front",
        hip: mixVec(from.hip, to.hip, t),
        shoulder: mixVec(from.shoulder, to.shoulder, t),
        arm: mixLimb(from.arm, to.arm, t),
        leg: mixLimb(from.leg, to.leg, t),
      } as P;
    }
    return from;
  };
}

export interface Joints {
  hip: Vec;
  shoulder: Vec;
  head: Vec;
  nearHand: Vec;
  nearElbow: Vec;
  farHand: Vec;
  farElbow: Vec;
  nearKnee: Vec;
  nearAnkle: Vec;
  farKnee: Vec;
  farAnkle: Vec;
}

export const SHOULDER_HALF = 13;
export const HIP_HALF = 7;
/** The far arm and leg sit slightly behind, which gives the flat drawing some depth. */
const FAR_OFFSET: Vec = [-3, -1.5];

export function solvePose(moment: Pose): Joints {
  const pose = { ...moment, hip: snapVec(moment.hip) };
  if (pose.view === "side") {
    const shoulder = project(pose.hip, pose.torso, SIZE.torso);
    const farShoulder = add(shoulder, FAR_OFFSET);
    const farHip = add(pose.hip, FAR_OFFSET);
    const nearArm = solveLimb(shoulder, pose.nearArm, SIZE.upperArm, SIZE.forearm);
    const farArm = solveLimb(farShoulder, pose.farArm, SIZE.upperArm, SIZE.forearm);
    const nearLeg = solveLimb(pose.hip, pose.nearLeg, SIZE.thigh, SIZE.shin);
    const farLeg = solveLimb(farHip, pose.farLeg, SIZE.thigh, SIZE.shin);
    return {
      hip: pose.hip,
      shoulder,
      head: project(shoulder, pose.head, SIZE.neck),
      nearHand: nearArm.end,
      nearElbow: nearArm.mid,
      farHand: farArm.end,
      farElbow: farArm.mid,
      nearKnee: nearLeg.mid,
      nearAnkle: nearLeg.end,
      farKnee: farLeg.mid,
      farAnkle: farLeg.end,
    };
  }
  const right: Vec = add(pose.shoulder, [SHOULDER_HALF, 0]);
  const rightHip: Vec = add(pose.hip, [HIP_HALF, 0]);
  const arm = solveLimb(right, pose.arm, SIZE.upperArm, SIZE.forearm);
  const leg = solveLimb(rightHip, pose.leg, SIZE.thigh, SIZE.shin);
  const mirror = ([x, y]: Vec): Vec => [2 * pose.hip[0] - x, y];
  return {
    hip: pose.hip,
    shoulder: pose.shoulder,
    head: add(pose.shoulder, [0, -SIZE.neck]),
    nearHand: arm.end,
    nearElbow: arm.mid,
    farHand: mirror(arm.end),
    farElbow: mirror(arm.mid),
    nearKnee: leg.mid,
    nearAnkle: leg.end,
    farKnee: mirror(leg.mid),
    farAnkle: mirror(leg.end),
  };
}
