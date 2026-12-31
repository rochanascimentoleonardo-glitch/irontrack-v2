import {
  ExerciseItem,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
  WorkoutSplit,
} from '../types';
import {
  calcEpley1RM,
  computeWorkoutMetrics,
  detectMuscleGroup,
  getDaysAgoISO,
} from './metrics';

export type ProgressionAction =
  | 'increase_weight'
  | 'increase_reps'
  | 'maintain'
  | 'deload'
  | 'baseline';

export interface ProgressionContext {
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  currentWeightKg: number;
}

export interface ExerciseSessionSnapshot {
  date: string;
  topWeight: number;
  avgWeight: number;
  minReps: number;
  maxReps: number;
  avgReps: number;
  repsList: number[];
  best1RM: number;
  volume: number;
  setCount: number;
}

export interface ExerciseProgression {
  exerciseName: string;
  muscleGroup: string;
  splitName?: string;
  action: ProgressionAction;
  badgeLabel: string;
  headline: string;
  reason: string;
  targetMinReps: number;
  targetMaxReps: number;
  suggestedWeight: number | null;
  suggestedReps: string | null;
  lastSession: ExerciseSessionSnapshot | null;
  deltaNote: string | null;
}

const normalizeName = (name: string): string =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export const parseTargetReps = (targetReps?: string): { min: number; max: number } => {
  if (!targetReps) return { min: 8, max: 12 };
  const nums = targetReps.match(/\d+/g)?.map(Number).filter((n) => n > 0 && n <= 50) || [];
  if (nums.length >= 2) {
    return { min: Math.min(nums[0], nums[1]), max: Math.max(nums[0], nums[1]) };
  }
  if (nums.length === 1) {
    return { min: nums[0], max: nums[0] };
  }
  return { min: 8, max: 12 };
};

const roundHalf = (val: number): number => Math.round(val * 2) / 2;

const getLoadIncrement = (exerciseName: string, currentWeight: number): number => {
  const n = normalizeName(exerciseName);
  const group = detectMuscleGroup(exerciseName);

  const isLowerHeavy =
    group === 'Quadríceps' ||
    group === 'Posterior de Coxa' ||
    group === 'Glúteos' ||
    /(leg|hack|agachamento|stiff|terra|rdl|smith|pelvica|quadril)/.test(n);

  if (isLowerHeavy) {
    return currentWeight >= 60 ? 5 : 2.5;
  }

  const isIsolation =
    group === 'Ombro Lateral' ||
    group === 'Bíceps' ||
    group === 'Tríceps' ||
    /(elevacao lateral|rosca|triceps|crucifixo|voador|crossover|frances|testa)/.test(n);

  if (isIsolation) {
    return currentWeight >= 20 ? 2 : 1;
  }

  return currentWeight >= 40 ? 2.5 : 2;
};

const getRecoveryFlags = (history: WorkoutRecord[], context?: ProgressionContext) => {
  const fourDaysAgo = getDaysAgoISO(3);
  const sevenDaysAgo = getDaysAgoISO(6);
  const weightKg = context?.currentWeightKg || 75;

  const recent4d = history.filter((h) => h.date.slice(0, 10) >= fourDaysAgo);
  const heavyRecentCount = recent4d.filter(
    (h) => (h.demand?.level || computeWorkoutMetrics(h, weightKg).demand.level) === 'Pesado'
  ).length;
  const heavyStreak = heavyRecentCount >= 3;

  const latest = [...history].sort((a, b) => b.date.localeCompare(a.date))[0];
  const lowMood = latest?.moodAfter === 'tired' || latest?.moodAfter === 'low';

  let lowFuel = false;
  if (context && context.nutritionLogs.length > 0) {
    const dayMap = new Map<string, { kcal: number; protein: number }>();
    context.nutritionLogs.forEach((l) => {
      const d = l.date.slice(0, 10);
      if (d < sevenDaysAgo) return;
      const cur = dayMap.get(d) || { kcal: 0, protein: 0 };
      cur.kcal += Number(l.kcal) || 0;
      cur.protein += Number(l.protein) || 0;
      dayMap.set(d, cur);
    });
    if (dayMap.size >= 2) {
      const days = Array.from(dayMap.values());
      const avgKcal = days.reduce((a, b) => a + b.kcal, 0) / days.length;
      const avgProt = days.reduce((a, b) => a + b.protein, 0) / days.length;
      if (
        (context.nutritionGoals.calories > 0 && avgKcal < context.nutritionGoals.calories * 0.72) ||
        (context.nutritionGoals.protein > 0 && avgProt < context.nutritionGoals.protein * 0.72)
      ) {
        lowFuel = true;
      }
    }
  }

  return {
    heavyStreak,
    lowMood,
    lowFuel,
    fatigueFlag: (heavyStreak && lowMood) || (lowFuel && lowMood),
  };
};

const extractSnapshots = (
  exerciseName: string,
  history: WorkoutRecord[]
): ExerciseSessionSnapshot[] => {
  const target = normalizeName(exerciseName);
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
  const snapshots: ExerciseSessionSnapshot[] = [];

  for (const w of sorted) {
    const ex = w.exercises.find((e) => normalizeName(e.name) === target);
    if (!ex) continue;
    const workingSets = ex.sets.filter(
      (s) => s.completed && s.type === 'working' && (Number(s.weight) > 0 || Number(s.reps) > 0)
    );
    const sets = workingSets.length
      ? workingSets
      : ex.sets.filter((s) => s.completed && (Number(s.weight) > 0 || Number(s.reps) > 0));
    if (sets.length === 0) continue;

    const weights = sets.map((s) => Number(s.weight) || 0);
    const repsList = sets.map((s) => Number(s.reps) || 0);
    const topWeight = Math.max(...weights);
    const avgWeight = weights.reduce((a, b) => a + b, 0) / weights.length;
    const minReps = Math.min(...repsList);
    const maxReps = Math.max(...repsList);
    const avgReps = repsList.reduce((a, b) => a + b, 0) / repsList.length;
    const best1RM = Math.max(...sets.map((s) => calcEpley1RM(Number(s.weight) || 0, Number(s.reps) || 0)));
    const volume = sets.reduce((acc, s) => acc + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);

    snapshots.push({
      date: w.date,
      topWeight: roundHalf(topWeight),
      avgWeight: roundHalf(avgWeight),
      minReps,
      maxReps,
      avgReps,
      repsList,
      best1RM,
      volume: Math.round(volume),
      setCount: sets.length,
    });

    if (snapshots.length >= 3) break;
  }

  return snapshots;
};

export const formatKg = (val: number): string =>
  Number.isInteger(val) ? String(val) : val.toFixed(1).replace('.', ',');

export const computeExerciseProgression = (
  exercise: Pick<ExerciseItem, 'name' | 'targetReps'>,
  history: WorkoutRecord[],
  context?: ProgressionContext,
  splitName?: string
): ExerciseProgression => {
  const muscleGroup = detectMuscleGroup(exercise.name);
  const target = parseTargetReps(exercise.targetReps);
  const snapshots = extractSnapshots(exercise.name, history);

  if (snapshots.length === 0) {
    return {
      exerciseName: exercise.name,
      muscleGroup,
      splitName,
      action: 'baseline',
      badgeLabel: 'Sem histórico',
      headline: `Definir base: ${target.min}–${target.max} reps`,
      reason: 'Primeiro registro deste exercício — escolha uma carga controlada dentro da faixa-alvo.',
      targetMinReps: target.min,
      targetMaxReps: target.max,
      suggestedWeight: null,
      suggestedReps: `${target.min}–${target.max}`,
      lastSession: null,
      deltaNote: null,
    };
  }

  const last = snapshots[0];
  const prev = snapshots[1] || null;
  const prev2 = snapshots[2] || null;
  const recovery = getRecoveryFlags(history, context);
  const step = getLoadIncrement(exercise.name, last.topWeight);

  // Check trend across last 2-3 sessions
  const twoConsecutiveDrops =
    prev !== null &&
    prev2 !== null &&
    last.best1RM < prev.best1RM &&
    prev.best1RM < prev2.best1RM;

  const sharpDrop =
    prev !== null && prev.best1RM > 0 && (last.best1RM - prev.best1RM) / prev.best1RM <= -0.07;

  const setsAtMax = last.repsList.filter((r) => r >= target.max).length;
  const hitAllMax = last.setCount > 0 && setsAtMax === last.setCount;
  const hitAlmostMax = last.setCount >= 2 && setsAtMax >= last.setCount - 1 && last.minReps >= target.max - 1;
  const belowMin = last.topWeight > 0 && last.minReps < Math.max(1, target.min - 1);

  const deltaNote =
    prev && prev.best1RM > 0
      ? (() => {
          const diff = last.best1RM - prev.best1RM;
          if (diff === 0) return '1RM estável vs anterior';
          return `1RM ${diff > 0 ? '+' : ''}${diff} kg vs anterior`;
        })()
      : null;

  // 1. Deload / relief
  if (twoConsecutiveDrops || sharpDrop || (belowMin && recovery.fatigueFlag)) {
    const relievedWeight = last.topWeight > 0 ? roundHalf(Math.max(step, last.topWeight * 0.925)) : null;
    return {
      exerciseName: exercise.name,
      muscleGroup,
      splitName,
      action: 'deload',
      badgeLabel: 'Aliviar carga',
      headline: relievedWeight
        ? `Sugestão: ${formatKg(relievedWeight)} kg × ${target.min} reps`
        : `Priorize execução em ${target.min} reps`,
      reason: twoConsecutiveDrops
        ? 'Queda de 1RM em 2 sessões seguidas — reduza levemente para recuperar e retomar a progressão.'
        : sharpDrop
          ? 'Queda acentuada vs última sessão — alivie ~7,5% ou consolide a técnica hoje.'
          : 'Reps abaixo da faixa com sinais de fadiga acumulada — priorize recuperação hoje.',
      targetMinReps: target.min,
      targetMaxReps: target.max,
      suggestedWeight: relievedWeight,
      suggestedReps: String(target.min),
      lastSession: last,
      deltaNote,
    };
  }

  // 2. Hit top of rep range
  if ((hitAllMax || hitAlmostMax) && last.topWeight > 0) {
    if (recovery.fatigueFlag) {
      return {
        exerciseName: exercise.name,
        muscleGroup,
        splitName,
        action: 'maintain',
        badgeLabel: 'Consolidar',
        headline: `Manter ${formatKg(last.topWeight)} kg × ${target.max} reps`,
        reason: recovery.lowFuel
          ? 'Você bateu a meta, mas dieta recente está abaixo do alvo — consolide a carga antes de subir.'
          : 'Você bateu a meta, mas há fadiga acumulada (treinos Pesado/humor baixo) — consolide hoje.',
        targetMinReps: target.min,
        targetMaxReps: target.max,
        suggestedWeight: last.topWeight,
        suggestedReps: String(target.max),
        lastSession: last,
        deltaNote,
      };
    }

    const nextWeight = roundHalf(last.topWeight + step);
    return {
      exerciseName: exercise.name,
      muscleGroup,
      splitName,
      action: 'increase_weight',
      badgeLabel: 'Subir carga',
      headline: `Meta hoje: ${formatKg(nextWeight)} kg × ${target.min} reps`,
      reason: hitAllMax
        ? `Fechou todas as séries em ${target.max}+ reps com ${formatKg(last.topWeight)} kg — pronto para +${formatKg(step)} kg.`
        : `Quase todas as séries no topo (${last.repsList.join('/')}) com ${formatKg(last.topWeight)} kg — suba +${formatKg(step)} kg e busque ${target.min} reps.`,
      targetMinReps: target.min,
      targetMaxReps: target.max,
      suggestedWeight: nextWeight,
      suggestedReps: String(target.min),
      lastSession: last,
      deltaNote,
    };
  }

  // 3. Below minimum reps without fatigue flag -> consolidate same weight
  if (belowMin) {
    return {
      exerciseName: exercise.name,
      muscleGroup,
      splitName,
      action: 'maintain',
      badgeLabel: 'Consolidar',
      headline: `Manter ${formatKg(last.topWeight)} kg → ${target.min} reps`,
      reason: `Última sessão ficou abaixo da faixa (${last.repsList.join('/')}) — mantenha a carga até firmar ${target.min} reps em todas as séries.`,
      targetMinReps: target.min,
      targetMaxReps: target.max,
      suggestedWeight: last.topWeight,
      suggestedReps: String(target.min),
      lastSession: last,
      deltaNote,
    };
  }

  // 4. Inside rep range -> push reps before adding load
  const nextRepTarget = Math.min(target.max, Math.round(last.avgReps) + 1);
  return {
    exerciseName: exercise.name,
    muscleGroup,
    splitName,
    action: 'increase_reps',
    badgeLabel: 'Subir reps',
    headline: `Manter ${formatKg(last.topWeight)} kg × ${nextRepTarget} reps`,
    reason: `Dentro da faixa (${last.repsList.join('/')} em ${target.min}–${target.max}) — busque +1 rep por série antes de subir a carga.`,
    targetMinReps: target.min,
    targetMaxReps: target.max,
    suggestedWeight: last.topWeight,
    suggestedReps: String(nextRepTarget),
    lastSession: last,
    deltaNote,
  };
};

export interface ProgressionSummary {
  items: ExerciseProgression[];
  counts: {
    increaseWeight: number;
    increaseReps: number;
    maintain: number;
    deload: number;
  };
}

const ACTION_PRIORITY: Record<ProgressionAction, number> = {
  increase_weight: 0,
  deload: 1,
  increase_reps: 2,
  maintain: 3,
  baseline: 4,
};

export const buildProgressionSummary = (
  splits: WorkoutSplit[],
  history: WorkoutRecord[],
  context?: ProgressionContext
): ProgressionSummary => {
  const seen = new Set<string>();
  const items: ExerciseProgression[] = [];

  splits.forEach((split) => {
    split.exercises.forEach((ex) => {
      const key = normalizeName(ex.name);
      if (seen.has(key)) return;
      seen.add(key);
      const prog = computeExerciseProgression(ex, history, context, split.name);
      if (prog.action !== 'baseline') {
        items.push(prog);
      }
    });
  });

  items.sort(
    (a, b) =>
      ACTION_PRIORITY[a.action] - ACTION_PRIORITY[b.action] ||
      a.exerciseName.localeCompare(b.exerciseName)
  );

  return {
    items,
    counts: {
      increaseWeight: items.filter((i) => i.action === 'increase_weight').length,
      increaseReps: items.filter((i) => i.action === 'increase_reps').length,
      maintain: items.filter((i) => i.action === 'maintain').length,
      deload: items.filter((i) => i.action === 'deload').length,
    },
  };
};
