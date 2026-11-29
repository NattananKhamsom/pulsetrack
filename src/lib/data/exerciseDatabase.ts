import type { ExerciseWithMuscles, Muscle } from '../types/database';

export const ALL_MUSCLES: Record<string, Muscle> = {
  chest: { id: 'm-chest', name: 'chest', body_region: 'upper', svg_front_id: 'front-chest', svg_back_id: null },
  shoulder_front: { id: 'm-shoulder-front', name: 'shoulder_front', body_region: 'upper', svg_front_id: 'front-shoulder', svg_back_id: null },
  tricep: { id: 'm-tricep', name: 'tricep', body_region: 'upper', svg_front_id: null, svg_back_id: 'back-tricep' },
  lat: { id: 'm-lat', name: 'lat', body_region: 'upper', svg_front_id: null, svg_back_id: 'back-lat' },
  trap_upper: { id: 'm-trap-upper', name: 'trap_upper', body_region: 'upper', svg_front_id: 'front-trap-upper', svg_back_id: 'back-trap-upper' },
  trap_mid: { id: 'm-trap-mid', name: 'trap_mid', body_region: 'upper', svg_front_id: null, svg_back_id: 'back-trap-mid' },
  rear_delt: { id: 'm-rear-delt', name: 'rear_delt', body_region: 'upper', svg_front_id: null, svg_back_id: 'back-rear-delt' },
  bicep: { id: 'm-bicep', name: 'bicep', body_region: 'upper', svg_front_id: 'front-bicep', svg_back_id: null },
  rhomboid: { id: 'm-rhomboid', name: 'rhomboid', body_region: 'upper', svg_front_id: null, svg_back_id: 'back-rhomboid' },
  quad: { id: 'm-quad', name: 'quad', body_region: 'lower', svg_front_id: 'front-quad', svg_back_id: null },
  hamstring: { id: 'm-hamstring', name: 'hamstring', body_region: 'lower', svg_front_id: null, svg_back_id: 'back-hamstring' },
  glute: { id: 'm-glute', name: 'glute', body_region: 'lower', svg_front_id: null, svg_back_id: 'back-glute' },
  hip_flexor: { id: 'm-hip-flexor', name: 'hip_flexor', body_region: 'lower', svg_front_id: 'front-hip-flexor', svg_back_id: null },
  calf: { id: 'm-calf', name: 'calf', body_region: 'lower', svg_front_id: 'front-calf', svg_back_id: 'back-calf' },
  abs: { id: 'm-abs', name: 'abs', body_region: 'core', svg_front_id: 'front-abs', svg_back_id: null },
  obliques: { id: 'm-obliques', name: 'obliques', body_region: 'core', svg_front_id: 'front-obliques', svg_back_id: null },
  lower_back: { id: 'm-lower-back', name: 'lower_back', body_region: 'upper', svg_front_id: null, svg_back_id: 'back-lower-back' },
};

function createExercise(
  id: string,
  name: string,
  _legacyCategory: string,
  description: string,
  equipment: string,
  muscles: { muscleKey: keyof typeof ALL_MUSCLES; role: 'primary' | 'secondary' }[]
): ExerciseWithMuscles {
  return {
    id,
    user_id: null,
    name,
    description,
    equipment,
    media_url: null,
    created_at: new Date().toISOString(),
    exercise_muscles: muscles.map((m, idx) => ({
      id: `${id}-em-${idx}`,
      exercise_id: id,
      muscle_id: ALL_MUSCLES[m.muscleKey]?.id || `m-${m.muscleKey}`,
      role: m.role,
      muscle: ALL_MUSCLES[m.muscleKey] || {
        id: `m-${m.muscleKey}`,
        name: m.muscleKey,
        body_region: 'upper',
        svg_front_id: null,
        svg_back_id: null,
      },
    })),
  };
}

export const COMPREHENSIVE_EXERCISES: ExerciseWithMuscles[] = [
  // ================= PUSH EXERCISES =================
  createExercise(
    'c1000000-0000-0000-0000-000000000001',
    'Barbell Bench Press',
    'push',
    'Classic horizontal push targeting overall chest, triceps, and anterior deltoids.',
    'Barbell & Bench',
    [
      { muscleKey: 'chest', role: 'primary' },
      { muscleKey: 'tricep', role: 'secondary' },
      { muscleKey: 'shoulder_front', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000002',
    'Dumbbell Shoulder Press',
    'push',
    'Vertical push with dumbbells for anterior and lateral deltoid hypertrophy.',
    'Dumbbells',
    [
      { muscleKey: 'shoulder_front', role: 'primary' },
      { muscleKey: 'tricep', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000003',
    'Push-up',
    'push',
    'Fundamental bodyweight push movement for chest, front shoulders, and core.',
    'Bodyweight',
    [
      { muscleKey: 'chest', role: 'primary' },
      { muscleKey: 'tricep', role: 'secondary' },
      { muscleKey: 'abs', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000004',
    'Incline Dumbbell Press',
    'push',
    'Incline push emphasizing clavicular upper chest fibers and front deltoids.',
    'Dumbbells & Incline Bench',
    [
      { muscleKey: 'chest', role: 'primary' },
      { muscleKey: 'shoulder_front', role: 'secondary' },
      { muscleKey: 'tricep', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000005',
    'Overhead Barbell Press (OHP)',
    'push',
    'Heavy standing compound vertical press building boulder shoulders and core stability.',
    'Barbell',
    [
      { muscleKey: 'shoulder_front', role: 'primary' },
      { muscleKey: 'tricep', role: 'secondary' },
      { muscleKey: 'trap_upper', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000006',
    'Parallel Bar Dips',
    'push',
    'Compound bodyweight vertical dip emphasizing lower pectorals and triceps.',
    'Dip Station',
    [
      { muscleKey: 'tricep', role: 'primary' },
      { muscleKey: 'chest', role: 'secondary' },
      { muscleKey: 'shoulder_front', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000007',
    'Cable Chest Fly',
    'push',
    'Isolation chest movement providing constant tension across the entire range of motion.',
    'Cable Machine',
    [
      { muscleKey: 'chest', role: 'primary' },
      { muscleKey: 'shoulder_front', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000008',
    'Tricep Rope Pushdown',
    'push',
    'Direct triceps isolation targeting lateral and medial heads with peak contraction.',
    'Cable Machine',
    [
      { muscleKey: 'tricep', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000009',
    'Skull Crushers (Lying Triceps Ext)',
    'push',
    'Direct overload for the long head of the triceps with deep elbow flexion stretch.',
    'EZ Bar / Dumbbells',
    [
      { muscleKey: 'tricep', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000010',
    'Dumbbell Lateral Raise',
    'push',
    'Essential shoulder isolation exercise building side-delt width and shoulder balance.',
    'Dumbbells',
    [
      { muscleKey: 'shoulder_front', role: 'primary' },
      { muscleKey: 'trap_upper', role: 'secondary' },
    ]
  ),

  // ================= PULL EXERCISES =================
  createExercise(
    'c1000000-0000-0000-0000-000000000011',
    'Bodyweight Pull-up',
    'pull',
    'King of upper body vertical pull movements for lat width and bicep recruitment.',
    'Pull-up Bar',
    [
      { muscleKey: 'lat', role: 'primary' },
      { muscleKey: 'bicep', role: 'secondary' },
      { muscleKey: 'rhomboid', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000012',
    'Cable Lat Pulldown',
    'pull',
    'Controlled vertical cable pull targeting the latissimus dorsi and scapular depression.',
    'Cable Lat Pulldown',
    [
      { muscleKey: 'lat', role: 'primary' },
      { muscleKey: 'bicep', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000013',
    'Bent-over Barbell Row',
    'pull',
    'Heavy horizontal compound row for lat thickness, mid-traps, and rhomboids.',
    'Barbell',
    [
      { muscleKey: 'lat', role: 'primary' },
      { muscleKey: 'trap_mid', role: 'primary' },
      { muscleKey: 'rhomboid', role: 'secondary' },
      { muscleKey: 'bicep', role: 'secondary' },
      { muscleKey: 'lower_back', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000014',
    'Seated Cable Row',
    'pull',
    'Horizontal cable row focusing on mid-back thickness, rhomboids, and lower traps.',
    'Cable Row Machine',
    [
      { muscleKey: 'trap_mid', role: 'primary' },
      { muscleKey: 'rhomboid', role: 'primary' },
      { muscleKey: 'lat', role: 'secondary' },
      { muscleKey: 'bicep', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000015',
    'Single-Arm Dumbbell Row',
    'pull',
    'Unilateral lat movement allowing deep stretch at the bottom and full contraction.',
    'Dumbbell & Bench',
    [
      { muscleKey: 'lat', role: 'primary' },
      { muscleKey: 'bicep', role: 'secondary' },
      { muscleKey: 'rhomboid', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000016',
    'Cable Face Pull',
    'pull',
    'Crucial postural and rotator cuff exercise for rear delts, upper traps, and upper back health.',
    'Cable Machine & Rope',
    [
      { muscleKey: 'rear_delt', role: 'primary' },
      { muscleKey: 'trap_upper', role: 'secondary' },
      { muscleKey: 'rhomboid', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000017',
    'Rear Delt Reverse Pec Deck Fly',
    'pull',
    'Direct rear deltoid isolation that corrects forward rounded shoulder posture.',
    'Pec Deck Machine',
    [
      { muscleKey: 'rear_delt', role: 'primary' },
      { muscleKey: 'trap_mid', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000018',
    'Barbell Bicep Curl',
    'pull',
    'Compound arm builder loading both heads of the biceps brachii.',
    'Barbell / EZ Bar',
    [
      { muscleKey: 'bicep', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000019',
    'Dumbbell Hammer Curl',
    'pull',
    'Neutral-grip curl emphasizing the brachialis and brachioradialis forearm thickness.',
    'Dumbbells',
    [
      { muscleKey: 'bicep', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000020',
    'Barbell Shrugs',
    'pull',
    'Direct vertical elevation loading the upper trapezius for neck and collar stability.',
    'Barbell',
    [
      { muscleKey: 'trap_upper', role: 'primary' },
    ]
  ),

  // ================= QUADRICEPS (LEGS FRONT) =================
  createExercise(
    'c1000000-0000-0000-0000-000000000021',
    'Barbell Back Squat',
    'quad',
    'The king of lower body exercises, developing massive quadriceps, glutes, and core bracing.',
    'Barbell & Squat Rack',
    [
      { muscleKey: 'quad', role: 'primary' },
      { muscleKey: 'glute', role: 'secondary' },
      { muscleKey: 'hamstring', role: 'secondary' },
      { muscleKey: 'abs', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000022',
    'Barbell Front Squat',
    'quad',
    'Upright squat variation focusing maximum load onto the vastus medialis and rectus femoris.',
    'Barbell & Squat Rack',
    [
      { muscleKey: 'quad', role: 'primary' },
      { muscleKey: 'abs', role: 'secondary' },
      { muscleKey: 'glute', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000023',
    'Leg Press (45 Degree)',
    'quad',
    'Heavy quad overload with stabilized lumbar spine, allowing deep knee flexion.',
    'Leg Press Machine',
    [
      { muscleKey: 'quad', role: 'primary' },
      { muscleKey: 'glute', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000024',
    'Leg Extension',
    'quad',
    'Open-chain knee extension isolating all 4 heads of the quadriceps in peak contraction.',
    'Leg Extension Machine',
    [
      { muscleKey: 'quad', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000025',
    'Bulgarian Split Squat',
    'quad',
    'Brutal unilateral leg builder addressing left/right asymmetry in quads and glutes.',
    'Dumbbells & Bench',
    [
      { muscleKey: 'quad', role: 'primary' },
      { muscleKey: 'glute', role: 'secondary' },
      { muscleKey: 'hamstring', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000026',
    'Walking Dumbbell Lunges',
    'quad',
    'Dynamic multi-joint movement building quad endurance, knee stability, and glute drive.',
    'Dumbbells',
    [
      { muscleKey: 'quad', role: 'primary' },
      { muscleKey: 'glute', role: 'secondary' },
      { muscleKey: 'calf', role: 'secondary' },
    ]
  ),

  // ================= HAMSTRINGS (LEGS BACK) =================
  createExercise(
    'c1000000-0000-0000-0000-000000000027',
    'Romanian Deadlift (RDL)',
    'hamstring',
    'Hip hinge movement creating intense eccentric stretch on hamstrings and gluteus maximus.',
    'Barbell / Dumbbells',
    [
      { muscleKey: 'hamstring', role: 'primary' },
      { muscleKey: 'glute', role: 'secondary' },
      { muscleKey: 'lower_back', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000028',
    'Lying Leg Curl',
    'hamstring',
    'Knee flexion isolation for the biceps femoris and semitendinosus across a full range.',
    'Leg Curl Machine',
    [
      { muscleKey: 'hamstring', role: 'primary' },
      { muscleKey: 'calf', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000029',
    'Seated Leg Curl',
    'hamstring',
    'Superior hamstring stretch under seated hip flexion, optimal for hypertrophy.',
    'Seated Leg Curl Machine',
    [
      { muscleKey: 'hamstring', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000030',
    'Conventional Barbell Deadlift',
    'hamstring',
    'Full posterior chain power pull engaging hamstrings, glutes, lats, and spine erectors.',
    'Barbell',
    [
      { muscleKey: 'hamstring', role: 'primary' },
      { muscleKey: 'glute', role: 'primary' },
      { muscleKey: 'lower_back', role: 'secondary' },
      { muscleKey: 'trap_upper', role: 'secondary' },
      { muscleKey: 'quad', role: 'secondary' },
    ]
  ),

  // ================= GLUTES =================
  createExercise(
    'c1000000-0000-0000-0000-000000000031',
    'Barbell Hip Thrust',
    'glute',
    'Peak horizontal hip extension loading the gluteus maximus with maximum tension at lock.',
    'Barbell & Bench',
    [
      { muscleKey: 'glute', role: 'primary' },
      { muscleKey: 'hamstring', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000032',
    'Cable Glute Kickback',
    'glute',
    'Unilateral isolation for glute shape and upper glute medius activation.',
    'Cable Machine & Ankle Strap',
    [
      { muscleKey: 'glute', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000033',
    'Seated Hip Abduction Machine',
    'glute',
    'Targeted lateral hip abduction for gluteus medius and pelvic stabilization.',
    'Abduction Machine',
    [
      { muscleKey: 'glute', role: 'primary' },
    ]
  ),

  // ================= HIP FLEXORS & CORE =================
  createExercise(
    'c1000000-0000-0000-0000-000000000034',
    'Hanging Leg Raise',
    'hip_flexor',
    'Intense vertical core and hip flexion exercise building lower abs and iliopsoas strength.',
    'Pull-up Bar',
    [
      { muscleKey: 'hip_flexor', role: 'primary' },
      { muscleKey: 'abs', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000035',
    'Captain’s Chair Knee Raise',
    'hip_flexor',
    'Supported knee drive developing hip flexor control and anterior core flexion.',
    'Captain’s Chair Station',
    [
      { muscleKey: 'hip_flexor', role: 'primary' },
      { muscleKey: 'abs', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000036',
    'Cable Kneeling Crunch',
    'push',
    'Progressive overload for the rectus abdominis six-pack without lower back strain.',
    'Cable Machine & Rope',
    [
      { muscleKey: 'abs', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000037',
    'Ab Wheel Rollout',
    'pull',
    'Advanced eccentric anti-extension exercise strengthening entire core and lats.',
    'Ab Wheel',
    [
      { muscleKey: 'abs', role: 'primary' },
      { muscleKey: 'lat', role: 'secondary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000038',
    'Cable Russian Twists / Woodchopper',
    'pull',
    'Rotational power movement activating internal and external obliques.',
    'Cable Machine',
    [
      { muscleKey: 'obliques', role: 'primary' },
      { muscleKey: 'abs', role: 'secondary' },
    ]
  ),

  // ================= CALVES =================
  createExercise(
    'c1000000-0000-0000-0000-000000000039',
    'Standing Calf Raise',
    'quad',
    'Straight-leg ankle plantarflexion loading the gastrocnemius diamond calf bell.',
    'Calf Machine / Smith Machine',
    [
      { muscleKey: 'calf', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000040',
    'Seated Calf Raise',
    'hamstring',
    'Bent-knee plantarflexion targeting the deep soleus muscle under the calf.',
    'Seated Calf Machine',
    [
      { muscleKey: 'calf', role: 'primary' },
    ]
  ),
  createExercise(
    'c1000000-0000-0000-0000-000000000041',
    'Hyperextensions (Back Extensions)',
    'pull',
    'Posterior chain strengthening for erector spinae, lower back health, and glutes.',
    'Roman Chair / 45° Bench',
    [
      { muscleKey: 'lower_back', role: 'primary' },
      { muscleKey: 'glute', role: 'secondary' },
      { muscleKey: 'hamstring', role: 'secondary' },
    ]
  ),
];
