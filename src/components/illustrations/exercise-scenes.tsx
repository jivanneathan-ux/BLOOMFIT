import type { ReactNode } from "react";
import {
  angles,
  between,
  points,
  project,
  reach,
  snap,
  type FrontPose,
  type Joints,
  type Limb,
  type Pose,
  type SidePose,
  type Vec,
} from "./figure-model";

export interface Scene {
  pose: (t: number) => Pose;
  /** "there-and-back" for lifts, "cycle" for walking and pedalling, "hold" for planks. */
  motion: "there-and-back" | "cycle" | "hold";
  /** Which moment to show when the picture is still. */
  still: number;
  behind?: (joints: Joints, t: number) => ReactNode;
  front?: (joints: Joints, t: number) => ReactNode;
}

const FRAME = "#c9bce6";
const PAD = "#a797cf";
const IRON = "#8d7ca6";

/* ---- Equipment ---------------------------------------------------------- */

const Line = ({
  from,
  to,
  width = 4,
  color = FRAME,
}: {
  from: Vec;
  to: Vec;
  width?: number;
  color?: string;
}) => (
  <line
    x1={from[0]}
    y1={from[1]}
    x2={to[0]}
    y2={to[1]}
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
  />
);
const Cable = ({ from, to }: { from: Vec; to: Vec }) => <Line from={from} to={to} width={1.4} color={IRON} />;
const Box = ({
  x,
  y,
  w,
  h,
  r = 4,
  color = PAD,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  color?: string;
}) => <rect x={x} y={y} width={w} height={h} rx={r} fill={color} />;
const Roller = ({ at, r = 6 }: { at: Vec; r?: number }) => (
  <>
    <circle cx={at[0]} cy={at[1]} r={r} fill={PAD} />
    <circle cx={at[0]} cy={at[1]} r={r * 0.35} fill={FRAME} />
  </>
);
const Plate = ({ at, r = 15 }: { at: Vec; r?: number }) => (
  <>
    <circle cx={at[0]} cy={at[1]} r={r} fill={IRON} opacity={0.92} />
    <circle cx={at[0]} cy={at[1]} r={r * 0.68} fill="none" stroke={FRAME} strokeWidth={1.6} />
    <circle cx={at[0]} cy={at[1]} r={2.6} fill={FRAME} />
  </>
);
const Dumbbell = ({ at, angle = 0, length = 16 }: { at: Vec; angle?: number; length?: number }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${angle})`}>
    <rect x={-length / 2} y={-1.6} width={length} height={3.2} rx={1.6} fill={FRAME} />
    <rect x={-length / 2 - 2} y={-5} width={6} height={10} rx={2} fill={IRON} />
    <rect x={length / 2 - 4} y={-5} width={6} height={10} rx={2} fill={IRON} />
  </g>
);
const Bench = ({ x, y, w }: { x: number; y: number; w: number }) => (
  <>
    <Line from={[x + 7, y + 6]} to={[x + 5, 156]} />
    <Line from={[x + w - 7, y + 6]} to={[x + w - 5, 156]} />
    <Box x={x} y={y} w={w} h={8} />
  </>
);
const Mat = () => <Box x={26} y={156} w={188} h={5} r={2.5} color={PAD} />;
/** A weight stack with a tall frame. */
const Tower = ({ x, top = 26 }: { x: number; top?: number }) => (
  <>
    <rect x={x} y={top} width={18} height={158 - top} rx={5} fill={FRAME} />
    {[0, 1, 2, 3, 4].map((row) => (
      <rect key={row} x={x + 3.5} y={112 + row * 8} width={11} height={6} rx={1.5} fill={PAD} />
    ))}
  </>
);
/** A padded back rest, drawn as a thick line. */
const BackRest = ({ from, to }: { from: Vec; to: Vec }) => <Line from={from} to={to} width={9} color={PAD} />;

/* ---- Poses -------------------------------------------------------------- */

const GROUND = 153;

type SideInput = Partial<Omit<SidePose, "view">> & Pick<SidePose, "hip" | "torso" | "nearArm" | "nearLeg">;
const side = (input: SideInput): SidePose => ({
  view: "side",
  head: input.torso,
  farArm: input.nearArm,
  farLeg: input.nearLeg,
  nearToe: 0,
  farToe: input.nearToe ?? 0,
  ...input,
});
const front = (hip: Vec, shoulder: Vec, arm: Limb, leg: Limb): FrontPose => ({
  view: "front",
  hip,
  shoulder,
  arm,
  leg,
});

const standing = points(129, 122, 130, GROUND);
const seatedFront = points(133, 126, 132, GROUND);

const hinge = between(
  side({ hip: [112, 90], torso: -90, nearArm: angles(80, 82), nearLeg: reach(112, GROUND, -1) }),
  side({ hip: [92, 95], torso: -22, head: -28, nearArm: angles(92, 94), nearLeg: reach(112, GROUND, -1) }),
);

const thrust = between(
  side({
    hip: [104, 140],
    torso: -138,
    head: -118,
    nearArm: angles(38, 20),
    nearLeg: reach(143, GROUND, -1),
  }),
  side({
    hip: [112, 114],
    torso: -178,
    head: -146,
    nearArm: angles(22, -8),
    nearLeg: reach(143, GROUND, -1),
  }),
);

const seatedMachine = (shin: number, arm: Limb, torso = -100) =>
  side({ hip: [92, 113], torso, head: -90, nearArm: arm, nearLeg: angles(0, shin), nearToe: shin - 90 });

const treadmillY = (x: number) => 151 - (x - 60) * 0.17;
const walking = (t: number): SidePose => {
  const foot = (phase: number): { at: Vec; toe: number } => {
    const p = ((phase % 1) + 1) % 1;
    // First half: the foot rides back on the belt. Second half: it swings forward.
    if (p < 0.5) {
      const x = 137 - (p / 0.5) * 46;
      return { at: [x, treadmillY(x) - 5], toe: -10 + (p / 0.5) * 22 };
    }
    const s = (p - 0.5) / 0.5;
    const x = 91 + s * 46;
    return { at: [x, treadmillY(x) - 5 - Math.sin(Math.PI * s) * 11], toe: 40 * (1 - s) - 10 };
  };
  const near = foot(t);
  const far = foot(t + 0.5);
  const swing = Math.cos(2 * Math.PI * t);
  return side({
    hip: [111, 80 + Math.abs(swing) * 1.5],
    torso: -82,
    head: -84,
    nearArm: angles(92 + swing * 26, 28 + swing * 18),
    farArm: angles(92 - swing * 26, 28 - swing * 18),
    nearLeg: reach(near.at[0], near.at[1], -1),
    farLeg: reach(far.at[0], far.at[1], -1),
    nearToe: near.toe,
    farToe: far.toe,
  });
};

const PEDAL: Vec = [126, 131];
const cycling = (t: number): SidePose => {
  const near = project(PEDAL, t * 360 - 90, 14);
  const far = project(PEDAL, t * 360 + 90, 14);
  return side({
    hip: [95, 84],
    torso: -58,
    head: -72,
    nearArm: reach(152, 74, 1),
    nearLeg: reach(near[0], near[1] - 4, -1),
    farLeg: reach(far[0], far[1] - 4, -1),
    nearToe: 6,
    farToe: 6,
  });
};

/* ---- Scenes ------------------------------------------------------------- */

const SCENES: Record<string, Scene> = {
  "hip-thrust-machine": {
    pose: thrust,
    motion: "there-and-back",
    still: 1,
    behind: (j) => (
      <>
        <Line from={[40, 156]} to={[168, 156]} width={5} />
        <Line from={[52, 156]} to={[56, 120]} width={6} />
        <Line from={[158, 154]} to={[158, 118]} />
        <Line from={[158, 118]} to={[j.hip[0] + 4, j.hip[1] - 13]} />
        <BackRest from={[50, 114]} to={[70, 128]} />
      </>
    ),
    front: (j) => <Roller at={[j.hip[0] + 2, j.hip[1] - 13]} r={8} />,
  },
  "hip-thrust": {
    pose: thrust,
    motion: "there-and-back",
    still: 1,
    behind: () => <Bench x={42} y={122} w={36} />,
    front: (j) => <Plate at={[j.hip[0] + 2, j.hip[1] - 11]} r={15} />,
  },
  "romanian-deadlift": {
    pose: hinge,
    motion: "there-and-back",
    still: 1,
    front: (j) => <Plate at={j.nearHand} r={15} />,
  },
  "dumbbell-romanian-deadlift": {
    pose: hinge,
    motion: "there-and-back",
    still: 1,
    behind: (j) => <Dumbbell at={j.farHand} />,
    front: (j) => <Dumbbell at={j.nearHand} />,
  },
  "seated-leg-curl": {
    pose: between(seatedMachine(8, reach(110, 101, 1)), seatedMachine(112, reach(110, 101, 1))),
    motion: "there-and-back",
    still: 0.75,
    behind: (j) => (
      <>
        <Line from={[62, 156]} to={[142, 156]} width={5} />
        <Line from={[96, 126]} to={[96, 156]} width={6} />
        <BackRest from={[80, 118]} to={[72, 74]} />
        <Box x={74} y={121} w={48} h={9} />
        <Line from={j.nearKnee} to={[j.nearAnkle[0] - 4, j.nearAnkle[1] + 3]} />
      </>
    ),
    front: (j) => {
      const calf = project(
        j.nearKnee,
        (Math.atan2(j.nearAnkle[1] - j.nearKnee[1], j.nearAnkle[0] - j.nearKnee[0]) * 180) / Math.PI,
        25,
      );
      const away = project(
        calf,
        (Math.atan2(j.nearAnkle[1] - j.nearKnee[1], j.nearAnkle[0] - j.nearKnee[0]) * 180) / Math.PI + 90,
        10,
      );
      return (
        <>
          <Roller at={away} />
          <Roller at={[114, 102]} r={5.5} />
        </>
      );
    },
  },
  "lying-leg-curl": {
    pose: between(
      side({
        hip: [112, 106],
        torso: 180,
        head: 186,
        nearArm: reach(60, 129, -1),
        nearLeg: angles(3, 3),
        nearToe: 62,
      }),
      side({
        hip: [112, 106],
        torso: 180,
        head: 186,
        nearArm: reach(60, 129, -1),
        nearLeg: angles(3, -106),
        nearToe: -40,
      }),
    ),
    motion: "there-and-back",
    still: 0.8,
    behind: (j) => (
      <>
        <Line from={[50, 156]} to={[162, 156]} width={5} />
        <Line from={[72, 120]} to={[68, 156]} width={6} />
        <Line from={[130, 120]} to={[134, 156]} width={6} />
        <Box x={54} y={114} w={90} h={9} />
        <Line from={[144, 116]} to={j.nearAnkle} />
      </>
    ),
    front: (j) => {
      const angle = snap(
        (Math.atan2(j.nearAnkle[1] - j.nearKnee[1], j.nearAnkle[0] - j.nearKnee[0]) * 180) / Math.PI,
      );
      return <Roller at={project(project(j.nearKnee, angle, 26), angle - 90, 10)} />;
    },
  },
  "cable-kickback": {
    pose: between(
      side({
        hip: [108, 91],
        torso: -66,
        head: -66,
        nearArm: reach(158, 78, 1),
        nearLeg: angles(74, 100),
        farLeg: reach(110, GROUND, -1),
        nearToe: 12,
        farToe: 0,
      }),
      side({
        hip: [108, 91],
        torso: -60,
        head: -62,
        nearArm: reach(158, 78, 1),
        nearLeg: angles(136, 152),
        farLeg: reach(110, GROUND, -1),
        nearToe: 62,
        farToe: 0,
      }),
    ),
    motion: "there-and-back",
    still: 1,
    behind: (j) => (
      <>
        <Tower x={172} />
        <Line from={[158, 70]} to={[158, 88]} />
        <Line from={[158, 79]} to={[174, 79]} />
        <Cable from={[172, 150]} to={j.nearAnkle} />
      </>
    ),
    front: (j) => (
      <circle cx={j.nearAnkle[0]} cy={j.nearAnkle[1]} r={5} fill="none" stroke={IRON} strokeWidth={2.4} />
    ),
  },
  "hip-abduction": {
    pose: between(
      front([120, 114], [120, 76], reach(144, 114, -1), points(129, 130, 130, GROUND)),
      front([120, 114], [120, 76], reach(144, 114, -1), points(156, 127, 158, 150)),
    ),
    motion: "there-and-back",
    still: 1,
    behind: () => (
      <>
        <Box x={98} y={56} w={44} h={64} r={10} />
        <Box x={92} y={116} w={56} h={14} r={7} color={FRAME} />
        <Line from={[120, 130]} to={[120, 156]} width={8} />
        <Line from={[94, 156]} to={[146, 156]} width={5} />
      </>
    ),
    front: (j) => (
      <>
        <Box x={j.nearKnee[0] + 5} y={j.nearKnee[1] - 9} w={9} h={20} />
        <Box x={j.farKnee[0] - 14} y={j.farKnee[1] - 9} w={9} h={20} />
      </>
    ),
  },
  "leg-press": {
    pose: between(
      side({
        hip: [90, 130],
        torso: -134,
        head: -112,
        nearArm: reach(108, 134, -1),
        nearLeg: reach(124, 106, -1),
        nearToe: -126,
      }),
      side({
        hip: [90, 130],
        torso: -134,
        head: -112,
        nearArm: reach(108, 134, -1),
        nearLeg: reach(139, 95, -1),
        nearToe: -126,
      }),
    ),
    motion: "there-and-back",
    still: 0.35,
    behind: (j) => (
      <>
        <Line from={[44, 156]} to={[196, 156]} width={5} />
        <Line from={[112, 150]} to={[196, 90]} width={5} />
        <Line from={[186, 97]} to={[186, 156]} width={5} />
        <BackRest from={[92, 142]} to={[56, 106]} />
        <Line from={[74, 128]} to={[70, 156]} width={6} />
        <Line from={project(j.nearAnkle, 54, 12)} to={project(j.nearAnkle, -126, 19)} width={7} color={PAD} />
        <Plate at={project(j.nearAnkle, -36, 20)} r={13} />
      </>
    ),
  },
  "goblet-squat": {
    pose: between(
      side({ hip: [112, 91], torso: -88, nearArm: angles(72, -48), nearLeg: reach(112, GROUND, -1) }),
      side({
        hip: [91, 124],
        torso: -62,
        head: -74,
        nearArm: angles(62, -42),
        nearLeg: reach(112, GROUND, -1),
      }),
    ),
    motion: "there-and-back",
    still: 1,
    front: (j) => <Dumbbell at={[j.nearHand[0] + 2, j.nearHand[1]]} angle={90} length={18} />,
  },
  "bulgarian-split-squat": {
    pose: between(
      side({
        hip: [110, 93],
        torso: -84,
        nearArm: angles(92, 90),
        nearLeg: reach(131, GROUND, -1),
        farLeg: reach(64, 122, -1),
        nearToe: 0,
        farToe: 165,
      }),
      side({
        hip: [103, 121],
        torso: -72,
        head: -76,
        nearArm: angles(92, 90),
        nearLeg: reach(131, GROUND, -1),
        farLeg: reach(64, 122, -1),
        nearToe: 0,
        farToe: 165,
      }),
    ),
    motion: "there-and-back",
    still: 1,
    behind: (j) => (
      <>
        <Bench x={36} y={127} w={36} />
        <Dumbbell at={j.farHand} />
      </>
    ),
    front: (j) => <Dumbbell at={j.nearHand} />,
  },
  "leg-extension": {
    pose: between(seatedMachine(98, reach(98, 119, 1), -98), seatedMachine(8, reach(98, 119, 1), -98)),
    motion: "there-and-back",
    still: 0.85,
    behind: (j) => (
      <>
        <Line from={[62, 156]} to={[142, 156]} width={5} />
        <Line from={[96, 126]} to={[96, 156]} width={6} />
        <BackRest from={[80, 118]} to={[73, 74]} />
        <Box x={74} y={121} w={48} h={9} />
        <Line from={j.nearKnee} to={j.nearAnkle} />
      </>
    ),
    front: (j) => {
      const angle = snap(
        (Math.atan2(j.nearAnkle[1] - j.nearKnee[1], j.nearAnkle[0] - j.nearKnee[0]) * 180) / Math.PI,
      );
      return <Roller at={project(project(j.nearKnee, angle, 25), angle - 90, 10)} />;
    },
  },
  "lat-pulldown": {
    pose: between(
      front([120, 116], [120, 78], reach(150, 40, 1), seatedFront),
      front([120, 116], [120, 78], reach(151, 76, 1), seatedFront),
    ),
    motion: "there-and-back",
    still: 0.9,
    behind: (j) => (
      <>
        <Line from={[84, 14]} to={[156, 14]} width={6} />
        <Line from={[86, 14]} to={[86, 156]} width={5} />
        <Line from={[154, 14]} to={[154, 156]} width={5} />
        <Cable from={[120, 14]} to={[120, j.nearHand[1]]} />
        <Box x={98} y={118} w={44} h={10} r={5} />
        <Line from={[120, 128]} to={[120, 156]} width={7} />
        <Line from={[78, j.nearHand[1] + 7]} to={[88, j.nearHand[1]]} color={IRON} />
        <Line from={[162, j.nearHand[1] + 7]} to={[152, j.nearHand[1]]} color={IRON} />
        <Line from={[88, j.nearHand[1]]} to={[152, j.nearHand[1]]} color={IRON} />
      </>
    ),
    front: () => <Box x={98} y={113} w={44} h={8} />,
  },
  "seated-cable-row": {
    pose: between(
      side({
        hip: [82, 118],
        torso: -76,
        head: -78,
        nearArm: reach(131, 98, 1),
        nearLeg: reach(139, 128, -1),
        nearToe: -82,
      }),
      side({
        hip: [82, 118],
        torso: -94,
        head: -90,
        nearArm: reach(103, 104, 1),
        nearLeg: reach(139, 128, -1),
        nearToe: -82,
      }),
    ),
    motion: "there-and-back",
    still: 0.9,
    behind: (j) => (
      <>
        <Tower x={184} />
        <Cable from={[184, 101]} to={j.nearHand} />
        <Bench x={56} y={126} w={54} />
        <Line from={[147, 112]} to={[147, 140]} width={6} color={PAD} />
        <Line from={[147, 138]} to={[186, 154]} />
      </>
    ),
    front: (j) => (
      <Line
        from={[j.nearHand[0] + 1, j.nearHand[1] - 6]}
        to={[j.nearHand[0] + 1, j.nearHand[1] + 6]}
        color={IRON}
      />
    ),
  },
  "dumbbell-shoulder-press": {
    pose: between(
      front([120, 114], [120, 76], reach(150, 62, 1), seatedFront),
      front([120, 114], [120, 76], reach(141, 36, 1), seatedFront),
    ),
    motion: "there-and-back",
    still: 0.85,
    behind: () => (
      <>
        <Box x={99} y={62} w={42} h={58} r={9} />
        <Box x={96} y={117} w={48} h={11} r={5} />
        <Line from={[120, 128]} to={[120, 156]} width={8} />
      </>
    ),
    front: (j) => (
      <>
        <Dumbbell at={j.nearHand} />
        <Dumbbell at={j.farHand} />
      </>
    ),
  },
  "lateral-raise": {
    pose: between(
      front([120, 92], [120, 54], angles(80, 84), standing),
      front([120, 92], [120, 54], angles(6, 2), standing),
    ),
    motion: "there-and-back",
    still: 0.9,
    front: (j, t) => (
      <>
        <Dumbbell at={j.nearHand} angle={90 - t * 86} length={13} />
        <Dumbbell at={j.farHand} angle={-90 + t * 86} length={13} />
      </>
    ),
  },
  "chest-press": {
    pose: between(
      side({
        hip: [88, 118],
        torso: -95,
        head: -90,
        nearArm: reach(110, 90, 1),
        nearLeg: reach(122, GROUND, -1),
      }),
      side({
        hip: [88, 118],
        torso: -95,
        head: -90,
        nearArm: reach(126, 86, 1),
        nearLeg: reach(122, GROUND, -1),
      }),
    ),
    motion: "there-and-back",
    still: 0.9,
    behind: (j) => (
      <>
        <Line from={[56, 156]} to={[164, 156]} width={5} />
        <Line from={[156, 156]} to={[150, 34]} width={5} />
        <Line from={[150, 34]} to={[j.nearHand[0] + 2, j.nearHand[1] - 10]} />
        <BackRest from={[76, 122]} to={[72, 74]} />
        <Box x={72} y={126} w={42} h={9} />
        <Line from={[92, 134]} to={[92, 156]} width={6} />
      </>
    ),
    front: (j) => (
      <Line
        from={[j.nearHand[0] + 2, j.nearHand[1] - 11]}
        to={[j.nearHand[0] + 2, j.nearHand[1] + 7]}
        color={IRON}
      />
    ),
  },
  "assisted-pull-up": {
    pose: between(
      front([120, 112], [120, 74], reach(147, 35, 1), points(129, 141, 129, 143)),
      front([120, 84], [120, 46], reach(147, 35, 1), points(129, 113, 129, 115)),
    ),
    motion: "there-and-back",
    still: 0.85,
    behind: (j) => (
      <>
        <Line from={[66, 22]} to={[66, 156]} width={6} />
        <Line from={[174, 22]} to={[174, 156]} width={6} />
        <Line from={[66, 24]} to={[174, 24]} width={6} />
        <Line from={[147, 26]} to={[147, 40]} color={IRON} />
        <Line from={[93, 26]} to={[93, 40]} color={IRON} />
        <Line from={[132, j.nearKnee[1] + 9]} to={[174, j.nearKnee[1] + 9]} />
      </>
    ),
    front: (j) => <Box x={100} y={j.nearKnee[1] + 4} w={40} h={9} />,
  },
  "triceps-pushdown": {
    pose: between(
      side({
        hip: [104, 91],
        torso: -82,
        head: -84,
        nearArm: angles(98, -24),
        nearLeg: reach(104, GROUND, -1),
      }),
      side({
        hip: [104, 91],
        torso: -82,
        head: -84,
        nearArm: angles(98, 74),
        nearLeg: reach(104, GROUND, -1),
      }),
    ),
    motion: "there-and-back",
    still: 0.95,
    behind: (j) => (
      <>
        <Tower x={160} top={16} />
        <Line from={[128, 18]} to={[172, 18]} width={6} />
        <Cable from={[132, 20]} to={j.nearHand} />
      </>
    ),
    front: (j) => (
      <Line
        from={[j.nearHand[0] - 3, j.nearHand[1] + 5]}
        to={[j.nearHand[0] + 3, j.nearHand[1] - 5]}
        color={IRON}
      />
    ),
  },
  plank: {
    pose: between(
      side({
        hip: [112, 137],
        torso: -10,
        head: -12,
        nearArm: angles(90, 0),
        nearLeg: reach(47, 150, 1),
        farLeg: reach(44, 149, 1),
        nearToe: 84,
      }),
      side({
        hip: [112, 135],
        torso: -7,
        head: -10,
        nearArm: angles(92, 0),
        nearLeg: reach(47, 150, 1),
        farLeg: reach(44, 149, 1),
        nearToe: 84,
      }),
    ),
    motion: "hold",
    still: 0.5,
    behind: () => <Mat />,
  },
  "side-plank": {
    pose: between(
      side({
        hip: [121, 137],
        torso: -14,
        head: -16,
        nearArm: angles(-92, -88),
        farArm: angles(88, 2),
        nearLeg: reach(54, 152, 1),
        farLeg: reach(51, 151, 1),
        nearToe: -72,
      }),
      side({
        hip: [121, 134.5],
        torso: -10,
        head: -14,
        nearArm: angles(-90, -90),
        farArm: angles(88, 2),
        nearLeg: reach(54, 152, 1),
        farLeg: reach(51, 151, 1),
        nearToe: -72,
      }),
    ),
    motion: "hold",
    still: 0.5,
    behind: () => <Mat />,
  },
  "dead-bug": {
    pose: between(
      side({
        hip: [122, 147],
        torso: 180,
        head: 184,
        nearArm: angles(-90, -90),
        nearLeg: angles(-90, 0),
        nearToe: -80,
      }),
      side({
        hip: [122, 147],
        torso: 180,
        head: 184,
        nearArm: angles(-168, -172),
        farArm: angles(-90, -90),
        nearLeg: angles(-90, 0),
        farLeg: angles(-12, -6),
        nearToe: -80,
        farToe: -76,
      }),
    ),
    motion: "there-and-back",
    still: 1,
    behind: () => <Mat />,
  },
  "bird-dog": {
    pose: between(
      side({
        hip: [94, 119],
        torso: -8,
        head: -6,
        nearArm: reach(131, 153, -1),
        farArm: angles(90, 88),
        nearLeg: angles(90, 176),
        nearToe: 178,
      }),
      side({
        hip: [94, 119],
        torso: -8,
        head: -10,
        nearArm: reach(131, 153, -1),
        farArm: angles(-10, -10),
        nearLeg: angles(182, 180),
        farLeg: angles(90, 176),
        nearToe: 120,
        farToe: 178,
      }),
    ),
    motion: "there-and-back",
    still: 1,
    behind: () => <Mat />,
  },
  "incline-treadmill": {
    pose: walking,
    motion: "cycle",
    still: 0.04,
    behind: () => (
      <>
        <Line from={[176, 134]} to={[186, 62]} width={6} />
        <Line from={[178, 60]} to={[194, 66]} width={7} color={PAD} />
        <Line from={[186, 72]} to={[158, 80]} width={4} />
        <Line from={[174, 136]} to={[174, 156]} width={5} />
        <Line from={[58, 154]} to={[184, 132.5]} width={9} color={PAD} />
      </>
    ),
  },
  "stationary-cycling": {
    pose: cycling,
    motion: "cycle",
    still: 0.12,
    behind: () => (
      <>
        <Line from={[74, 156]} to={[176, 156]} width={5} />
        <Line from={[96, 94]} to={[108, 152]} width={6} />
        <Line from={[108, 122]} to={[158, 128]} width={6} />
        <Line from={[158, 154]} to={[150, 78]} width={6} />
        <Line from={[143, 76]} to={[158, 72]} width={5} color={PAD} />
        <circle cx={158} cy={134} r={19} fill={PAD} opacity={0.75} />
        <circle cx={158} cy={134} r={12} fill="none" stroke={FRAME} strokeWidth={2} />
        <Box x={81} y={90} w={27} h={7} />
      </>
    ),
    front: (_, t) => (
      <>
        <Line
          from={project(PEDAL, t * 360 - 90, 14)}
          to={project(PEDAL, t * 360 + 90, 14)}
          width={3}
          color={IRON}
        />
        <circle cx={PEDAL[0]} cy={PEDAL[1]} r={4.5} fill={IRON} />
      </>
    ),
  },
};

export const sceneFor = (key: string): Scene | null => (Object.hasOwn(SCENES, key) ? SCENES[key] : null);
