import { getExerciseMuscleWeights, MUSCLE_META } from '../utils/recovery';

const FREE_DB_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

const normalizeKey = (name: string): string =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Exact mappings verified against yuhonas/free-exercise-db (public domain).
 * Each entry exposes two frames: 0.jpg (start) and 1.jpg (peak contraction).
 */
const EXERCISE_DB_IDS: Record<string, string> = {
  // === Pull ===
  'remada curvada': 'Bent_Over_Barbell_Row',
  'remada baixa pegada aberta': 'Seated_Cable_Rows',
  'remada baixa triangulo': 'Seated_Cable_Rows',
  'serrote': 'One-Arm_Dumbbell_Row',
  'pulley frente triangulo': 'Close-Grip_Front_Lat_Pulldown',
  'pulley frente aberto': 'Wide-Grip_Lat_Pulldown',
  'rosca direta cabo': 'Standing_Biceps_Cable_Curl',

  // === Push ===
  'supino inclinado maquina ou halteres': 'Leverage_Incline_Chest_Press',
  'supino reto maquina ou smith': 'Machine_Bench_Press',
  'voador': 'Butterfly',
  'voador peck deck': 'Butterfly',
  'elevacao lateral sentado': 'Seated_Side_Lateral_Raise',
  'elevacao lateral maquina ou cabo unilateral': 'Cable_Seated_Lateral_Raise',
  'triceps polia alta': 'Triceps_Pushdown',

  // === Legs ===
  'flexor deitado': 'Lying_Leg_Curls',
  'agachamento hack': 'Hack_Squat',
  'hack': 'Hack_Squat',
  'leg 45': 'Leg_Press',
  'extensor': 'Leg_Extensions',
  'stiff': 'Stiff-Legged_Barbell_Deadlift',

  // === Upper ===
  'crucifixo inclinado cabo': 'Incline_Cable_Flye',
  'rosca direta banco 45 graus': 'Incline_Dumbbell_Curl',
  'triceps frances com corda': 'Cable_Rope_Overhead_Triceps_Extension',

  // === Lower ===
  'flexor sentado': 'Seated_Leg_Curl',
  'elevacao de quadril': 'Barbell_Hip_Thrust',

  // === Common Substitutes ===
  'crossover na polia baixa': 'Low_Cable_Crossover',
  'crossover na polia media': 'Cable_Crossover',
  'crucifixo inclinado com halteres': 'Incline_Dumbbell_Flyes',
  'crucifixo reto com halteres': 'Dumbbell_Flyes',
  'supino inclinado no smith': 'Smith_Machine_Incline_Bench_Press',
  'supino inclinado com halteres': 'Incline_Dumbbell_Press',
  'supino reto com halteres': 'Dumbbell_Bench_Press',
  'supino reto com barra': 'Barbell_Bench_Press_-_Medium_Grip',
  'barra fixa graviton': 'Pullups',
  'puxador articulado': 'Wide-Grip_Lat_Pulldown',
  'pulldown na polia com corda': 'Rope_Straight-Arm_Pulldown',
  'remada cavalinho t bar': 'T-Bar_Row_with_Handle',
  'remada maquina articulada': 'Leverage_Iso_Row',
  'elevacao lateral em pe com halteres': 'Side_Lateral_Raise',
  'elevacao lateral na polia': 'One-Arm_Side_Laterals',
  'desenvolvimento com halteres': 'Dumbbell_Shoulder_Press',
  'rosca direta com barra w': 'EZ-Bar_Curl',
  'rosca alternada com halteres': 'Dumbbell_Alternate_Bicep_Curl',
  'rosca scott maquina ou barra': 'Machine_Preacher_Curls',
  'rosca martelo': 'Hammer_Curls',
  'triceps testa com barra w': 'EZ-Bar_Skullcrusher',
  'triceps corda na polia': 'Triceps_Pushdown_-_Rope_Attachment',
  'triceps mergulho na maquina': 'Dips_-_Triceps_Version',
  'agachamento no smith': 'Hack_Squat',
  'agachamento livre com barra': 'Barbell_Full_Squat',
  'agachamento bulgaro': 'Smith_Single-Leg_Split_Squat',
  'leg press horizontal': 'Leg_Press',
  'levantamento terra romeno rdl': 'Romanian_Deadlift',
  'flexor em pe unilateral': 'Standing_Leg_Curl',
  'elevacao pelvica maquina': 'Barbell_Hip_Thrust',
  'cadeira abdutora': 'Thigh_Abductor',
  'afundo avanco com halteres': 'Dumbbell_Lunges',
  'stiff com halteres': 'Stiff-Legged_Dumbbell_Deadlift',
};

const KEYWORD_FALLBACKS: Array<{ match: RegExp; dbId: string }> = [
  { match: /supino inclinado.*smith/, dbId: 'Smith_Machine_Incline_Bench_Press' },
  { match: /supino inclinado.*halter/, dbId: 'Incline_Dumbbell_Press' },
  { match: /supino inclinado/, dbId: 'Leverage_Incline_Chest_Press' },
  { match: /supino.*smith/, dbId: 'Smith_Machine_Bench_Press' },
  { match: /supino.*halter/, dbId: 'Dumbbell_Bench_Press' },
  { match: /supino.*barra/, dbId: 'Barbell_Bench_Press_-_Medium_Grip' },
  { match: /supino/, dbId: 'Machine_Bench_Press' },
  { match: /voador|peck/, dbId: 'Butterfly' },
  { match: /crucifixo.*inclinado.*cabo|polia baixa/, dbId: 'Low_Cable_Crossover' },
  { match: /crucifixo.*inclinado/, dbId: 'Incline_Dumbbell_Flyes' },
  { match: /crossover/, dbId: 'Cable_Crossover' },
  { match: /crucifixo/, dbId: 'Dumbbell_Flyes' },
  { match: /pulley.*triangulo|puxada.*triangulo/, dbId: 'Close-Grip_Front_Lat_Pulldown' },
  { match: /pulley|puxador|puxada/, dbId: 'Wide-Grip_Lat_Pulldown' },
  { match: /pulldown/, dbId: 'Rope_Straight-Arm_Pulldown' },
  { match: /barra fixa/, dbId: 'Pullups' },
  { match: /remada curvada/, dbId: 'Bent_Over_Barbell_Row' },
  { match: /serrote|unilateral/, dbId: 'One-Arm_Dumbbell_Row' },
  { match: /remada/, dbId: 'Seated_Cable_Rows' },
  { match: /elevacao lateral.*sentado/, dbId: 'Seated_Side_Lateral_Raise' },
  { match: /elevacao lateral.*cabo|polia/, dbId: 'Cable_Seated_Lateral_Raise' },
  { match: /elevacao lateral/, dbId: 'Side_Lateral_Raise' },
  { match: /desenvolvimento/, dbId: 'Dumbbell_Shoulder_Press' },
  { match: /rosca.*45|rosca.*inclinada/, dbId: 'Incline_Dumbbell_Curl' },
  { match: /rosca.*cabo|polia/, dbId: 'Standing_Biceps_Cable_Curl' },
  { match: /rosca.*martelo/, dbId: 'Hammer_Curls' },
  { match: /rosca.*scott/, dbId: 'Machine_Preacher_Curls' },
  { match: /rosca/, dbId: 'EZ-Bar_Curl' },
  { match: /frances.*corda/, dbId: 'Cable_Rope_Overhead_Triceps_Extension' },
  { match: /testa/, dbId: 'EZ-Bar_Skullcrusher' },
  { match: /triceps.*corda/, dbId: 'Triceps_Pushdown_-_Rope_Attachment' },
  { match: /triceps/, dbId: 'Triceps_Pushdown' },
  { match: /flexor.*sentado/, dbId: 'Seated_Leg_Curl' },
  { match: /flexor.*deitado/, dbId: 'Lying_Leg_Curls' },
  { match: /flexor/, dbId: 'Standing_Leg_Curl' },
  { match: /quadril|pelvica/, dbId: 'Barbell_Hip_Thrust' },
  { match: /hack/, dbId: 'Hack_Squat' },
  { match: /leg/, dbId: 'Leg_Press' },
  { match: /extensor|extensora/, dbId: 'Leg_Extensions' },
  { match: /stiff.*halter/, dbId: 'Stiff-Legged_Dumbbell_Deadlift' },
  { match: /stiff/, dbId: 'Stiff-Legged_Barbell_Deadlift' },
  { match: /romeno|rdl/, dbId: 'Romanian_Deadlift' },
  { match: /agachamento/, dbId: 'Barbell_Full_Squat' },
  { match: /abdutora/, dbId: 'Thigh_Abductor' },
  { match: /afundo|avanco/, dbId: 'Dumbbell_Lunges' },
];

export interface ExerciseMedia {
  frames: string[];
  isCustom: boolean;
  dbId: string | null;
}

export const getExerciseMedia = (
  exerciseName: string,
  customImageUrl?: string
): ExerciseMedia => {
  const trimmed = (customImageUrl || '').trim();
  if (trimmed) {
    return { frames: [trimmed], isCustom: true, dbId: null };
  }

  const key = normalizeKey(exerciseName);
  const exactId = EXERCISE_DB_IDS[key];
  if (exactId) {
    return {
      frames: [`${FREE_DB_BASE}/${exactId}/0.jpg`, `${FREE_DB_BASE}/${exactId}/1.jpg`],
      isCustom: false,
      dbId: exactId,
    };
  }

  const matched = KEYWORD_FALLBACKS.find((fb) => fb.match.test(key));
  if (matched) {
    return {
      frames: [`${FREE_DB_BASE}/${matched.dbId}/0.jpg`, `${FREE_DB_BASE}/${matched.dbId}/1.jpg`],
      isCustom: false,
      dbId: matched.dbId,
    };
  }

  return { frames: [], isCustom: false, dbId: null };
};

/** Returns a concise muscle label like "Peitoral, Tríceps, Ombros". */
export const getExerciseMusclesLabel = (exerciseName: string): string => {
  const weights = getExerciseMuscleWeights(exerciseName);
  return weights
    .slice(0, 3)
    .map((w) => MUSCLE_META[w.id].label)
    .join(', ');
};
