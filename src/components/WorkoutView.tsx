import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import BodyRecoveryMap from './BodyRecoveryMap';
import ExerciseThumb from './ExerciseThumb';
import { MOOD_OPTIONS, SET_TYPE_LABELS, WEEKLY_SCHEDULE } from '../data/catalog';
import { getExerciseMedia } from '../data/exerciseMedia';
import {
  ActiveWorkout,
  BodyMetric,
  CardioLog,
  DropReasonMap,
  ExerciseItem,
  NutritionGoals,
  NutritionLog,
  SetType,
  SubstituteModalState,
  WorkoutRecord,
  WorkoutSplit,
} from '../types';
import {
  calcEpley1RM,
  computeWorkoutMetrics,
  detectMuscleGroup,
  estimateWorkoutCalories,
  evaluateWorkoutDemand,
  formatDateBR,
  formatTimer,
  getDemandBadgeClass,
  getExerciseSubstitutionInfo,
  getYoutubeEmbedUrl,
} from '../utils/metrics';
import {
  buildProgressionSummary,
  computeExerciseProgression,
  formatKg,
  ProgressionAction,
} from '../utils/progression';
import { buildWeeklyAnalysis } from '../utils/weeklyAnalysis';

const getProgressionStyles = (action: ProgressionAction) => {
  switch (action) {
    case 'increase_weight':
      return {
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
        box: 'bg-emerald-500/8 border-emerald-500/25',
        text: 'text-emerald-300',
        btn: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
      };
    case 'increase_reps':
      return {
        badge: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
        box: 'bg-sky-500/8 border-sky-500/25',
        text: 'text-sky-300',
        btn: 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/35',
      };
    case 'deload':
      return {
        badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
        box: 'bg-rose-500/10 border-rose-500/25',
        text: 'text-rose-300',
        btn: 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/35',
      };
    case 'maintain':
      return {
        badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
        box: 'bg-amber-500/8 border-amber-500/25',
        text: 'text-amber-300',
        btn: 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/35',
      };
    default:
      return {
        badge: 'bg-slate-800 text-slate-300 border-slate-700',
        box: 'bg-slate-950/50 border-slate-800',
        text: 'text-slate-300',
        btn: 'bg-slate-800 text-slate-200',
      };
  }
};

interface WorkoutViewProps {
  splits: WorkoutSplit[];
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  bodyMetrics: BodyMetric[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  dropReasons: DropReasonMap;
  activeWorkout: ActiveWorkout | null;
  currentWeightKg: number;
  restSeconds: number;
  isTimerRunning: boolean;
  inactiveMinutes: number;
  getLastWeight: (exerciseName: string, setType: SetType) => string;
  onStartWorkout: (split: WorkoutSplit, moodBefore: string | null, moodNote: string) => void;
  onToggleSet: (exIndex: number, setIndex: number) => void;
  onUpdateSet: (exIndex: number, setIndex: number, field: 'weight' | 'reps' | 'type', value: string) => void;
  onAddSet: (exIndex: number) => void;
  onRemoveSet: (exIndex: number, setIndex: number) => void;
  onAddExerciseToSplit: (splitId: string, name: string, videoUrl: string) => void;
  onRemoveExerciseFromSplit: (splitId: string, exId: string) => void;
  onOpenSubstitute: (state: SubstituteModalState) => void;
  onUpdateExerciseVideo: (splitId: string, exId: string, newUrl: string, newImageUrl?: string) => void;
  onStartTimer: (seconds: number) => void;
  onAdjustTimer: (delta: number) => void;
  onToggleTimerPause: () => void;
  onResetTimer: () => void;
  onFinishWorkout: (moodAfter: string | null, notes: string) => void;
  onCancelWorkout: () => void;
  onSaveDropReason: (workoutId: string, reason: string) => void;
  onUpdateWorkout: (record: WorkoutRecord) => void;
  onDeleteWorkout: (id: string) => void;
}

export default function WorkoutView({
  splits,
  history,
  cardioLogs,
  bodyMetrics,
  nutritionLogs,
  nutritionGoals,
  waterByDate,
  dropReasons,
  activeWorkout,
  currentWeightKg,
  restSeconds,
  isTimerRunning,
  inactiveMinutes,
  getLastWeight,
  onStartWorkout,
  onToggleSet,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
  onAddExerciseToSplit,
  onRemoveExerciseFromSplit,
  onOpenSubstitute,
  onUpdateExerciseVideo,
  onStartTimer,
  onAdjustTimer,
  onToggleTimerPause,
  onResetTimer,
  onFinishWorkout,
  onCancelWorkout,
  onSaveDropReason,
  onUpdateWorkout,
  onDeleteWorkout,
}: WorkoutViewProps) {
  const [subTab, setSubTab] = useState<'splits' | 'history' | 'personal'>('splits');
  const [selectedExercise, setSelectedExercise] = useState('');
  const [editingReasonId, setEditingReasonId] = useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');
  const [editingWorkout, setEditingWorkout] = useState<WorkoutRecord | null>(null);
  const [expandedSplitId, setExpandedSplitId] = useState<string>(splits[0]?.id || '');
  const [addExSplitId, setAddExSplitId] = useState<string | null>(null);
  const [newExName, setNewExName] = useState('');
  const [newExVideo, setNewExVideo] = useState('');
  const [videoModal, setVideoModal] = useState<{ splitId: string; ex: ExerciseItem } | null>(null);
  const [videoDraft, setVideoDraft] = useState('');
  const [imageDraft, setImageDraft] = useState('');
  const [preMoodSplit, setPreMoodSplit] = useState<WorkoutSplit | null>(null);
  const [moodChoice, setMoodChoice] = useState<string>('good');
  const [moodNote, setMoodNote] = useState('');
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [viewMode, setViewMode] = useState<'focus' | 'all'>(() => {
    try {
      return localStorage.getItem('irontrack_workout_view_mode') === 'all' ? 'all' : 'focus';
    } catch {
      return 'focus';
    }
  });
  const [manualOpenIndex, setManualOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('irontrack_workout_view_mode', viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSeconds(0);
      setManualOpenIndex(null);
      return;
    }
    const updateElapsed = () => {
      const diff = Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.startTime).getTime()) / 1000));
      setElapsedSeconds(diff);
    };
    updateElapsed();
    const id = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(id);
  }, [activeWorkout]);

  // First exercise that still has at least one uncompleted set
  const nextIncompleteIndex = useMemo(() => {
    if (!activeWorkout) return 0;
    const idx = activeWorkout.exercises.findIndex((ex) => ex.sets.some((s) => !s.completed));
    return idx === -1 ? -1 : idx;
  }, [activeWorkout]);

  // Whenever the manually opened exercise is completed, automatically advance to next incomplete
  useEffect(() => {
    if (!activeWorkout || manualOpenIndex === null) return;
    const target = activeWorkout.exercises[manualOpenIndex];
    if (target && target.sets.length > 0 && target.sets.every((s) => s.completed)) {
      setManualOpenIndex(null);
    }
  }, [activeWorkout, manualOpenIndex]);

  const showRestTimer = isTimerRunning || restSeconds > 0;

  const liveMetrics = useMemo(
    () => computeWorkoutMetrics(activeWorkout, currentWeightKg),
    [activeWorkout, currentWeightKg]
  );

  const sortedHistory = useMemo(
    () => [...history].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    [history]
  );

  const exerciseNames = useMemo(() => {
    const names = new Set<string>();
    history.forEach((h) => h.exercises?.forEach((ex) => names.add(ex.name)));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [history]);

  const activeExercise =
    selectedExercise && exerciseNames.includes(selectedExercise)
      ? selectedExercise
      : exerciseNames[0] || '';

  const oneRMSeries = useMemo(() => {
    if (!activeExercise) return [];
    const chronological = [...history].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const points: Array<{ date: string; fullDate: string; rm: number; topSet: string }> = [];
    chronological.forEach((h) => {
      const ex = h.exercises?.find((e) => e.name === activeExercise);
      if (!ex) return;
      let best = 0;
      let topSet = '';
      (ex.sets || []).forEach((s) => {
        if (!s.completed) return;
        const rm = calcEpley1RM(Number(s.weight) || 0, Number(s.reps) || 0);
        if (rm > best) {
          best = rm;
          topSet = `${s.weight} kg × ${s.reps}`;
        }
      });
      if (best > 0) {
        points.push({
          date: h.date.slice(5).split('-').reverse().join('/'),
          fullDate: formatDateBR(h.date),
          rm: best,
          topSet,
        });
      }
    });
    return points;
  }, [history, activeExercise]);

  const coachInsights = useMemo(() => {
    const bySplit: Record<string, WorkoutRecord[]> = {};
    history.forEach((h) => {
      if (!bySplit[h.splitName]) bySplit[h.splitName] = [];
      bySplit[h.splitName].push(h);
    });
    return Object.entries(bySplit)
      .map(([splitName, items]) => {
        const sorted = [...items].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        const latest = sorted[0];
        const prev = sorted[1];
        const latestMetrics = computeWorkoutMetrics(latest, currentWeightKg);
        const prevMetrics = prev ? computeWorkoutMetrics(prev, currentWeightKg) : null;
        const deltaPct =
          prevMetrics && prevMetrics.totalVolume > 0
            ? Math.round(
                ((latestMetrics.totalVolume - prevMetrics.totalVolume) / prevMetrics.totalVolume) *
                  100
              )
            : null;
        return {
          splitName,
          latest,
          latestMetrics,
          prevMetrics,
          deltaPct,
          reason: dropReasons[latest.id] || '',
        };
      })
      .sort((a, b) => (b.latest.date || '').localeCompare(a.latest.date || ''));
  }, [history, currentWeightKg, dropReasons]);

  const todaySplit = useMemo(() => {
    const dayIndex = new Date().getDay();
    const slot = WEEKLY_SCHEDULE.find((s) => s.dayIndex === dayIndex);
    return slot?.splitId ? splits.find((s) => s.id === slot.splitId) || null : null;
  }, [splits]);

  const weeklyAnalysis = useMemo(
    () =>
      buildWeeklyAnalysis({
        history,
        cardioLogs,
        bodyMetrics,
        nutritionLogs,
        nutritionGoals,
        waterByDate,
        currentWeightKg,
      }),
    [history, cardioLogs, bodyMetrics, nutritionLogs, nutritionGoals, waterByDate, currentWeightKg]
  );

  const progressionContext = useMemo(
    () => ({
      nutritionLogs,
      nutritionGoals,
      currentWeightKg,
    }),
    [nutritionLogs, nutritionGoals, currentWeightKg]
  );

  const progressionSummary = useMemo(
    () => buildProgressionSummary(splits, history, progressionContext),
    [splits, history, progressionContext]
  );

  const [progFilter, setProgFilter] = useState<'all' | ProgressionAction>('all');

  const openVideo = (splitId: string, ex: ExerciseItem) => {
    setVideoModal({ splitId, ex });
    setVideoDraft(ex.videoUrl || '');
    setImageDraft(ex.imageUrl || '');
  };

  // ====================
  // ACTIVE WORKOUT VIEW
  // ====================
  if (activeWorkout) {
    return (
      <div className="space-y-4 pb-24 lg:pb-8">
        {/* Sticky Active Header */}
        <div className="sticky top-0 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-3 bg-[#090d16]/95 backdrop-blur-md border-b border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-white truncate">
              {activeWorkout.splitName}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1 tabular-nums">
              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold font-mono">
                <Clock className="w-3.5 h-3.5" />
                {formatTimer(elapsedSeconds)}
              </span>
              <span>·</span>
              <span>
                {liveMetrics.completedSets} séries · {liveMetrics.totalVolume.toLocaleString('pt-BR')} kg
              </span>
              {liveMetrics.completedSets > 0 && (
                <>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${getDemandBadgeClass(
                      liveMetrics.demand.level
                    )}`}
                  >
                    {liveMetrics.demand.level} ({liveMetrics.demand.score}/100)
                  </span>
                  <span className="text-amber-400 font-semibold inline-flex items-center gap-0.5">
                    <Flame className="w-3.5 h-3.5" />~{liveMetrics.estimatedCalories} kcal
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowExitModal(true)}
              className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
            >
              Descartar
            </button>
            <button
              type="button"
              onClick={() => {
                setMoodChoice('good');
                setMoodNote('');
                setShowFinishModal(true);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              Finalizar treino
            </button>
          </div>
        </div>

        {/* Inactivity alert */}
        {inactiveMinutes >= 10 && (
          <div className="bg-amber-500/12 border border-amber-500/35 rounded-xl px-4 py-3 flex items-center gap-3 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Faz {inactiveMinutes} minutos desde sua última série registrada. Lembre-se de salvar ou finalizar o treino se já terminou.
            </span>
          </div>
        )}

        {/* Rest Timer Bar — shown only after completing a set/exercise */}
        {showRestTimer && (
          <div className="bg-slate-900/90 border border-emerald-500/35 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <div className="text-[10px] font-medium text-emerald-400 leading-none mb-1">
                  Descanso
                </div>
                <div className="font-mono text-2xl font-bold text-white tabular-nums w-[76px] leading-none">
                  {formatTimer(restSeconds)}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleTimerPause}
                  aria-label={isTimerRunning ? 'Pausar timer' : 'Iniciar timer'}
                  className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-colors"
                >
                  {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustTimer(-15)}
                  className="h-9 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 transition-colors"
                >
                  -15s
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustTimer(15)}
                  className="h-9 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 transition-colors"
                >
                  +15s
                </button>
                <button
                  type="button"
                  onClick={onResetTimer}
                  aria-label="Fechar timer de descanso"
                  className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onStartTimer(sec)}
                  className="h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 hover:border-emerald-500/60 text-xs font-mono text-slate-300 hover:text-emerald-300 transition-colors"
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        )}

        {/* View Mode Switcher: Foco (1 por vez) vs Ver todos */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/60 border border-slate-800/80 rounded-xl px-3.5 py-2">
          <div className="text-xs text-slate-400">
            {viewMode === 'focus'
              ? 'Modo Foco: próximo exercício abre ao concluir o anterior.'
              : 'Mostrando todos os exercícios abertos.'}
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-slate-950 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setViewMode('focus');
                setManualOpenIndex(null);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'focus'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              1 por vez
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'all'
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Ver todos
            </button>
          </div>
        </div>

        {/* Exercise Cards */}
        <div className="space-y-3">
          {activeWorkout.exercises.map((ex, exIndex) => {
            const doneCount = ex.sets.filter((s) => s.completed).length;
            const totalSets = ex.sets.length;
            const isComplete = totalSets > 0 && doneCount === totalSets;
            const prog = computeExerciseProgression(ex, history, progressionContext, activeWorkout.splitName);
            const progStyle = getProgressionStyles(prog.action);
            const pendingWorkingIndices = ex.sets
              .map((s, idx) => (!s.completed && s.type === 'working' ? idx : -1))
              .filter((idx) => idx >= 0);
            const isExpanded =
              viewMode === 'all'
                ? true
                : manualOpenIndex !== null
                  ? manualOpenIndex === exIndex
                  : exIndex === nextIncompleteIndex;

            if (!isExpanded) {
              return (
                <button
                  key={`${ex.id}-${exIndex}`}
                  type="button"
                  onClick={() => setManualOpenIndex(exIndex)}
                  className={`w-full text-left bg-slate-900/70 hover:bg-slate-900 border rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                    isComplete ? 'border-emerald-500/30 opacity-80' : 'border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ExerciseThumb exerciseName={ex.name} imageUrl={ex.imageUrl} size="sm" animateOnHover={false} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {isComplete && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                        <span className="text-sm font-semibold text-white truncate">{ex.name}</span>
                        {prog.action !== 'baseline' && !isComplete && (
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${progStyle.badge}`}
                          >
                            {prog.badgeLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 tabular-nums truncate">
                        {isComplete ? 'Concluído' : `${doneCount}/${totalSets} séries`}
                        {prog.action !== 'baseline' && !isComplete ? ` · ${prog.headline}` : ''}
                      </div>
                    </div>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            }

            return (
              <section
                key={`${ex.id}-${exIndex}`}
                className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <ExerciseThumb
                      exerciseName={ex.name}
                      imageUrl={ex.imageUrl}
                      size="lg"
                      onClick={() => openVideo(activeWorkout.splitId, ex)}
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                        {ex.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 mt-1 tabular-nums">
                        <span>
                          {doneCount}/{totalSets} séries
                        </span>
                        {ex.targetReps && (
                          <>
                            <span>·</span>
                            <span>Meta: {ex.targetReps} reps</span>
                          </>
                        )}
                        {ex.substitutedFrom && (
                          <>
                            <span>·</span>
                            <span className="text-amber-300">
                              Substituiu {ex.substitutedFrom}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenSubstitute({
                          context: 'active',
                          splitId: activeWorkout.splitId,
                          exIndex,
                          exercise: ex,
                        })
                      }
                      className="h-9 px-2.5 sm:px-3 rounded-lg bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Substituir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openVideo(activeWorkout.splitId, ex)}
                      aria-label="Ver execução do exercício"
                      title="Ver execução e vídeo"
                      className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 flex items-center justify-center transition-colors"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live Progression Suggestion */}
                <div className={`rounded-xl border px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${progStyle.box}`}>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${progStyle.badge}`}>
                        {prog.badgeLabel}
                      </span>
                      <span className={`text-xs font-bold tabular-nums ${progStyle.text}`}>
                        {prog.headline}
                      </span>
                      {prog.lastSession && (
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          · Último: {formatKg(prog.lastSession.topWeight)} kg ({prog.lastSession.repsList.join('/')})
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{prog.reason}</p>
                  </div>
                  {prog.suggestedWeight !== null && pendingWorkingIndices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        pendingWorkingIndices.forEach((idx) => {
                          onUpdateSet(exIndex, idx, 'weight', String(prog.suggestedWeight));
                          if (prog.suggestedReps) {
                            onUpdateSet(exIndex, idx, 'reps', prog.suggestedReps);
                          }
                        });
                      }}
                      className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors tabular-nums ${progStyle.btn}`}
                    >
                      Aplicar {formatKg(prog.suggestedWeight)} kg
                    </button>
                  )}
                </div>

                {/* Sets Table */}
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-2 text-[11px] font-medium text-slate-500 px-1">
                    <div className="col-span-4">Tipo</div>
                    <div className="col-span-3">Carga (kg)</div>
                    <div className="col-span-2">Reps</div>
                    <div className="col-span-3 text-right">Ações</div>
                  </div>

                  {ex.sets.map((s, setIndex) => {
                    const suggested = getLastWeight(ex.name, s.type);
                    return (
                      <div
                        key={s.id}
                        className={`grid grid-cols-12 gap-2 items-center rounded-xl px-2 py-2 border transition-colors ${
                          s.completed
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-950/60 border-slate-800/80'
                        }`}
                      >
                        <div className="col-span-4">
                          <select
                            value={s.type}
                            onChange={(e) =>
                              onUpdateSet(exIndex, setIndex, 'type', e.target.value as SetType)
                            }
                            className="w-full h-9 bg-transparent text-xs font-medium text-slate-200 focus:outline-none"
                          >
                            <option value="warmup" className="bg-slate-900">
                              Aquecimento
                            </option>
                            <option value="feeder1" className="bg-slate-900">
                              Ajuste 1
                            </option>
                            <option value="feeder2" className="bg-slate-900">
                              Ajuste 2
                            </option>
                            <option value="working" className="bg-slate-900">
                              Trabalho
                            </option>
                          </select>
                        </div>

                        <div className="col-span-3">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            placeholder={suggested || '0'}
                            value={s.weight}
                            onChange={(e) => onUpdateSet(exIndex, setIndex, 'weight', e.target.value)}
                            className="w-full h-9 bg-slate-900 border border-slate-700/80 rounded-lg px-2 text-xs font-mono text-white tabular-nums focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div className="col-span-2">
                          <input
                            type="number"
                            inputMode="numeric"
                            placeholder="10"
                            value={s.reps}
                            onChange={(e) => onUpdateSet(exIndex, setIndex, 'reps', e.target.value)}
                            className="w-full h-9 bg-slate-900 border border-slate-700/80 rounded-lg px-2 text-xs font-mono text-white tabular-nums focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div className="col-span-3 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleSet(exIndex, setIndex)}
                            aria-label={s.completed ? 'Desmarcar série' : 'Concluir série'}
                            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                              s.completed
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          {ex.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveSet(exIndex, setIndex)}
                              aria-label="Remover série"
                              className="w-8 h-9 rounded-lg text-slate-500 hover:text-rose-400 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onAddSet(exIndex)}
                  className="w-full h-9 rounded-xl border border-dashed border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar série
                </button>
              </section>
            );
          })}
        </div>

        {/* Finish Modal with Demand & Calorie Summary */}
        {showFinishModal && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Finalizar treino</h3>
                <button
                  type="button"
                  onClick={() => setShowFinishModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Demand & Calorie Preview */}
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Exigência estimada</span>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${getDemandBadgeClass(
                      liveMetrics.demand.level
                    )}`}
                  >
                    {liveMetrics.demand.level} ({liveMetrics.demand.score}/100)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-center tabular-nums">
                  <div>
                    <div className="text-[11px] text-slate-500">Séries × Tempo</div>
                    <div className="text-sm font-bold text-white font-mono mt-0.5">
                      {liveMetrics.completedSets} × {liveMetrics.durationMinutes}m
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Volume</div>
                    <div className="text-sm font-bold text-white font-mono mt-0.5">
                      {liveMetrics.totalVolume.toLocaleString('pt-BR')} kg
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Gasto est.</div>
                    <div className="text-sm font-bold text-amber-400 font-mono mt-0.5">
                      ~{liveMetrics.estimatedCalories} kcal
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400 mb-2">Como você se sente após o treino?</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {MOOD_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMoodChoice(m.id)}
                      className={`py-2 rounded-xl border text-center transition-colors ${
                        moodChoice === m.id
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-lg leading-none">{m.emoji}</div>
                      <div className="text-[10px] mt-1 truncate px-0.5">{m.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Anotações (opcional)</label>
                <textarea
                  rows={2}
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  placeholder="Sensação de bomba, dores, próximas metas de carga..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onFinishWorkout(moodChoice, moodNote);
                  setShowFinishModal(false);
                }}
                className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold transition-colors"
              >
                Salvar treino e contabilizar gasto
              </button>
            </div>
          </div>
        )}

        {/* Confirm Cancel Modal */}
        {showExitModal && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 space-y-4">
              <h3 className="text-base font-bold text-white">Descartar treino ativo?</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                As séries registradas nesta sessão ainda não foram salvas no histórico e serão perdidas.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowExitModal(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 text-slate-200 text-sm font-medium"
                >
                  Continuar treinando
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCancelWorkout();
                    setShowExitModal(false);
                  }}
                  className="flex-1 h-10 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold"
                >
                  Descartar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Orientation Modal (GIF / Vídeo / Hipertrofia.org) */}
        {videoModal && (
          <VideoModal
            exerciseName={videoModal.ex.name}
            videoUrl={videoDraft}
            imageUrl={imageDraft}
            onChangeUrl={setVideoDraft}
            onChangeImageUrl={setImageDraft}
            onSave={() => {
              onUpdateExerciseVideo(
                videoModal.splitId,
                videoModal.ex.id,
                videoDraft.trim(),
                imageDraft.trim()
              );
              setVideoModal(null);
            }}
            onClose={() => setVideoModal(null)}
          />
        )}
      </div>
    );
  }

  // ====================
  // SPLIT / HISTORY / PERSONAL VIEW
  // ====================
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Treinos</h1>
        <div className="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1 self-start overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setSubTab('splits')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'splits'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Fichas
          </button>
          <button
            type="button"
            onClick={() => setSubTab('personal')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'personal'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Personal
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'history'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Histórico
          </button>
        </div>
      </div>

      {subTab === 'splits' && (
      <div className="space-y-4">
        {splits.map((sp) => {
          const isOpen = expandedSplitId === sp.id;
          return (
            <section
              key={sp.id}
              className="bg-slate-900/90 border border-slate-800/90 rounded-2xl overflow-hidden"
            >
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedSplitId(isOpen ? '' : sp.id)}
                  className="text-left flex-1 min-w-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold text-white">{sp.name}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {sp.exercises.length} exercícios
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPreMoodSplit(sp);
                    setMoodChoice('good');
                    setMoodNote('');
                  }}
                  className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Iniciar ficha
                </button>
              </div>

              {isOpen && (
                <div className="border-t border-slate-800/80 px-4 sm:px-5 pb-4 pt-3 space-y-2.5">
                  {sp.exercises.map((ex, exIndex) => {
                    const lastWork = getLastWeight(ex.name, 'working');
                    return (
                      <div
                        key={ex.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ExerciseThumb
                            exerciseName={ex.name}
                            imageUrl={ex.imageUrl}
                            size="md"
                            onClick={() => openVideo(sp.id, ex)}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-100 truncate">
                              {ex.name}
                            </div>
                            <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5 tabular-nums">
                              <span className="text-slate-300">
                                {ex.hasWarmup ? 'Aquec. · ' : ''}
                                {ex.hasAdjustments !== false ? 'Ajuste 1 · Ajuste 2 · ' : ''}
                                {ex.targetSets || 2}× {ex.targetReps || '6-10'}
                              </span>
                              {lastWork && (
                                <>
                                  <span>·</span>
                                  <span className="text-amber-400">
                                    Última ({SET_TYPE_LABELS.working}): {lastWork} kg
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenSubstitute({
                                context: 'split',
                                splitId: sp.id,
                                exIndex,
                                exercise: ex,
                              })
                            }
                            className="h-8 px-2.5 rounded-lg bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Substituir
                          </button>
                          <button
                            type="button"
                            onClick={() => openVideo(sp.id, ex)}
                            aria-label="Ver execução"
                            title="Ver execução e vídeo"
                            className="w-8 h-8 rounded-lg text-sky-400 hover:bg-sky-500/10 flex items-center justify-center transition-colors"
                          >
                            <Video className="w-4 h-4" />
                          </button>
                          {sp.exercises.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onRemoveExerciseFromSplit(sp.id, ex.id)}
                              aria-label="Remover exercício"
                              className="w-8 h-8 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setAddExSplitId(sp.id);
                      setNewExName('');
                      setNewExVideo('');
                    }}
                    className="w-full h-9 rounded-xl border border-dashed border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors mt-2"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar exercício à ficha
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
      )}

      {subTab === 'history' && (
        <div className="space-y-4">
          {/* 1RM Evolution Chart */}
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-white">Evolução de 1RM (Epley)</h2>
                <p className="text-xs text-slate-400 mt-0.5">Progressão de força máxima estimada</p>
              </div>
              {exerciseNames.length > 0 && (
                <select
                  value={activeExercise}
                  onChange={(e) => setSelectedExercise(e.target.value)}
                  className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-amber-500 max-w-full sm:max-w-[260px]"
                >
                  {exerciseNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {oneRMSeries.length > 0 ? (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={oneRMSeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="oneRmGradWorkout" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      unit=" kg"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                      formatter={(val: unknown) => [`${String(val)} kg`, '1RM estimado']}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload as
                          | { fullDate?: string; topSet?: string }
                          | undefined;
                        return row?.fullDate
                          ? `${row.fullDate} (${row.topSet || ''})`
                          : String(label);
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="rm"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#oneRmGradWorkout)"
                      dot={{ r: 3.5, fill: '#10b981', strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-800 rounded-xl">
                Finalize treinos para acompanhar sua curva de 1RM.
              </div>
            )}
          </section>

          {/* Workout History List */}
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Sessões registradas</h2>
            {sortedHistory.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                Nenhum treino registrado ainda.
              </div>
            ) : (
              <div className="space-y-2.5">
                {sortedHistory.map((h) => {
                  const m = computeWorkoutMetrics(h, currentWeightKg);
                  return (
                    <div
                      key={h.id}
                      className="flex items-start justify-between gap-3 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">{h.splitName}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getDemandBadgeClass(
                              m.demand.level
                            )}`}
                          >
                            {m.demand.level} ({m.demand.score}/100)
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1 tabular-nums flex flex-wrap items-center gap-1.5">
                          <span>{formatDateBR(h.date)}</span>
                          <span>·</span>
                          <span>{m.completedSets} séries</span>
                          <span>·</span>
                          <span>{m.durationMinutes} min</span>
                          <span>·</span>
                          <span>{m.totalVolume.toLocaleString('pt-BR')} kg</span>
                          <span>·</span>
                          <span className="text-amber-400 font-semibold">
                            ~{m.estimatedCalories} kcal
                          </span>
                        </div>
                        {h.notes && (
                          <p className="text-[11px] text-slate-400 mt-1 italic">{h.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingWorkout(JSON.parse(JSON.stringify(h)) as WorkoutRecord)}
                          aria-label="Editar treino"
                          className="p-2 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-amber-500/10"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteWorkout(h.id)}
                          aria-label="Excluir treino"
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {subTab === 'personal' && (
        <div className="space-y-4">
          {/* Recuperação do Corpo & Mapa Muscular Interativo */}
          <BodyRecoveryMap
            history={history}
            cardioLogs={cardioLogs}
            nutritionLogs={nutritionLogs}
            nutritionGoals={nutritionGoals}
            waterByDate={waterByDate}
            currentWeightKg={currentWeightKg}
            todaySplit={todaySplit}
            onStartTodaySplit={
              todaySplit
                ? () => {
                    setPreMoodSplit(todaySplit);
                    setMoodChoice('good');
                    setMoodNote('');
                  }
                : undefined
            }
          />

          {/* Análise Semanal Completa (7 dias vs 7 dias anteriores) */}
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative shrink-0 self-start sm:self-center" style={{ width: 82, height: 82 }}>
                <svg width={82} height={82} className="-rotate-90">
                  <circle cx={41} cy={41} r={34} fill="none" stroke="#1e293b" strokeWidth={7} />
                  <circle
                    cx={41}
                    cy={41}
                    r={34}
                    fill="none"
                    stroke={
                      weeklyAnalysis.score >= 80
                        ? '#10b981'
                        : weeklyAnalysis.score >= 60
                          ? '#f59e0b'
                          : weeklyAnalysis.score > 0
                            ? '#f43f5e'
                            : '#334155'
                    }
                    strokeWidth={7}
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 34}
                    strokeDashoffset={
                      2 * Math.PI * 34 -
                      (Math.min(100, Math.max(0, weeklyAnalysis.score)) / 100) * (2 * Math.PI * 34)
                    }
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-xl font-bold text-white tabular-nums leading-none">
                    {weeklyAnalysis.score}
                  </span>
                  <span className="text-[9px] text-slate-400 mt-0.5">/ 100</span>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-white">
                    Análise Semanal (7 dias)
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                      weeklyAnalysis.rating === 'Excelente'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                        : weeklyAnalysis.rating === 'Boa'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                          : weeklyAnalysis.rating === 'Sem dados'
                            ? 'bg-slate-800 text-slate-400 border-slate-700'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                    }`}
                  >
                    {weeklyAnalysis.rating}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {weeklyAnalysis.periodLabel} · vs {weeklyAnalysis.prevPeriodLabel}
                </p>
                <p className="text-xs text-slate-200 leading-relaxed pt-0.5">
                  {weeklyAnalysis.summary}
                </p>
              </div>
            </div>

            {/* Comparison KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Treinos</div>
                <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                  {weeklyAnalysis.current.workoutCount}
                  <span className="text-xs font-normal text-slate-400 ml-1">sessões</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                  {weeklyAnalysis.current.totalVolume.toLocaleString('pt-BR')} kg
                  {weeklyAnalysis.volumeDeltaPct !== null && (
                    <span
                      className={`ml-1 font-semibold ${
                        weeklyAnalysis.volumeDeltaPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      ({weeklyAnalysis.volumeDeltaPct >= 0 ? '+' : ''}
                      {weeklyAnalysis.volumeDeltaPct}%)
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Cardio</div>
                <div className="mt-1 font-mono text-lg font-bold text-sky-400 tabular-nums">
                  {weeklyAnalysis.current.cardioMinutes}
                  <span className="text-xs font-normal text-slate-400 ml-1">min</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                  {weeklyAnalysis.current.cardioCount} sessões · {weeklyAnalysis.current.cardioKcal} kcal
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Dieta média</div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-400 tabular-nums">
                  {weeklyAnalysis.current.dietDaysLogged > 0
                    ? `${weeklyAnalysis.current.avgDietAdherence}%`
                    : '--'}
                </div>
                <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                  {weeklyAnalysis.current.dietDaysLogged > 0
                    ? `${weeklyAnalysis.current.avgKcal} kcal · P ${weeklyAnalysis.current.avgProtein}g (${weeklyAnalysis.current.dietDaysLogged}/7d)`
                    : 'Sem registros'}
                </div>
              </div>

              <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3">
                <div className="text-[11px] text-slate-400">Água & Corpo</div>
                <div className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                  {weeklyAnalysis.body.latestWeight !== null
                    ? `${weeklyAnalysis.body.latestWeight.toFixed(1)} kg`
                    : '--'}
                </div>
                <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                  {weeklyAnalysis.current.waterDaysLogged > 0
                    ? `${weeklyAnalysis.current.avgWaterMl} ml/dia`
                    : 'Sem água'}
                  {weeklyAnalysis.body.weightDelta !== null && (
                    <span className="ml-1">
                      · {weeklyAnalysis.body.weightDelta >= 0 ? '+' : ''}
                      {weeklyAnalysis.body.weightDelta} kg
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Structured Feedbacks */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="bg-emerald-500/8 border border-emerald-500/25 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Pontos positivos</span>
                </div>
                {weeklyAnalysis.strengths.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed">
                    {weeklyAnalysis.strengths.map((txt, idx) => (
                      <li key={idx}>• {txt}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">
                    Continue registrando seus dias para destacar suas conquistas.
                  </p>
                )}
              </div>

              <div className="bg-amber-500/8 border border-amber-500/25 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Pontos de atenção</span>
                </div>
                {weeklyAnalysis.alerts.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed">
                    {weeklyAnalysis.alerts.map((txt, idx) => (
                      <li key={idx}>• {txt}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">
                    Nenhum alerta crítico identificado nesta semana.
                  </p>
                )}
              </div>

              <div className="bg-sky-500/8 border border-sky-500/25 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                  <Target className="w-4 h-4 shrink-0" />
                  <span>Próximos 7 dias</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed">
                  {weeklyAnalysis.actions.map((txt, idx) => (
                    <li key={idx}>• {txt}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Sugestões de Progressão de Carga */}
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <h2 className="text-base font-bold text-white">Progressão de carga</h2>
              </div>

              {progressionSummary.items.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `Todos (${progressionSummary.items.length})` },
                      { id: 'increase_weight', label: `Subir (${progressionSummary.counts.increaseWeight})` },
                      { id: 'increase_reps', label: `Reps (${progressionSummary.counts.increaseReps})` },
                      { id: 'deload', label: `Aliviar (${progressionSummary.counts.deload})` },
                    ] as Array<{ id: 'all' | ProgressionAction; label: string }>
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setProgFilter(tab.id)}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors tabular-nums ${
                        progFilter === tab.id
                          ? 'bg-slate-800 border-amber-500/50 text-amber-300'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {progressionSummary.items.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                Finalize treinos com séries de trabalho para receber sugestões automáticas de progressão.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {progressionSummary.items
                  .filter((item) => progFilter === 'all' || item.action === progFilter)
                  .slice(0, 12)
                  .map((item) => {
                    const style = getProgressionStyles(item.action);
                    return (
                      <div
                        key={`${item.splitName}-${item.exerciseName}`}
                        className={`rounded-xl border p-3.5 space-y-1.5 ${style.box}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-white truncate">
                              {item.exerciseName}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {item.splitName} · {item.muscleGroup}
                              {item.deltaNote ? ` · ${item.deltaNote}` : ''}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${style.badge}`}
                          >
                            {item.badgeLabel}
                          </span>
                        </div>

                        <div className={`text-xs font-bold tabular-nums ${style.text}`}>
                          {item.headline}
                          {item.lastSession && (
                            <span className="text-slate-400 font-normal">
                              {' '}· Último: {formatKg(item.lastSession.topWeight)} kg ({item.lastSession.repsList.join('/')})
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 leading-snug">{item.reason}</p>
                      </div>
                    );
                  })}
              </div>
            )}
          </section>

          {/* Análise por Divisão */}
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-bold text-white">Evolução por divisão</h2>
            </div>

            {coachInsights.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                Registre treinos para receber análises por divisão.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {coachInsights.map((item) => {
                  const isDrop = item.deltaPct !== null && item.deltaPct < -3;
                  const isUp = item.deltaPct !== null && item.deltaPct > 3;
                  const isEditing = editingReasonId === item.latest.id;

                  return (
                    <div
                      key={item.splitName}
                      className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold text-white">{item.splitName}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-bold shrink-0 ${getDemandBadgeClass(
                              item.latestMetrics.demand.level
                            )}`}
                          >
                            {item.latestMetrics.demand.level} ({item.latestMetrics.demand.score})
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1 tabular-nums">
                          {formatDateBR(item.latest.date)} · {item.latestMetrics.completedSets} séries ·{' '}
                          {item.latestMetrics.totalVolume.toLocaleString('pt-BR')} kg · ~
                          {item.latestMetrics.estimatedCalories} kcal
                        </div>
                      </div>

                      {item.deltaPct !== null ? (
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          {isUp && <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />}
                          {isDrop && <TrendingDown className="w-3.5 h-3.5 text-rose-400" />}
                          <span
                            className={
                              isUp
                                ? 'text-emerald-400'
                                : isDrop
                                ? 'text-rose-400'
                                : 'text-slate-300'
                            }
                          >
                            {item.deltaPct > 0 ? `+${item.deltaPct}%` : `${item.deltaPct}%`} vs
                            anterior
                          </span>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500">Primeira sessão registrada</div>
                      )}

                      {isDrop && !isEditing && (
                        <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-400 truncate">
                            {item.reason ? `Motivo: ${item.reason}` : 'Registrar motivo da queda?'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReasonId(item.latest.id);
                              setReasonDraft(item.reason);
                            }}
                            className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 shrink-0"
                          >
                            {item.reason ? 'Editar' : 'Anotar'}
                          </button>
                        </div>
                      )}

                      {isEditing && (
                        <div className="pt-1 border-t border-slate-800/80 flex gap-1.5">
                          <input
                            type="text"
                            value={reasonDraft}
                            onChange={(e) => setReasonDraft(e.target.value)}
                            placeholder="Ex: Sono ruim, cansaço..."
                            className="flex-1 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onSaveDropReason(item.latest.id, reasonDraft.trim());
                              setEditingReasonId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold"
                          >
                            OK
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Add Exercise Modal */}
      {addExSplitId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Novo exercício</h3>
              <button
                type="button"
                onClick={() => setAddExSplitId(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Nome do exercício..."
              value={newExName}
              onChange={(e) => setNewExName(e.target.value)}
              className="w-full h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-amber-500"
            />
            <input
              type="url"
              placeholder="Link do YouTube (opcional)"
              value={newExVideo}
              onChange={(e) => setNewExVideo(e.target.value)}
              className="w-full h-11 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              disabled={!newExName.trim()}
              onClick={() => {
                onAddExerciseToSplit(addExSplitId, newExName.trim(), newExVideo.trim());
                setAddExSplitId(null);
              }}
              className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-sm font-bold transition-colors"
            >
              Salvar na ficha
            </button>
          </div>
        </div>
      )}

      {/* Pre-Workout Mood Check-In */}
      {preMoodSplit && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Check-in antes do treino</h3>
                <p className="text-xs text-slate-400 mt-0.5">{preMoodSplit.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreMoodSplit(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMoodChoice(m.id)}
                  className={`py-2.5 rounded-xl border text-center transition-colors ${
                    moodChoice === m.id
                      ? 'bg-amber-500/15 border-amber-500/50 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="text-lg leading-none">{m.emoji}</div>
                  <div className="text-[10px] mt-1 truncate px-0.5">{m.label}</div>
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Alguma observação hoje? (opcional)"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />

            <button
              type="button"
              onClick={() => {
                onStartWorkout(preMoodSplit, moodChoice, moodNote.trim());
                setPreMoodSplit(null);
              }}
              className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Começar agora
            </button>
          </div>
        </div>
      )}

      {/* Orientation Modal (GIF / Vídeo / Hipertrofia.org) */}
      {videoModal && (
        <VideoModal
          exerciseName={videoModal.ex.name}
          videoUrl={videoDraft}
          imageUrl={imageDraft}
          onChangeUrl={setVideoDraft}
          onChangeImageUrl={setImageDraft}
          onSave={() => {
            onUpdateExerciseVideo(
              videoModal.splitId,
              videoModal.ex.id,
              videoDraft.trim(),
              imageDraft.trim()
            );
            setVideoModal(null);
          }}
          onClose={() => setVideoModal(null)}
        />
      )}

      {/* Edit Completed Workout Modal */}
      {editingWorkout && (
        <EditWorkoutModal
          workout={editingWorkout}
          currentWeightKg={currentWeightKg}
          onSave={(updated) => {
            onUpdateWorkout(updated);
            setEditingWorkout(null);
          }}
          onClose={() => setEditingWorkout(null)}
        />
      )}
    </div>
  );
}

function EditWorkoutModal({
  workout,
  currentWeightKg,
  onSave,
  onClose,
}: {
  workout: WorkoutRecord;
  currentWeightKg: number;
  onSave: (updated: WorkoutRecord) => void;
  onClose: () => void;
}) {
  const [date, setDate] = useState(workout.date.slice(0, 10));
  const [duration, setDuration] = useState(String(workout.durationMinutes || 45));
  const [notes, setNotes] = useState(workout.notes || '');
  const [exercises, setExercises] = useState(workout.exercises || []);
  const [subExIdx, setSubExIdx] = useState<number | null>(null);
  const [customSubName, setCustomSubName] = useState('');

  const applySubstitute = (exIdx: number, newName: string, newVideoUrl?: string) => {
    const clean = newName.trim();
    if (!clean) return;
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              name: clean,
              substitutedFrom: ex.name,
              videoUrl: newVideoUrl !== undefined ? newVideoUrl : ex.videoUrl,
            }
      )
    );
    setSubExIdx(null);
    setCustomSubName('');
  };

  const updateSet = (
    exIdx: number,
    sIdx: number,
    field: 'weight' | 'reps' | 'type' | 'completed',
    value: string | boolean
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) => (j !== sIdx ? s : { ...s, [field]: value })),
            }
      )
    );
  };

  const addSet = (exIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `${ex.id}-edit-${Date.now()}`,
              type: 'working' as SetType,
              weight: last?.weight || '',
              reps: last?.reps || '10',
              completed: true,
            },
          ],
        };
      })
    );
  };

  const removeSet = (exIdx: number, sIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exIdx ? ex : { ...ex, sets: ex.sets.filter((_, j) => j !== sIdx) }
      )
    );
  };

  const preview = useMemo(() => {
    let completedSets = 0;
    let workingSets = 0;
    let totalVolume = 0;
    exercises.forEach((ex) => {
      ex.sets.forEach((s) => {
        if (s.completed) {
          completedSets++;
          if (s.type === 'working') workingSets++;
          totalVolume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }
      });
    });
    const dur = Math.max(1, Number(duration) || 1);
    const demand = evaluateWorkoutDemand({
      completedSets,
      workingSets,
      durationMinutes: dur,
      totalVolume,
    });
    const estimatedCalories = estimateWorkoutCalories({
      durationMinutes: dur,
      weightKg: currentWeightKg,
      met: demand.met,
      completedSets,
    });
    return { completedSets, workingSets, totalVolume: Math.round(totalVolume), durationMinutes: dur, demand, estimatedCalories };
  }, [exercises, duration, currentWeightKg]);

  const handleSave = () => {
    const isoDate = date ? `${date}T12:00:00.000Z` : workout.date;
    onSave({
      ...workout,
      date: isoDate,
      durationMinutes: preview.durationMinutes,
      notes: notes.trim(),
      exercises,
      completedSets: preview.completedSets,
      workingSets: preview.workingSets,
      totalVolume: preview.totalVolume,
      demand: preview.demand,
      estimatedCalories: preview.estimatedCalories,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Editar treino</h3>
            <p className="text-xs text-slate-400">{workout.splitName}</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Duração (min)</label>
              <input
                type="number"
                min={1}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Anotações</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Observações do treino..."
              className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getDemandBadgeClass(preview.demand.level)}`}>
              {preview.demand.level} ({preview.demand.score}/100)
            </span>
            <span className="text-slate-300">
              {preview.completedSets} séries · {preview.totalVolume.toLocaleString('pt-BR')} kg ·{' '}
              <span className="text-amber-400 font-semibold">~{preview.estimatedCalories} kcal</span>
            </span>
          </div>

          <div className="space-y-3">
            {exercises.map((ex, exIdx) => {
              const isSubOpen = subExIdx === exIdx;
              const subInfo = isSubOpen ? getExerciseSubstitutionInfo(ex.name) : null;
              return (
              <div key={`${ex.id}-${exIdx}`} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">{ex.name}</div>
                    {ex.substitutedFrom && (
                      <div className="text-[10px] text-amber-400/90 mt-0.5">
                        Substituiu: {ex.substitutedFrom}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubExIdx(isSubOpen ? null : exIdx);
                      setCustomSubName('');
                    }}
                    className={`h-7 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors ${
                      isSubOpen
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-500/40'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3" />
                    Substituir
                  </button>
                </div>

                {isSubOpen && subInfo && (
                  <div className="bg-slate-900/90 border border-amber-500/30 rounded-xl p-2.5 space-y-2">
                    <div className="text-[11px] text-amber-300 font-medium">
                      Alternativas para {subInfo.muscleGroup}
                    </div>
                    {subInfo.options.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {subInfo.options.map((opt) => (
                          <button
                            key={opt.name}
                            type="button"
                            onClick={() => applySubstitute(exIdx, opt.name, opt.videoUrl)}
                            className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-amber-500/15 border border-slate-700 hover:border-amber-500/40 text-[11px] text-slate-200 transition-colors"
                          >
                            {opt.name}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={customSubName}
                        onChange={(e) => setCustomSubName(e.target.value)}
                        placeholder="Ou digite outro exercício..."
                        className="flex-1 min-w-0 h-8 bg-slate-950 border border-slate-700 rounded-lg px-2 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        disabled={!customSubName.trim()}
                        onClick={() => applySubstitute(exIdx, customSubName)}
                        className="h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold shrink-0"
                      >
                        Aplicar
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  {ex.sets.map((s, sIdx) => (
                    <div key={`${s.id}-${sIdx}`} className="grid grid-cols-12 gap-1.5 items-center">
                      <select
                        value={s.type}
                        onChange={(e) => updateSet(exIdx, sIdx, 'type', e.target.value)}
                        className="col-span-4 h-8 bg-slate-900 border border-slate-700 rounded-lg px-2 text-[11px] text-slate-200"
                      >
                        <option value="warmup">Aquec.</option>
                        <option value="feeder1">Ajuste 1</option>
                        <option value="feeder2">Ajuste 2</option>
                        <option value="working">Trabalho</option>
                      </select>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="kg"
                        value={s.weight}
                        onChange={(e) => updateSet(exIdx, sIdx, 'weight', e.target.value)}
                        className="col-span-3 h-8 bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs font-mono text-white"
                      />
                      <input
                        type="number"
                        placeholder="reps"
                        value={s.reps}
                        onChange={(e) => updateSet(exIdx, sIdx, 'reps', e.target.value)}
                        className="col-span-2 h-8 bg-slate-900 border border-slate-700 rounded-lg px-2 text-xs font-mono text-white"
                      />
                      <button
                        type="button"
                        onClick={() => updateSet(exIdx, sIdx, 'completed', !s.completed)}
                        aria-label="Marcar série concluída"
                        className={`col-span-2 h-8 rounded-lg border text-[11px] font-bold flex items-center justify-center ${
                          s.completed
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSet(exIdx, sIdx)}
                        aria-label="Remover série"
                        className="col-span-1 h-8 flex items-center justify-center text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => addSet(exIdx)}
                  className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Adicionar série
                </button>
              </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
          >
            Salvar alterações
          </button>
        </div>
      </div>
    </div>
  );
}

function VideoModal({
  exerciseName,
  videoUrl,
  imageUrl,
  onChangeUrl,
  onChangeImageUrl,
  onSave,
  onClose,
}: {
  exerciseName: string;
  videoUrl: string;
  imageUrl: string;
  onChangeUrl: (v: string) => void;
  onChangeImageUrl: (v: string) => void;
  onSave: () => void;
  onClose: () => void;
}) {
  const media = useMemo(() => getExerciseMedia(exerciseName, imageUrl), [exerciseName, imageUrl]);
  const [imgError, setImgError] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showYoutube, setShowYoutube] = useState(false);

  useEffect(() => {
    setImgError(false);
    setFrameIndex(0);
  }, [imageUrl, exerciseName]);

  useEffect(() => {
    if (!isPlaying || media.frames.length < 2 || imgError || showYoutube) return;
    const id = window.setInterval(() => {
      setFrameIndex((i) => (i + 1) % media.frames.length);
    }, 900);
    return () => window.clearInterval(id);
  }, [isPlaying, media.frames.length, imgError, showYoutube]);

  const embed = getYoutubeEmbedUrl(videoUrl);
  const hipertrofiaSearchUrl = `https://www.hipertrofia.org/blog/?s=${encodeURIComponent(exerciseName)}`;
  const activeFrame = media.frames[frameIndex] || media.frames[0];
  const showImage = Boolean(activeFrame) && !imgError && !showYoutube;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white truncate">{exerciseName}</h3>
          <button type="button" onClick={onClose} aria-label="Fechar" className="text-slate-400 hover:text-white shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          {showImage ? (
            <div className="space-y-2">
              <div className="relative w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
                <img
                  src={activeFrame}
                  alt={`Execução de ${exerciseName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full max-h-72 object-contain"
                />
                {media.frames.length >= 2 && (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700 text-[10px] font-medium text-slate-200">
                    {frameIndex === 0 ? 'Início' : 'Contração'}
                  </span>
                )}
              </div>

              {media.frames.length >= 2 && (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setFrameIndex(0);
                      }}
                      className={`h-8 px-2.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        frameIndex === 0
                          ? 'bg-slate-800 border-amber-500/50 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Início
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setFrameIndex(1);
                      }}
                      className={`h-8 px-2.5 rounded-lg text-[11px] font-medium border transition-colors ${
                        frameIndex === 1
                          ? 'bg-slate-800 border-amber-500/50 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Contração
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="h-8 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {isPlaying ? 'Pausar' : 'Animar'}
                  </button>
                </div>
              )}
            </div>
          ) : embed ? (
            <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
              <iframe
                src={embed}
                title={exerciseName}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="aspect-video w-full rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-xs text-slate-500 text-center px-4">
              Cole um link de GIF/imagem ou um vídeo do YouTube abaixo para visualizar a execução.
            </div>
          )}

          {imgError && (
            <p className="text-[11px] text-amber-300">
              Não foi possível carregar a imagem agora. Exibindo o vídeo/link alternativo.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {embed && !imgError && (
              <button
                type="button"
                onClick={() => setShowYoutube((v) => !v)}
                className="flex-1 min-w-[140px] h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Video className="w-3.5 h-3.5 text-sky-400" />
                <span>{showYoutube ? 'Voltar às imagens' : 'Ver vídeo no YouTube'}</span>
              </button>
            )}
            <a
              href={hipertrofiaSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[160px] h-9 rounded-xl bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Guia no Hipertrofia.org</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Substituir por link próprio de GIF / Imagem (opcional)
              </label>
              <input
                type="url"
                placeholder="https://.../exercicio.gif"
                value={imageUrl}
                onChange={(e) => onChangeImageUrl(e.target.value)}
                className="w-full h-9 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Link do YouTube (reserva)</label>
              <input
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={videoUrl}
                onChange={(e) => onChangeUrl(e.target.value)}
                className="w-full h-9 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <button
              type="button"
              onClick={onSave}
              className="w-full h-10 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
            >
              Salvar orientação
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
