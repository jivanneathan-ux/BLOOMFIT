import type { ExerciseKind, PlannedExercise } from "./workouts";

export interface ExerciseGuide {
  key: string;
  name: string;
  kind: ExerciseKind;
  muscles: string[];
  equipment: string;
  steps: string[];
  /** One thing to feel or think about. */
  cue: string;
  /** What to do on a tired day, or while learning. */
  easier: string;
  defaults: {
    sets: number;
    reps_min: number | null;
    reps_max: number | null;
    per_side: boolean;
    duration_seconds: number | null;
    rest_seconds: number;
  };
}

const reps = (sets: number, reps_min: number, reps_max: number, rest_seconds: number, per_side = false) => ({
  sets,
  reps_min,
  reps_max,
  per_side,
  duration_seconds: null,
  rest_seconds,
});
const timed = (sets: number, duration_seconds: number, rest_seconds: number, per_side = false) => ({
  sets,
  reps_min: null,
  reps_max: null,
  per_side,
  duration_seconds,
  rest_seconds,
});

const GUIDES: ExerciseGuide[] = [
  {
    key: "hip-thrust-machine",
    name: "Hip thrust machine",
    kind: "strength",
    muscles: ["Glutes", "Hamstrings"],
    equipment: "Hip thrust machine",
    steps: [
      "Sit with your upper back against the pad and the belt or pad resting across your hips.",
      "Place your feet flat, hip-width apart, so your shins are upright at the top.",
      "Push through your heels and lift until your body is one straight line from shoulders to knees.",
      "Squeeze your glutes for a second, then lower slowly.",
    ],
    cue: "Tuck your chin and keep your ribs down, so the work stays in your glutes and not your back.",
    easier: "Use a lighter weight and pause at the top, or do glute bridges on the floor.",
    defaults: reps(4, 10, 12, 90),
  },
  {
    key: "hip-thrust",
    name: "Hip thrust",
    kind: "strength",
    muscles: ["Glutes", "Hamstrings"],
    equipment: "Bench and barbell",
    steps: [
      "Rest your shoulder blades on the edge of a bench with a padded barbell across your hips.",
      "Plant your feet hip-width apart, close enough that your shins are upright at the top.",
      "Drive through your heels until your hips are level with your shoulders.",
      "Pause, squeeze, then lower with control.",
    ],
    cue: "Look forward, not up. Your chin stays gently tucked the whole time.",
    easier: "Swap the barbell for a single dumbbell or do the movement without weight.",
    defaults: reps(3, 10, 10, 90),
  },
  {
    key: "romanian-deadlift",
    name: "Romanian deadlift",
    kind: "strength",
    muscles: ["Hamstrings", "Glutes", "Lower back"],
    equipment: "Barbell",
    steps: [
      "Stand tall with the bar against your thighs and a soft bend in your knees.",
      "Push your hips straight back and let the bar slide down close to your legs.",
      "Stop when you feel a stretch in your hamstrings, usually just below the knee.",
      "Squeeze your glutes and bring your hips forward to stand tall again.",
    ],
    cue: "Think about closing a car door with your hips. Your back stays long and flat.",
    easier: "Use light dumbbells and only go as low as your back stays flat.",
    defaults: reps(3, 10, 10, 90),
  },
  {
    key: "dumbbell-romanian-deadlift",
    name: "Dumbbell Romanian deadlift",
    kind: "strength",
    muscles: ["Hamstrings", "Glutes"],
    equipment: "Pair of dumbbells",
    steps: [
      "Hold a dumbbell in each hand in front of your thighs, knees softly bent.",
      "Slide your hips back while the dumbbells travel down close to your legs.",
      "Pause when your hamstrings feel stretched.",
      "Push the floor away and squeeze your glutes to stand.",
    ],
    cue: "The dumbbells should almost brush your legs all the way down and up.",
    easier: "Lower to just above the knee until the movement feels natural.",
    defaults: reps(3, 10, 10, 75),
  },
  {
    key: "seated-leg-curl",
    name: "Seated leg curl",
    kind: "strength",
    muscles: ["Hamstrings"],
    equipment: "Seated leg curl machine",
    steps: [
      "Line your knees up with the machine's pivot and secure the pad above your knees.",
      "Rest the lower pad just above your heels.",
      "Curl your heels down and back as far as is comfortable.",
      "Let the weight return slowly until your legs are almost straight.",
    ],
    cue: "Take about three seconds on the way back up. That is where the magic happens.",
    easier: "Lower the weight and shorten the range a little.",
    defaults: reps(3, 12, 12, 60),
  },
  {
    key: "lying-leg-curl",
    name: "Lying leg curl",
    kind: "strength",
    muscles: ["Hamstrings"],
    equipment: "Lying leg curl machine",
    steps: [
      "Lie face down with your knees just past the edge of the bench.",
      "Set the pad right above your heels and hold the handles.",
      "Curl your heels towards your bottom without lifting your hips.",
      "Lower slowly until your legs are nearly straight.",
    ],
    cue: "Press your hips into the bench the whole way through.",
    easier: "Use a lighter weight, or curl one leg at a time.",
    defaults: reps(3, 12, 12, 60),
  },
  {
    key: "cable-kickback",
    name: "Cable kickbacks",
    kind: "strength",
    muscles: ["Glutes"],
    equipment: "Cable machine and ankle strap",
    steps: [
      "Clip the ankle strap to a low cable and face the machine, holding it for balance.",
      "Lean forward slightly with a soft bend in your standing leg.",
      "Sweep the working leg back until you feel your glute squeeze.",
      "Return slowly without letting the weight stack touch down.",
    ],
    cue: "Small and controlled beats big and swingy. Your lower back should stay still.",
    easier: "Do it with only your body weight or a light resistance band.",
    defaults: reps(3, 12, 15, 45, true),
  },
  {
    key: "hip-abduction",
    name: "Hip abduction",
    kind: "strength",
    muscles: ["Side glutes"],
    equipment: "Hip abduction machine",
    steps: [
      "Sit tall with the pads resting on the outside of your knees.",
      "Press your knees apart in one smooth movement.",
      "Hold the widest point for a second.",
      "Let the pads come back slowly without the weights crashing together.",
    ],
    cue: "Lean forward a touch from your hips to feel it more in your glutes.",
    easier: "Use a resistance band around your knees while seated.",
    defaults: reps(3, 15, 15, 45),
  },
  {
    key: "leg-press",
    name: "Leg press",
    kind: "strength",
    muscles: ["Quads", "Glutes"],
    equipment: "Leg press machine",
    steps: [
      "Sit back with your hips and lower back flat against the pad.",
      "Place your feet shoulder-width apart in the middle of the platform.",
      "Lower the platform until your knees are bent to about 90 degrees.",
      "Push through your whole foot, stopping just before your knees lock.",
    ],
    cue: "If your bottom lifts off the seat, you have gone low enough.",
    easier: "Use less weight and a slightly shorter range.",
    defaults: reps(3, 12, 12, 90),
  },
  {
    key: "goblet-squat",
    name: "Goblet squat",
    kind: "strength",
    muscles: ["Quads", "Glutes", "Core"],
    equipment: "One dumbbell or kettlebell",
    steps: [
      "Hold one dumbbell upright against your chest with both hands.",
      "Stand with your feet a little wider than your hips, toes turned out slightly.",
      "Sit down between your knees while keeping your chest lifted.",
      "Push the floor away to stand tall.",
    ],
    cue: "Let your knees follow the direction of your toes.",
    easier: "Squat to a bench or chair and stand back up.",
    defaults: reps(3, 12, 12, 75),
  },
  {
    key: "bulgarian-split-squat",
    name: "Bulgarian split squat",
    kind: "strength",
    muscles: ["Glutes", "Quads"],
    equipment: "Bench and dumbbells",
    steps: [
      "Stand a big step in front of a bench and rest the top of one foot on it.",
      "Hold dumbbells by your sides, or hold on to something for balance.",
      "Lower your back knee towards the floor with your chest tall.",
      "Push through your front heel to stand up.",
    ],
    cue: "Lean forward slightly from the hips to feel more glute, stay upright for more thigh.",
    easier: "Keep both feet on the floor and do a simple split squat.",
    defaults: reps(3, 10, 10, 75, true),
  },
  {
    key: "leg-extension",
    name: "Leg extension",
    kind: "strength",
    muscles: ["Quads"],
    equipment: "Leg extension machine",
    steps: [
      "Sit back with your knees at the edge of the seat, in line with the machine's pivot.",
      "Rest the pad on the front of your ankles.",
      "Straighten your legs smoothly and pause at the top.",
      "Lower for about three seconds.",
    ],
    cue: "Squeeze your thighs at the top instead of kicking the weight up.",
    easier: "Lighten the weight and stop just short of fully straight.",
    defaults: reps(3, 12, 12, 60),
  },
  {
    key: "lat-pulldown",
    name: "Lat pulldown",
    kind: "strength",
    muscles: ["Back", "Biceps"],
    equipment: "Lat pulldown machine",
    steps: [
      "Hold the bar a little wider than your shoulders and tuck your thighs under the pad.",
      "Sit tall and draw your shoulders down, away from your ears.",
      "Pull the bar to the top of your chest, leading with your elbows.",
      "Let it rise slowly until your arms are long again.",
    ],
    cue: "Imagine tucking your elbows into your back pockets.",
    easier: "Use a lighter weight and a closer grip.",
    defaults: reps(3, 12, 12, 75),
  },
  {
    key: "seated-cable-row",
    name: "Seated cable row",
    kind: "strength",
    muscles: ["Mid back", "Biceps"],
    equipment: "Cable row machine",
    steps: [
      "Sit tall with your feet on the plates and knees softly bent.",
      "Start with long arms and relaxed shoulders.",
      "Pull the handle to your belly button and squeeze your shoulder blades together.",
      "Reach forward slowly without rounding your back.",
    ],
    cue: "Keep your body still. Only your arms and shoulder blades move.",
    easier: "Lower the weight and pause for a second at your tummy.",
    defaults: reps(3, 12, 12, 75),
  },
  {
    key: "dumbbell-shoulder-press",
    name: "Dumbbell shoulder press",
    kind: "strength",
    muscles: ["Shoulders", "Triceps"],
    equipment: "Bench and dumbbells",
    steps: [
      "Sit with your back supported and the dumbbells at shoulder height.",
      "Brace your tummy and keep your ribs down.",
      "Press up until your arms are almost straight above you.",
      "Lower slowly back to your shoulders.",
    ],
    cue: "Your elbows sit slightly in front of your body, not straight out to the sides.",
    easier: "Press one arm at a time, or use the shoulder press machine.",
    defaults: reps(3, 10, 10, 75),
  },
  {
    key: "lateral-raise",
    name: "Lateral raises",
    kind: "strength",
    muscles: ["Side shoulders"],
    equipment: "Pair of light dumbbells",
    steps: [
      "Stand tall with light dumbbells by your sides and a soft bend in your elbows.",
      "Raise your arms out to the sides until they reach shoulder height.",
      "Pause for a moment.",
      "Lower for about three seconds.",
    ],
    cue: "Think about reaching out to the walls, not up to the ceiling.",
    easier: "Raise one arm at a time or choose the lightest pair.",
    defaults: reps(3, 12, 12, 45),
  },
  {
    key: "chest-press",
    name: "Chest press",
    kind: "strength",
    muscles: ["Chest", "Triceps"],
    equipment: "Chest press machine",
    steps: [
      "Adjust the seat so the handles line up with the middle of your chest.",
      "Sit back with your shoulder blades gently squeezed together.",
      "Press forward until your arms are nearly straight.",
      "Return slowly until you feel a light stretch across your chest.",
    ],
    cue: "Keep your shoulders down and back, resting on the pad.",
    easier: "Use a lighter weight or do push-ups against a wall.",
    defaults: reps(3, 12, 12, 75),
  },
  {
    key: "assisted-pull-up",
    name: "Assisted pull-ups",
    kind: "assisted",
    muscles: ["Back", "Biceps"],
    equipment: "Assisted pull-up machine",
    steps: [
      "Choose how much help you want. A higher number makes it easier.",
      "Kneel on the pad and hold the handles with long arms.",
      "Pull your chest towards the bar, leading with your elbows.",
      "Lower all the way down with control.",
    ],
    cue: "Start every rep by drawing your shoulders down.",
    easier: "Add more help, or swap for the lat pulldown.",
    defaults: reps(3, 10, 10, 90),
  },
  {
    key: "triceps-pushdown",
    name: "Triceps pushdowns",
    kind: "strength",
    muscles: ["Triceps"],
    equipment: "Cable machine with rope or bar",
    steps: [
      "Stand facing the cable with your elbows tucked by your sides.",
      "Push the rope or bar down until your arms are straight.",
      "Pause for a second at the bottom.",
      "Let your hands rise until your forearms are just above parallel.",
    ],
    cue: "Pretend your elbows are pinned to your waist.",
    easier: "Lower the weight and slow everything down.",
    defaults: reps(3, 12, 12, 45),
  },
  {
    key: "plank",
    name: "Plank",
    kind: "timed",
    muscles: ["Deep core"],
    equipment: "Mat",
    steps: [
      "Place your elbows under your shoulders and step your feet back.",
      "Make one long line from your head to your heels.",
      "Squeeze your glutes and draw your belly button in.",
      "Breathe slowly until the timer ends.",
    ],
    cue: "Stop when your hips start to sag. A short, tidy plank is better than a long one.",
    easier: "Drop your knees to the mat.",
    defaults: timed(3, 30, 45),
  },
  {
    key: "side-plank",
    name: "Side plank",
    kind: "timed",
    muscles: ["Obliques", "Side glutes"],
    equipment: "Mat",
    steps: [
      "Lie on your side with your elbow under your shoulder.",
      "Stack your feet, or place one in front of the other.",
      "Lift your hips until your body makes a straight line.",
      "Hold, breathe, then swap sides.",
    ],
    cue: "Push the floor away with your forearm to keep your shoulder strong.",
    easier: "Bend your knees and hold from there.",
    defaults: timed(3, 20, 45, true),
  },
  {
    key: "dead-bug",
    name: "Dead bugs",
    kind: "bodyweight",
    muscles: ["Deep core"],
    equipment: "Mat",
    steps: [
      "Lie on your back with your arms up and your knees bent above your hips.",
      "Gently press your lower back into the mat.",
      "Reach one arm back and stretch the opposite leg out, just above the floor.",
      "Come back to the middle and swap sides.",
    ],
    cue: "Breathe out as you reach. Your lower back never leaves the mat.",
    easier: "Move only your legs, or tap your heel down with a bent knee.",
    defaults: reps(3, 12, 12, 45),
  },
  {
    key: "bird-dog",
    name: "Bird dogs",
    kind: "bodyweight",
    muscles: ["Core", "Lower back", "Glutes"],
    equipment: "Mat",
    steps: [
      "Start on your hands and knees with a flat back.",
      "Reach one arm forward and the opposite leg back.",
      "Pause for two seconds without letting your hips tip.",
      "Return and swap sides.",
    ],
    cue: "Imagine balancing a cup of tea on your lower back.",
    easier: "Move only the leg or only the arm.",
    defaults: reps(3, 12, 12, 45),
  },
  {
    key: "incline-treadmill",
    name: "Incline treadmill",
    kind: "cardio",
    muscles: ["Glutes", "Calves", "Heart"],
    equipment: "Treadmill",
    steps: [
      "Warm up on the flat for a minute or two.",
      "Raise the incline to a level where you can still talk in full sentences.",
      "Walk tall and let your arms swing instead of holding the rails.",
      "Bring the incline down for the last two minutes to cool down.",
    ],
    cue: "Push through your whole foot and enjoy a good playlist.",
    easier: "Lower the incline or the speed. A gentle walk counts.",
    defaults: timed(1, 900, 0),
  },
  {
    key: "stationary-cycling",
    name: "Stationary cycling",
    kind: "cardio",
    muscles: ["Quads", "Heart"],
    equipment: "Exercise bike",
    steps: [
      "Set the saddle so your knee is slightly bent at the bottom of each turn.",
      "Start with light resistance for two minutes.",
      "Find a smooth rhythm you could keep up while chatting.",
      "Ease off for the last minute.",
    ],
    cue: "Relax your shoulders and hold the handlebars lightly.",
    easier: "Keep the resistance low and simply spin.",
    defaults: timed(1, 600, 0),
  },
];

export const EXERCISE_LIBRARY: ReadonlyMap<string, ExerciseGuide> = new Map(
  GUIDES.map((guide) => [guide.key, guide]),
);

export const EXERCISE_LIST: readonly ExerciseGuide[] = [...GUIDES].sort((a, b) =>
  a.name.localeCompare(b.name),
);

/** Turns "Cable crunch!" into "cable-crunch", for exercises she adds herself. */
export function exerciseKeyFromName(name: string) {
  const known = GUIDES.find((guide) => guide.name.toLowerCase() === name.trim().toLowerCase());
  if (known) return known.key;
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "my-exercise";
}

/**
 * Same-kind exercises that work the same muscles, most shared muscles first.
 * Used when a machine is busy mid-workout: swapping within the same kind keeps
 * set counts, reps and timers sensible without touching her plan.
 */
export function swapCandidates(exercise: Pick<PlannedExercise, "key" | "kind" | "muscles">): ExerciseGuide[] {
  if (exercise.muscles.length === 0) return [];
  return GUIDES.filter(
    (guide) =>
      guide.key !== exercise.key &&
      guide.kind === exercise.kind &&
      guide.muscles.some((muscle) => exercise.muscles.includes(muscle)),
  )
    .map((guide) => ({
      guide,
      shared: guide.muscles.filter((muscle) => exercise.muscles.includes(muscle)).length,
    }))
    .sort((a, b) => b.shared - a.shared || a.guide.name.localeCompare(b.guide.name))
    .slice(0, 4)
    .map((entry) => entry.guide);
}

/** Her own steps win over ours. The cue and the softer version come from the library. */
export function guideFor(key: string, instructions: string[] = []) {
  const guide = EXERCISE_LIBRARY.get(key);
  return {
    steps: instructions.length > 0 ? instructions : (guide?.steps ?? []),
    cue: guide?.cue ?? null,
    easier: guide?.easier ?? null,
  };
}
