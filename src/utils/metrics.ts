import { CARDIO_METS, MUSCLE_GROUP_SUBSTITUTES } from '../data/catalog';
import {
  ActiveWorkout,
  CardioType,
  DemandLevel,
  SubstituteOption,
  WorkoutDemand,
  WorkoutMetrics,
  WorkoutRecord,
} from '../types';

export const getTodayISO = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getDaysAgoISO = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const formatDateBR = (dateStr: string): string => {
  if (!dateStr) return '--';
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
};

export const formatTimer = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const calcEpley1RM = (weight: number, reps: number): number => {
  if (!weight || weight <= 0 || !reps || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
};

export const estimateCardioCalories = (
  type: CardioType,
  durationMinutes: number,
  weightKg = 75
): number => {
  const mins = Number(durationMinutes);
  const w = Number(weightKg) > 0 ? Number(weightKg) : 75;
  if (!mins || mins <= 0) return 0;
  const met = CARDIO_METS[type] || 5.5;
  return Math.round(met * w * (mins / 60));
};

// ==========================================
// EXIGÊNCIA DO TREINO & GASTO CALÓRICO
// ==========================================
export const evaluateWorkoutDemand = ({
  completedSets = 0,
  workingSets = 0,
  durationMinutes = 0,
  totalVolume = 0,
}: {
  completedSets?: number;
  workingSets?: number;
  durationMinutes?: number;
  totalVolume?: number;
}): WorkoutDemand => {
  const sets = Number(completedSets) || 0;
  const wSets = Number(workingSets) || 0;
  const rawMins = Math.max(1, Number(durationMinutes) || 0);
  const vol = Number(totalVolume) || 0;

  if (sets === 0) {
    return {
      level: 'Leve',
      score: 0,
      met: 2.0,
      density: 0,
      setsPerMin: 0,
      effectiveMinutes: rawMins,
    };
  }

  // Clamp effective duration to avoid skewed estimates if timer was forgotten or sets logged fast
  let effMins = rawMins < 10 ? Math.max(rawMins, sets * 1.5) : rawMins;
  effMins = Math.min(effMins, sets * 3.2);

  const density = vol / effMins;
  const setsPerMin = sets / effMins;

  const effectiveSets = wSets > 0 ? wSets * 1.5 + Math.max(0, sets - wSets) * 0.5 : sets;
  const setsPts = Math.min(35, (effectiveSets / 30) * 35);
  const volPts = Math.min(35, (vol / 10000) * 35);
  const densityPts = Math.min(18, (density / 150) * 18);
  const pacePts = Math.min(12, (setsPerMin / 0.55) * 12);

  const score = Math.round(Math.min(100, setsPts + volPts + densityPts + pacePts));

  // Net MET above resting expenditure (gross MET - 1.0) to avoid double-counting BMR
  // and reflect rest intervals inherent to resistance training.
  let level: DemandLevel = 'Leve';
  let met = 2.0;
  if (score >= 68) {
    level = 'Pesado';
    met = 4.0;
  } else if (score >= 42) {
    level = 'Moderado';
    met = 3.0;
  }

  return {
    level,
    score,
    met,
    density: Math.round(density * 10) / 10,
    setsPerMin: Math.round(setsPerMin * 100) / 100,
    effectiveMinutes: Math.round(effMins),
  };
};

export const estimateWorkoutCalories = ({
  durationMinutes = 0,
  weightKg = 75,
  met = 3.0,
  completedSets = 0,
}: {
  durationMinutes?: number;
  weightKg?: number;
  met?: number;
  completedSets?: number;
}): number => {
  const mins = Math.max(0, Number(durationMinutes) || 0);
  const sets = Number(completedSets) || 0;
  const w = Number(weightKg) > 0 ? Number(weightKg) : 75;
  if (sets <= 0) return 0;

  let effMins = mins < 10 ? Math.max(mins, sets * 1.5) : mins;
  effMins = Math.min(effMins, sets * 3.2);
  return Math.round(met * w * (effMins / 60));
};

export const computeWorkoutMetrics = (
  workout: ActiveWorkout | WorkoutRecord | null,
  weightKg = 75,
  referenceNowMs: number | null = null
): WorkoutMetrics => {
  if (!workout) {
    return {
      completedSets: 0,
      workingSets: 0,
      totalVolume: 0,
      durationMinutes: 0,
      demand: evaluateWorkoutDemand({}),
      estimatedCalories: 0,
    };
  }

  let completedSets = 0;
  let workingSets = 0;
  let totalVolume = 0;

  if ('exercises' in workout && Array.isArray(workout.exercises)) {
    workout.exercises.forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        if (s.completed) {
          completedSets++;
          if (s.type === 'working') workingSets++;
          totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }
      });
    });
  }

  // Prefer saved summary counts when historical exercise array is partial
  if ('totalVolume' in workout && workout.totalVolume > totalVolume) {
    totalVolume = workout.totalVolume;
  }
  if ('completedSets' in workout && workout.completedSets > completedSets) {
    completedSets = workout.completedSets;
  }
  if ('workingSets' in workout && workout.workingSets > workingSets) {
    workingSets = workout.workingSets;
  }

  let durationMinutes = 'durationMinutes' in workout ? Number(workout.durationMinutes) || 0 : 0;
  if (!durationMinutes && workout.startTime) {
    const endMs = referenceNowMs || Date.now();
    durationMinutes = Math.max(1, Math.round((endMs - new Date(workout.startTime).getTime()) / 60000));
  }
  if (!durationMinutes && completedSets > 0) {
    durationMinutes = completedSets * 2;
  }

  const demand = evaluateWorkoutDemand({
    completedSets,
    workingSets,
    durationMinutes,
    totalVolume,
  });

  const estimatedCalories = estimateWorkoutCalories({
    durationMinutes,
    weightKg,
    met: demand.met,
    completedSets,
  });

  return {
    completedSets,
    workingSets,
    totalVolume: Math.round(totalVolume),
    durationMinutes,
    demand,
    estimatedCalories,
  };
};

export const getDemandTextColor = (level: DemandLevel): string => {
  switch (level) {
    case 'Pesado':
      return 'text-rose-400';
    case 'Moderado':
      return 'text-amber-400';
    default:
      return 'text-sky-400';
  }
};

export const getDemandBadgeClass = (level: DemandLevel): string => {
  switch (level) {
    case 'Pesado':
      return 'bg-rose-500/12 text-rose-300 border-rose-500/30';
    case 'Moderado':
      return 'bg-amber-500/12 text-amber-300 border-amber-500/30';
    default:
      return 'bg-sky-500/12 text-sky-300 border-sky-500/30';
  }
};

export const detectMuscleGroup = (exerciseName = ''): string => {
  const n = exerciseName.toLowerCase();
  if (n.includes('crucifixo inclinado') || n.includes('supino inclinado') || n.includes('polia baixa')) {
    return 'Peitoral Superior';
  }
  if (n.includes('supino') || n.includes('voador') || n.includes('crucifixo') || n.includes('crossover') || n.includes('peck')) {
    return 'Peitoral';
  }
  if (n.includes('pulley') || n.includes('puxador') || n.includes('barra fixa') || n.includes('pulldown')) {
    return 'Costas (Largura)';
  }
  if (n.includes('remada') || n.includes('serrote')) {
    return 'Costas (Espessura)';
  }
  if (n.includes('elevação lateral') || n.includes('elevacao lateral') || n.includes('ombro') || n.includes('desenvolvimento')) {
    return 'Ombro Lateral';
  }
  if (n.includes('rosca') || n.includes('bíceps') || n.includes('biceps')) {
    return 'Bíceps';
  }
  if (n.includes('tríceps') || n.includes('triceps') || n.includes('francês') || n.includes('frances') || n.includes('testa')) {
    return 'Tríceps';
  }
  if (n.includes('flexor') || n.includes('stiff') || n.includes('romeno') || n.includes('rdl') || n.includes('posterior')) {
    return 'Posterior de Coxa';
  }
  if (n.includes('quadril') || n.includes('pélvica') || n.includes('pelvica') || n.includes('glúteo') || n.includes('gluteo') || n.includes('abdutora')) {
    return 'Glúteos';
  }
  if (n.includes('hack') || n.includes('leg') || n.includes('agachamento') || n.includes('extensor') || n.includes('extensora') || n.includes('smith') || n.includes('búlgaro')) {
    return 'Quadríceps';
  }
  return 'Peitoral';
};

export const getExerciseSubstitutionInfo = (
  exerciseName = ''
): { muscleGroup: string; options: SubstituteOption[] } => {
  const muscleGroup = detectMuscleGroup(exerciseName);
  const options = (MUSCLE_GROUP_SUBSTITUTES[muscleGroup] || []).filter(
    (opt) => opt.name.toLowerCase() !== exerciseName.toLowerCase()
  );
  return { muscleGroup, options };
};

export const getYoutubeEmbedUrl = (url = ''): string | null => {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

export const playRestBeep = (): void => {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const playTone = (start: number, freq: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      gain.gain.setValueAtTime(0.12, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + 0.2);
    };
    playTone(0, 660);
    playTone(0.22, 880);
  } catch {
    // Ignore audio errors on restricted devices
  }
};
