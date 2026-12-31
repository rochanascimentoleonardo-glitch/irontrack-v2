import {
  CardioLog,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
  WorkoutSplit,
} from '../types';
import { computeWorkoutMetrics, detectMuscleGroup, getDaysAgoISO, getTodayISO } from './metrics';

export type MuscleId =
  | 'chest'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'abs'
  | 'quads'
  | 'calves'
  | 'back'
  | 'lowerBack'
  | 'glutes'
  | 'hamstrings';

export type RecoveryTone = 'emerald' | 'sky' | 'amber' | 'rose' | 'slate';
export type MuscleStatus = 'ready' | 'recovering' | 'fatigued' | 'idle';

export interface MuscleExerciseHit {
  name: string;
  date: string;
  role: 'principal' | 'secundário';
  sets: number;
}

export interface MuscleRecoveryItem {
  id: MuscleId;
  label: string;
  side: 'front' | 'back' | 'both';
  baseRecoveryHours: number;
  recoveryPct: number;
  status: MuscleStatus;
  statusLabel: string;
  tone: RecoveryTone;
  stimulusSets7d: number;
  directSets7d: number;
  volume7d: number;
  fatigueLoad: number; // residual fatigue points right now
  hoursSinceLast: number | null;
  hoursRemaining: number;
  lastDate: string | null;
  recentExercises: MuscleExerciseHit[];
}

export interface RecoveryPillar {
  id: string;
  label: string;
  score: number;
  valueLabel: string;
  targetLabel: string;
  tone: Exclude<RecoveryTone, 'slate'>;
}

export interface RecoveryReport {
  overallScore: number;
  statusLabel: string;
  tone: Exclude<RecoveryTone, 'slate'>;
  headline: string;
  detail: string;
  hasWorkoutData: boolean;
  muscles: Record<MuscleId, MuscleRecoveryItem>;
  muscleList: MuscleRecoveryItem[];
  mostUsedMuscles: MuscleRecoveryItem[];
  needsRestMuscles: MuscleRecoveryItem[];
  readyMuscles: MuscleRecoveryItem[];
  pillars: RecoveryPillar[];
  todaySplitNote: string | null;
}

interface MuscleMeta {
  id: MuscleId;
  label: string;
  side: 'front' | 'back' | 'both';
  baseRecoveryHours: number;
}

export const MUSCLE_META: Record<MuscleId, MuscleMeta> = {
  chest: { id: 'chest', label: 'Peitoral', side: 'front', baseRecoveryHours: 60 },
  shoulders: { id: 'shoulders', label: 'Ombros', side: 'both', baseRecoveryHours: 48 },
  biceps: { id: 'biceps', label: 'Bíceps', side: 'front', baseRecoveryHours: 44 },
  triceps: { id: 'triceps', label: 'Tríceps', side: 'back', baseRecoveryHours: 44 },
  abs: { id: 'abs', label: 'Core / Abdômen', side: 'front', baseRecoveryHours: 36 },
  quads: { id: 'quads', label: 'Quadríceps', side: 'front', baseRecoveryHours: 72 },
  calves: { id: 'calves', label: 'Panturrilhas', side: 'both', baseRecoveryHours: 40 },
  back: { id: 'back', label: 'Costas', side: 'back', baseRecoveryHours: 66 },
  lowerBack: { id: 'lowerBack', label: 'Lombar', side: 'back', baseRecoveryHours: 64 },
  glutes: { id: 'glutes', label: 'Glúteos', side: 'back', baseRecoveryHours: 60 },
  hamstrings: { id: 'hamstrings', label: 'Posterior de Coxa', side: 'back', baseRecoveryHours: 72 },
};

const MUSCLE_ORDER: MuscleId[] = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'lowerBack',
  'biceps',
  'triceps',
  'abs',
  'calves',
];

const normalizeText = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

type MuscleWeight = { id: MuscleId; weight: number; role: 'principal' | 'secundário' };

/** Maps any exercise name to primary + synergist muscle contributions. */
export const getExerciseMuscleWeights = (exerciseName: string): MuscleWeight[] => {
  const n = normalizeText(exerciseName);
  const primary = detectMuscleGroup(exerciseName);

  // Specific compound patterns first for accurate anatomy mapping
  if (/stiff|terra|rdl|romeno/.test(n)) {
    return [
      { id: 'hamstrings', weight: 1.0, role: 'principal' },
      { id: 'glutes', weight: 0.65, role: 'secundário' },
      { id: 'lowerBack', weight: 0.55, role: 'secundário' },
      { id: 'abs', weight: 0.2, role: 'secundário' },
    ];
  }
  if (/remada curvada|cavalinho|t-bar/.test(n)) {
    return [
      { id: 'back', weight: 1.0, role: 'principal' },
      { id: 'biceps', weight: 0.4, role: 'secundário' },
      { id: 'lowerBack', weight: 0.45, role: 'secundário' },
      { id: 'shoulders', weight: 0.2, role: 'secundário' },
      { id: 'abs', weight: 0.2, role: 'secundário' },
    ];
  }
  if (/remada|serrote/.test(n)) {
    return [
      { id: 'back', weight: 1.0, role: 'principal' },
      { id: 'biceps', weight: 0.4, role: 'secundário' },
      { id: 'shoulders', weight: 0.2, role: 'secundário' },
    ];
  }
  if (/pulley|puxador|barra fixa|pulldown/.test(n)) {
    return [
      { id: 'back', weight: 1.0, role: 'principal' },
      { id: 'biceps', weight: 0.45, role: 'secundário' },
      { id: 'shoulders', weight: 0.15, role: 'secundário' },
    ];
  }
  if (/supino/.test(n)) {
    return [
      { id: 'chest', weight: 1.0, role: 'principal' },
      { id: 'triceps', weight: 0.4, role: 'secundário' },
      { id: 'shoulders', weight: 0.3, role: 'secundário' },
    ];
  }
  if (/crucifixo|voador|crossover|peck/.test(n)) {
    return [
      { id: 'chest', weight: 1.0, role: 'principal' },
      { id: 'shoulders', weight: 0.2, role: 'secundário' },
    ];
  }
  if (/elevacao lateral/.test(n)) {
    return [{ id: 'shoulders', weight: 1.0, role: 'principal' }];
  }
  if (/desenvolvimento|ombro/.test(n)) {
    return [
      { id: 'shoulders', weight: 1.0, role: 'principal' },
      { id: 'triceps', weight: 0.35, role: 'secundário' },
    ];
  }
  if (/rosca|biceps/.test(n)) {
    return [{ id: 'biceps', weight: 1.0, role: 'principal' }];
  }
  if (/triceps|frances|testa|mergulho/.test(n)) {
    return [
      { id: 'triceps', weight: 1.0, role: 'principal' },
      ...(n.includes('mergulho') ? [{ id: 'chest' as MuscleId, weight: 0.25, role: 'secundário' as const }] : []),
    ];
  }
  if (/flexor/.test(n)) {
    return [
      { id: 'hamstrings', weight: 1.0, role: 'principal' },
      { id: 'calves', weight: 0.15, role: 'secundário' },
    ];
  }
  if (/quadril|pelvica|gluteo/.test(n)) {
    return [
      { id: 'glutes', weight: 1.0, role: 'principal' },
      { id: 'hamstrings', weight: 0.35, role: 'secundário' },
      { id: 'lowerBack', weight: 0.2, role: 'secundário' },
    ];
  }
  if (/extensor|extensora/.test(n)) {
    return [{ id: 'quads', weight: 1.0, role: 'principal' }];
  }
  if (/hack|leg|agachamento|bulgaro|afundo/.test(n)) {
    return [
      { id: 'quads', weight: 1.0, role: 'principal' },
      { id: 'glutes', weight: 0.5, role: 'secundário' },
      { id: 'hamstrings', weight: 0.25, role: 'secundário' },
      { id: 'lowerBack', weight: /agachamento livre|bulgaro|hack/.test(n) ? 0.25 : 0.15, role: 'secundário' },
      { id: 'abs', weight: 0.2, role: 'secundário' },
      { id: 'calves', weight: 0.2, role: 'secundário' },
    ];
  }
  if (/panturrilha|gemeos/.test(n)) {
    return [{ id: 'calves', weight: 1.0, role: 'principal' }];
  }
  if (/abdominal|prancha|crunch|infra|supra/.test(n)) {
    return [{ id: 'abs', weight: 1.0, role: 'principal' }];
  }

  // Fallback by detectMuscleGroup
  switch (primary) {
    case 'Peitoral Superior':
    case 'Peitoral':
      return [
        { id: 'chest', weight: 1.0, role: 'principal' },
        { id: 'triceps', weight: 0.3, role: 'secundário' },
        { id: 'shoulders', weight: 0.25, role: 'secundário' },
      ];
    case 'Costas (Largura)':
    case 'Costas (Espessura)':
      return [
        { id: 'back', weight: 1.0, role: 'principal' },
        { id: 'biceps', weight: 0.35, role: 'secundário' },
      ];
    case 'Ombro Lateral':
      return [{ id: 'shoulders', weight: 1.0, role: 'principal' }];
    case 'Bíceps':
      return [{ id: 'biceps', weight: 1.0, role: 'principal' }];
    case 'Tríceps':
      return [{ id: 'triceps', weight: 1.0, role: 'principal' }];
    case 'Posterior de Coxa':
      return [
        { id: 'hamstrings', weight: 1.0, role: 'principal' },
        { id: 'glutes', weight: 0.3, role: 'secundário' },
      ];
    case 'Glúteos':
      return [{ id: 'glutes', weight: 1.0, role: 'principal' }];
    case 'Quadríceps':
      return [
        { id: 'quads', weight: 1.0, role: 'principal' },
        { id: 'glutes', weight: 0.35, role: 'secundário' },
      ];
    default:
      return [{ id: 'abs', weight: 0.5, role: 'secundário' }];
  }
};

const getCardioMuscleWeights = (type: string): Array<{ id: MuscleId; factor: number }> => {
  const n = normalizeText(type);
  if (/hiit|corrida|escada/.test(n)) {
    return [
      { id: 'quads', factor: 0.45 },
      { id: 'calves', factor: 0.55 },
      { id: 'hamstrings', factor: 0.35 },
      { id: 'glutes', factor: 0.25 },
    ];
  }
  if (/bicicleta|eliptico/.test(n)) {
    return [
      { id: 'quads', factor: 0.4 },
      { id: 'calves', factor: 0.25 },
    ];
  }
  if (/natacao/.test(n)) {
    return [
      { id: 'back', factor: 0.35 },
      { id: 'shoulders', factor: 0.35 },
      { id: 'abs', factor: 0.25 },
    ];
  }
  if (/beach|futevolei/.test(n)) {
    return [
      { id: 'calves', factor: 0.55 },
      { id: 'quads', factor: 0.4 },
      { id: 'glutes', factor: 0.3 },
    ];
  }
  // Caminhada / Outro
  return [
    { id: 'calves', factor: 0.2 },
    { id: 'quads', factor: 0.1 },
  ];
};

const moodToScore = (mood: string | null | undefined): number | null => {
  switch (mood) {
    case 'beast':
      return 95;
    case 'good':
      return 84;
    case 'neutral':
      return 68;
    case 'low':
      return 48;
    case 'tired':
      return 32;
    default:
      return null;
  }
};

const scoreToTone = (score: number): Exclude<RecoveryTone, 'slate'> => {
  if (score >= 80) return 'emerald';
  if (score >= 62) return 'sky';
  if (score >= 42) return 'amber';
  return 'rose';
};

const parseRecordTimeMs = (dateStr: string): number => {
  if (!dateStr) return Date.now();
  // Full ISO timestamp with time
  if (dateStr.includes('T')) {
    const t = new Date(dateStr).getTime();
    if (!Number.isNaN(t)) return t;
  }
  // Date-only YYYY-MM-DD -> assume 18:00 local time
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (y && m && d) {
    return new Date(y, m - 1, d, 18, 0, 0).getTime();
  }
  return Date.now();
};

export interface ComputeRecoveryParams {
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  currentWeightKg: number;
  todaySplit?: WorkoutSplit | null;
  nowMs?: number;
}

export const computeBodyRecovery = ({
  history,
  cardioLogs,
  nutritionLogs,
  nutritionGoals,
  waterByDate,
  currentWeightKg,
  todaySplit,
  nowMs = Date.now(),
}: ComputeRecoveryParams): RecoveryReport => {
  const sevenDaysAgo = getDaysAgoISO(6);
  const fourteenDaysAgo = getDaysAgoISO(13);
  const threeDaysAgo = getDaysAgoISO(2);
  const todayISO = getTodayISO();

  // 1. Systemic nutrition & hydration modifiers (last 3 days)
  const dayNutrition = new Map<string, { kcal: number; protein: number }>();
  nutritionLogs.forEach((l) => {
    const d = l.date.slice(0, 10);
    if (d < threeDaysAgo || d > todayISO) return;
    const cur = dayNutrition.get(d) || { kcal: 0, protein: 0 };
    cur.kcal += Number(l.kcal) || 0;
    cur.protein += Number(l.protein) || 0;
    dayNutrition.set(d, cur);
  });

  let nutritionScore = 75;
  let nutritionValueLabel = 'Sem registro';
  if (dayNutrition.size > 0) {
    const days = Array.from(dayNutrition.values());
    const avgKcal = days.reduce((a, b) => a + b.kcal, 0) / days.length;
    const avgProt = days.reduce((a, b) => a + b.protein, 0) / days.length;
    const kcalRatio = nutritionGoals.calories > 0 ? avgKcal / nutritionGoals.calories : 1;
    const protRatio = nutritionGoals.protein > 0 ? avgProt / nutritionGoals.protein : 1;

    const kcalScore =
      kcalRatio >= 0.9 && kcalRatio <= 1.15
        ? 100
        : kcalRatio < 0.9
          ? Math.max(25, Math.round((kcalRatio / 0.9) * 100))
          : Math.max(60, Math.round(100 - (kcalRatio - 1.15) * 80));
    const protScore = Math.min(100, Math.max(25, Math.round(protRatio * 100)));

    nutritionScore = Math.round(kcalScore * 0.45 + protScore * 0.55);
    nutritionValueLabel = `${Math.round(avgProt)}g prot`;
  }

  // Hydration (last 3 days with logged water)
  const waterValues: number[] = [];
  for (let i = 0; i < 3; i++) {
    const d = getDaysAgoISO(i);
    if ((waterByDate[d] || 0) > 0) {
      waterValues.push(waterByDate[d]);
    }
  }
  let waterScore = 72;
  let waterValueLabel = 'Sem registro';
  if (waterValues.length > 0 && nutritionGoals.waterMl > 0) {
    const avgWater = waterValues.reduce((a, b) => a + b, 0) / waterValues.length;
    waterScore = Math.min(100, Math.max(20, Math.round((avgWater / nutritionGoals.waterMl) * 100)));
    waterValueLabel = `${(avgWater / 1000).toFixed(1).replace('.', ',')} L/dia`;
  }

  // Mood / perceived energy from most recent workouts
  const recentSortedWorkouts = [...history].sort(
    (a, b) => parseRecordTimeMs(b.date) - parseRecordTimeMs(a.date)
  );
  const moodSamples: number[] = [];
  recentSortedWorkouts.slice(0, 3).forEach((w) => {
    const before = moodToScore(w.moodBefore);
    const after = moodToScore(w.moodAfter);
    if (after !== null) moodSamples.push(after);
    else if (before !== null) moodSamples.push(before);
  });
  const moodScore =
    moodSamples.length > 0
      ? Math.round(moodSamples.reduce((a, b) => a + b, 0) / moodSamples.length)
      : 75;
  const moodLabel =
    moodSamples.length === 0
      ? 'Sem check-in'
      : moodScore >= 80
        ? 'Energia alta'
        : moodScore >= 62
          ? 'Estável'
          : 'Fadigado';

  // Recovery speed multiplier from systemic fuel & hydration
  // > 1.0 recovers faster, < 1.0 recovers slower
  const systemicRecoveryFactor =
    dayNutrition.size === 0 && waterValues.length === 0
      ? 1.0
      : Math.max(0.76, Math.min(1.12, 0.8 + (nutritionScore / 100) * 0.2 + (waterScore / 100) * 0.12));

  // 2. Per-muscle residual fatigue & 7-day stimulus aggregation
  const acc: Record<
    MuscleId,
    {
      fatigue: number;
      stimulusSets7d: number;
      directSets7d: number;
      volume7d: number;
      lastMs: number | null;
      lastDate: string | null;
      hits: Map<string, MuscleExerciseHit>;
    }
  > = {} as Record<
    MuscleId,
    {
      fatigue: number;
      stimulusSets7d: number;
      directSets7d: number;
      volume7d: number;
      lastMs: number | null;
      lastDate: string | null;
      hits: Map<string, MuscleExerciseHit>;
    }
  >;

  MUSCLE_ORDER.forEach((id) => {
    acc[id] = {
      fatigue: 0,
      stimulusSets7d: 0,
      directSets7d: 0,
      volume7d: 0,
      lastMs: null,
      lastDate: null,
      hits: new Map(),
    };
  });

  const relevantWorkouts = history.filter((w) => w.date.slice(0, 10) >= fourteenDaysAgo);
  relevantWorkouts.forEach((w) => {
    const wMs = parseRecordTimeMs(w.date);
    const hoursAgo = Math.max(0, (nowMs - wMs) / 3600000);
    if (hoursAgo > 14 * 24) return;
    const isIn7d = w.date.slice(0, 10) >= sevenDaysAgo;

    const metrics = computeWorkoutMetrics(w, currentWeightKg);
    const demandMult =
      metrics.demand.level === 'Pesado' ? 1.2 : metrics.demand.level === 'Moderado' ? 1.0 : 0.82;

    w.exercises.forEach((ex) => {
      const workingSets = (ex.sets || []).filter((s) => s.completed && s.type === 'working');
      const feederSets = (ex.sets || []).filter(
        (s) => s.completed && (s.type === 'feeder1' || s.type === 'feeder2')
      );
      const warmupSets = (ex.sets || []).filter((s) => s.completed && s.type === 'warmup');
      const effectiveSets =
        workingSets.length + feederSets.length * 0.4 + warmupSets.length * 0.1;
      if (effectiveSets <= 0) return;

      const exVolume = (ex.sets || [])
        .filter((s) => s.completed)
        .reduce((sum, s) => sum + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);

      const targets = getExerciseMuscleWeights(ex.name);
      targets.forEach((t) => {
        const meta = MUSCLE_META[t.id];
        const bucket = acc[t.id];
        const weightedSets = effectiveSets * t.weight;

        // Dose: 4-5 effective working sets of a heavy exercise brings significant fatigue (~75%)
        // Adjusted by systemic recovery factor (nutrition/hydration)
        const sessionFatigue = Math.min(95, weightedSets * 17 * demandMult);
        const recoveryWindowHours = meta.baseRecoveryHours / systemicRecoveryFactor;

        // Linear-smooth decay curve: 100% fatigue at 0h -> 0% at recoveryWindowHours
        const ratioRemaining = Math.max(0, 1 - hoursAgo / recoveryWindowHours);
        // Slightly curved (power 1.15) so early hours feel heavier and final 20% clears smoothly
        const residual = sessionFatigue * Math.pow(ratioRemaining, 1.15);
        bucket.fatigue += residual;

        if (isIn7d) {
          bucket.stimulusSets7d += weightedSets;
          if (t.role === 'principal') {
            bucket.directSets7d += workingSets.length || effectiveSets;
          }
          bucket.volume7d += exVolume * t.weight;

          const existing = bucket.hits.get(ex.name);
          if (!existing) {
            bucket.hits.set(ex.name, {
              name: ex.name,
              date: w.date,
              role: t.role,
              sets: Math.round(weightedSets * 10) / 10,
            });
          } else {
            existing.sets = Math.round((existing.sets + weightedSets) * 10) / 10;
            if (w.date > existing.date) existing.date = w.date;
          }
        }

        if (bucket.lastMs === null || wMs > bucket.lastMs) {
          bucket.lastMs = wMs;
          bucket.lastDate = w.date;
        }
      });
    });
  });

  // Cardio contribution (last 7d) to muscles & systemic load
  const recentCardio = cardioLogs.filter((c) => c.date.slice(0, 10) >= sevenDaysAgo);
  const cardioMin7d = recentCardio.reduce((sum, c) => sum + (Number(c.duration) || 0), 0);
  const cardioMin48h = recentCardio
    .filter((c) => (nowMs - parseRecordTimeMs(c.date)) / 3600000 <= 48)
    .reduce((sum, c) => sum + (Number(c.duration) || 0), 0);

  recentCardio.forEach((c) => {
    const hoursAgo = Math.max(0, (nowMs - parseRecordTimeMs(c.date)) / 3600000);
    if (hoursAgo > 72) return;
    const dur = Number(c.duration) || 0;
    if (dur <= 0) return;
    const targets = getCardioMuscleWeights(c.type);
    targets.forEach((t) => {
      const cardioFatigue = Math.min(30, (dur / 45) * 26 * t.factor);
      const decay = Math.max(0, 1 - hoursAgo / 40);
      acc[t.id].fatigue += cardioFatigue * decay;
      acc[t.id].stimulusSets7d += (dur / 30) * t.factor;
    });
  });

  // 3. Build MuscleRecoveryItem list
  const muscles = {} as Record<MuscleId, MuscleRecoveryItem>;
  const muscleList: MuscleRecoveryItem[] = [];

  MUSCLE_ORDER.forEach((id) => {
    const meta = MUSCLE_META[id];
    const b = acc[id];
    const clampedFatigue = Math.min(100, b.fatigue);
    const recoveryPct = Math.round(Math.max(0, Math.min(100, 100 - clampedFatigue)));
    const hoursSinceLast = b.lastMs !== null ? Math.round((nowMs - b.lastMs) / 3600000) : null;

    let status: MuscleStatus = 'idle';
    let statusLabel = 'Sem estímulo recente';
    let tone: RecoveryTone = 'slate';
    if (b.lastMs !== null || b.stimulusSets7d > 0) {
      if (recoveryPct >= 80) {
        status = 'ready';
        statusLabel = 'Pronto';
        tone = 'emerald';
      } else if (recoveryPct >= 50) {
        status = 'recovering';
        statusLabel = 'Recuperando';
        tone = 'amber';
      } else {
        status = 'fatigued';
        statusLabel = 'Precisa descansar';
        tone = 'rose';
      }
    }

    // Estimate hours remaining until reaching >= 85% recovery
    let hoursRemaining = 0;
    if (recoveryPct < 85 && b.fatigue > 15) {
      const ratioNeeded = 1 - 15 / Math.max(16, clampedFatigue);
      const effWindow = meta.baseRecoveryHours / systemicRecoveryFactor;
      hoursRemaining = Math.max(1, Math.round(ratioNeeded * effWindow * 0.6));
    }

    const recentExercises = Array.from(b.hits.values())
      .sort((a, z) => z.sets - a.sets)
      .slice(0, 4);

    const item: MuscleRecoveryItem = {
      id,
      label: meta.label,
      side: meta.side,
      baseRecoveryHours: meta.baseRecoveryHours,
      recoveryPct,
      status,
      statusLabel,
      tone,
      stimulusSets7d: Math.round(b.stimulusSets7d * 10) / 10,
      directSets7d: Math.round(b.directSets7d * 10) / 10,
      volume7d: Math.round(b.volume7d),
      fatigueLoad: Math.round(clampedFatigue),
      hoursSinceLast,
      hoursRemaining,
      lastDate: b.lastDate,
      recentExercises,
    };
    muscles[id] = item;
    muscleList.push(item);
  });

  // 4. Overall readiness score (0-100)
  const stimulatedMuscles = muscleList.filter((m) => m.status !== 'idle');
  const avgMuscleScore =
    stimulatedMuscles.length > 0
      ? Math.round(
          stimulatedMuscles.reduce((sum, m) => sum + m.recoveryPct, 0) / stimulatedMuscles.length
        )
      : 92;

  const heavy72h = history.filter((w) => {
    const hrs = (nowMs - parseRecordTimeMs(w.date)) / 3600000;
    if (hrs > 72 || hrs < 0) return false;
    return computeWorkoutMetrics(w, currentWeightKg).demand.level === 'Pesado';
  }).length;

  const cardioLoadScore = Math.max(
    45,
    Math.min(100, Math.round(100 - Math.max(0, cardioMin48h - 35) * 0.7 - heavy72h * 8))
  );

  const overallScore = Math.round(
    avgMuscleScore * 0.45 +
      moodScore * 0.2 +
      nutritionScore * 0.15 +
      waterScore * 0.1 +
      cardioLoadScore * 0.1
  );

  const tone = scoreToTone(overallScore);
  const statusLabel =
    overallScore >= 82
      ? 'Pronto para treinar'
      : overallScore >= 65
        ? 'Boa recuperação'
        : overallScore >= 45
          ? 'Fadiga moderada'
          : 'Priorize descanso';

  const needsRestMuscles = muscleList
    .filter((m) => m.status === 'fatigued' || m.status === 'recovering')
    .sort((a, b) => a.recoveryPct - b.recoveryPct);

  const readyMuscles = muscleList
    .filter((m) => m.status === 'ready')
    .sort((a, b) => b.recoveryPct - a.recoveryPct);

  const mostUsedMuscles = [...muscleList]
    .filter((m) => m.stimulusSets7d > 0)
    .sort((a, b) => b.stimulusSets7d - a.stimulusSets7d);

  // Compare with today's scheduled split
  let todaySplitNote: string | null = null;
  if (todaySplit && todaySplit.exercises.length > 0 && stimulatedMuscles.length > 0) {
    const splitMuscleIds = new Set<MuscleId>();
    todaySplit.exercises.forEach((ex) => {
      getExerciseMuscleWeights(ex.name).forEach((t) => {
        if (t.role === 'principal') splitMuscleIds.add(t.id);
      });
    });
    const splitMuscles = Array.from(splitMuscleIds).map((id) => muscles[id]);
    const fatiguedInSplit = splitMuscles.filter((m) => m.recoveryPct < 60);
    if (fatiguedInSplit.length > 0) {
      todaySplitNote = `No treino ${todaySplit.name} de hoje, ${fatiguedInSplit
        .map((m) => `${m.label} (${m.recoveryPct}%)`)
        .join(', ')} ainda não completou o descanso — vale manter carga controlada ou reduzir volume.`;
    } else if (splitMuscles.length > 0) {
      todaySplitNote = `Os grupos principais de ${todaySplit.name} (${splitMuscles
        .slice(0, 3)
        .map((m) => m.label)
        .join(', ')}) estão recuperados para treinar forte hoje.`;
    }
  }

  let headline = 'Sem treinos recentes registrados';
  let detail =
    'Assim que você concluir seu primeiro treino, o mapa corporal mostra automaticamente quais músculos estão prontos e quais precisam descansar.';

  if (history.length > 0) {
    const topFatigued = needsRestMuscles.filter((m) => m.status === 'fatigued');
    const topRecovering = needsRestMuscles.filter((m) => m.status === 'recovering');
    if (topFatigued.length > 0) {
      headline = `${topFatigued
        .slice(0, 2)
        .map((m) => m.label)
        .join(' e ')} ${topFatigued.length > 1 ? 'pedem descanso' : 'pede descanso'}`;
      detail = `Toque nos músculos em destaque no corpo para ver o estímulo dos últimos 7 dias e o tempo estimado para voltar a 85%+.`;
    } else if (topRecovering.length > 0) {
      headline = `${topRecovering.length} ${topRecovering.length > 1 ? 'grupos ainda em recuperação' : 'grupo ainda em recuperação'}`;
      detail = `${topRecovering
        .slice(0, 3)
        .map((m) => `${m.label} (${m.recoveryPct}%)`)
        .join(', ')} — os demais grupos já estão prontos para carga cheia.`;
    } else {
      headline = 'Corpo bem recuperado para o próximo estímulo';
      detail =
        mostUsedMuscles.length > 0
          ? `Nos últimos 7 dias, os grupos mais exigidos foram ${mostUsedMuscles
              .slice(0, 3)
              .map((m) => m.label)
              .join(', ')}.`
          : 'Todos os grupos musculares estão acima de 80% de recuperação.';
    }
  }

  const pillars: RecoveryPillar[] = [
    {
      id: 'muscles',
      label: 'Músculos',
      score: avgMuscleScore,
      valueLabel: `${avgMuscleScore}%`,
      targetLabel:
        needsRestMuscles.length > 0
          ? `${needsRestMuscles.length} em recuperação`
          : 'Todos prontos',
      tone: scoreToTone(avgMuscleScore),
    },
    {
      id: 'mood',
      label: 'Energia & humor',
      score: moodScore,
      valueLabel: moodLabel,
      targetLabel: moodSamples.length > 0 ? 'Últimos treinos' : 'Preencha no treino',
      tone: scoreToTone(moodScore),
    },
    {
      id: 'nutrition',
      label: 'Nutrição (3d)',
      score: nutritionScore,
      valueLabel: nutritionValueLabel,
      targetLabel: `Meta ${nutritionGoals.protein}g prot`,
      tone: scoreToTone(nutritionScore),
    },
    {
      id: 'water',
      label: 'Hidratação (3d)',
      score: waterScore,
      valueLabel: waterValueLabel,
      targetLabel: `Meta ${(nutritionGoals.waterMl / 1000).toFixed(1).replace('.', ',')} L`,
      tone: scoreToTone(waterScore),
    },
    {
      id: 'load',
      label: 'Carga (72h)',
      score: cardioLoadScore,
      valueLabel: `${heavy72h} pes.`,
      targetLabel: `${cardioMin7d} min cardio/7d`,
      tone: scoreToTone(cardioLoadScore),
    },
  ];

  return {
    overallScore,
    statusLabel,
    tone,
    headline,
    detail,
    hasWorkoutData: history.length > 0,
    muscles,
    muscleList,
    mostUsedMuscles,
    needsRestMuscles,
    readyMuscles,
    pillars,
    todaySplitNote,
  };
};
