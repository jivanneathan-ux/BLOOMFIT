import { SHOULDER_HALF, HIP_HALF, SIZE, add, project, solvePose, type Pose, type Vec } from "./figure-model";
import type { Scene } from "./exercise-scenes";

const SKIN = "#f2c4aa";
const SKIN_FAR = "#dfab92";
const TOP = "#d88ead";
const LEGGINGS = "#765365";
const LEGGINGS_FAR = "#5f4152";
const HAIR = "#5a3a38";
const SHOE = "#fff4ee";
const SHOE_FAR = "#ecd9d6";

const path = (...at: Vec[]) =>
  at.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

const Limb = ({ joints, width, color }: { joints: Vec[]; width: number; color: string }) => (
  <path
    d={path(...joints)}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

const Foot = ({ ankle, toe, color }: { ankle: Vec; toe: number; color: string }) => (
  <path
    d={path(project(ankle, toe + 180, 1.5), project(ankle, toe, SIZE.foot - 1))}
    stroke={color}
    strokeWidth={7}
    strokeLinecap="round"
  />
);

const Hand = ({ at, color }: { at: Vec; color: string }) => (
  <circle cx={at[0]} cy={at[1]} r={3.6} fill={color} />
);

/** Draws one moment of a movement. */
export function Figure({ scene, t }: { scene: Scene; t: number }) {
  const pose = scene.pose(t);
  const joints = solvePose(pose);
  return (
    <>
      {scene.behind?.(joints, t)}
      {pose.view === "side" ? <SideBody pose={pose} joints={joints} /> : <FrontBody joints={joints} />}
      {scene.front?.(joints, t)}
    </>
  );
}

function SideBody({
  pose,
  joints: j,
}: {
  pose: Extract<Pose, { view: "side" }>;
  joints: ReturnType<typeof solvePose>;
}) {
  const farShoulder = add(j.shoulder, [-3, -1.5]);
  const farHip = add(j.hip, [-3, -1.5]);
  const back = pose.head - 90;
  return (
    <>
      <Limb joints={[farShoulder, j.farElbow, j.farHand]} width={6.5} color={SKIN_FAR} />
      <Hand at={j.farHand} color={SKIN_FAR} />
      <Foot ankle={j.farAnkle} toe={pose.farToe} color={SHOE_FAR} />
      <Limb joints={[farHip, j.farKnee, j.farAnkle]} width={9} color={LEGGINGS_FAR} />

      <Limb joints={[j.shoulder, j.head]} width={6.5} color={SKIN_FAR} />
      <Foot ankle={j.nearAnkle} toe={pose.nearToe} color={SHOE} />
      <Limb joints={[j.nearKnee, j.nearAnkle]} width={9} color={LEGGINGS} />
      <Limb joints={[j.hip, j.nearKnee]} width={12} color={LEGGINGS} />
      <circle cx={j.hip[0]} cy={j.hip[1]} r={8.6} fill={LEGGINGS} />
      <Limb
        joints={[project(j.hip, pose.torso, 9), project(j.shoulder, pose.torso, -2)]}
        width={14.5}
        color={TOP}
      />

      <Head at={j.head} up={pose.head} back={back} />
      <Limb joints={[j.shoulder, j.nearElbow, j.nearHand]} width={7} color={SKIN} />
      <Hand at={j.nearHand} color={SKIN} />
    </>
  );
}

/** A face in profile with a small bun. `back` points to the back of the head. */
function Head({ at, up, back }: { at: Vec; up: number; back: number }) {
  const bun = project(project(at, back, 9.5), up, 6);
  const hair = project(project(at, back, 2.6), up, 2.4);
  return (
    <>
      <circle cx={bun[0]} cy={bun[1]} r={5} fill={HAIR} />
      <circle cx={hair[0]} cy={hair[1]} r={10.4} fill={HAIR} />
      <circle cx={project(at, back + 180, 1.6)[0]} cy={project(at, back + 180, 1.6)[1]} r={8.6} fill={SKIN} />
      <circle
        cx={project(project(at, back + 180, 5), up, -2.2)[0]}
        cy={project(project(at, back + 180, 5), up, -2.2)[1]}
        r={2}
        fill="#eb9d9d"
        opacity={0.55}
      />
    </>
  );
}

function FrontBody({ joints: j }: { joints: ReturnType<typeof solvePose> }) {
  const [sx, sy] = j.shoulder;
  const [hx, hy] = j.hip;
  const right: Vec = [sx + SHOULDER_HALF, sy];
  const left: Vec = [sx - SHOULDER_HALF, sy];
  return (
    <>
      <path
        d={path([j.nearAnkle[0], j.nearAnkle[1] + 2], [j.nearAnkle[0] + 2, j.nearAnkle[1] + 2])}
        stroke={SHOE}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path
        d={path([j.farAnkle[0] - 2, j.farAnkle[1] + 2], [j.farAnkle[0], j.farAnkle[1] + 2])}
        stroke={SHOE}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <Limb joints={[j.nearKnee, j.nearAnkle]} width={9} color={LEGGINGS} />
      <Limb joints={[j.farKnee, j.farAnkle]} width={9} color={LEGGINGS} />
      <Limb joints={[[hx + HIP_HALF, hy], j.nearKnee]} width={12.5} color={LEGGINGS} />
      <Limb joints={[[hx - HIP_HALF, hy], j.farKnee]} width={12.5} color={LEGGINGS} />

      <Limb joints={[[sx, sy], j.head]} width={7} color={SKIN_FAR} />
      <path
        d={`M${sx - 13} ${sy - 3} Q${sx} ${sy + 3} ${sx + 13} ${sy - 3} Q${sx + 14} ${sy + 12} ${hx + 9.5} ${hy - 12} L${hx + 13} ${hy + 2} Q${hx} ${hy + 8} ${hx - 13} ${hy + 2} L${hx - 9.5} ${hy - 12} Q${sx - 14} ${sy + 12} ${sx - 13} ${sy - 3}Z`}
        fill={TOP}
      />
      <path
        d={`M${hx - 11.6} ${hy - 7} L${hx + 11.6} ${hy - 7} L${hx + 13.4} ${hy + 2} Q${hx} ${hy + 9} ${hx - 13.4} ${hy + 2}Z`}
        fill={LEGGINGS}
      />

      <circle cx={j.head[0]} cy={j.head[1] - 11.5} r={5.2} fill={HAIR} />
      <circle cx={j.head[0]} cy={j.head[1] - 1.5} r={10.8} fill={HAIR} />
      <ellipse cx={j.head[0]} cy={j.head[1] + 1.2} rx={8.2} ry={8.6} fill={SKIN} />
      <path
        d={`M${j.head[0] - 8.4} ${j.head[1] - 0.5} Q${j.head[0] - 6} ${j.head[1] - 8.4} ${j.head[0] + 1} ${j.head[1] - 8} Q${j.head[0] + 7.4} ${j.head[1] - 7.4} ${j.head[0] + 8.4} ${j.head[1] - 0.5} Q${j.head[0] + 5} ${j.head[1] - 5} ${j.head[0]} ${j.head[1] - 5.4} Q${j.head[0] - 5} ${j.head[1] - 5} ${j.head[0] - 8.4} ${j.head[1] - 0.5}Z`}
        fill={HAIR}
      />
      <circle cx={j.head[0] - 4.8} cy={j.head[1] + 3.4} r={1.8} fill="#eb9d9d" opacity={0.6} />
      <circle cx={j.head[0] + 4.8} cy={j.head[1] + 3.4} r={1.8} fill="#eb9d9d" opacity={0.6} />

      <Limb joints={[right, j.nearElbow, j.nearHand]} width={7} color={SKIN} />
      <Limb joints={[left, j.farElbow, j.farHand]} width={7} color={SKIN} />
      <Hand at={j.nearHand} color={SKIN} />
      <Hand at={j.farHand} color={SKIN} />
    </>
  );
}
