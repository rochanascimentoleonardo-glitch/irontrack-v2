import { useEffect, useMemo, useState } from 'react';
import {
  CardioLog,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
  WorkoutSplit,
} from '../types';
import { formatDateBR } from '../utils/metrics';
import {
  computeBodyRecovery,
  MuscleId,
  MuscleRecoveryItem,
  RecoveryTone,
} from '../utils/recovery';

interface BodyRecoveryMapProps {
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  currentWeightKg: number;
  todaySplit?: WorkoutSplit | null;
  onStartTodaySplit?: () => void;
}

type ViewMode = 'recovery' | 'stimulus';

const TONE_HEX: Record<RecoveryTone, string> = {
  emerald: '#10b981',
  sky: '#38bdf8',
  amber: '#f59e0b',
  rose: '#f43f5e',
  slate: '#334155',
};

const TONE_TEXT: Record<RecoveryTone, string> = {
  emerald: 'text-emerald-400',
  sky: 'text-sky-400',
  amber: 'text-amber-400',
  rose: 'text-rose-400',
  slate: 'text-slate-400',
};

const TONE_BAR: Record<RecoveryTone, string> = {
  emerald: 'bg-emerald-500',
  sky: 'bg-sky-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  slate: 'bg-slate-600',
};

export default function BodyRecoveryMap({
  history,
  cardioLogs,
  nutritionLogs,
  nutritionGoals,
  waterByDate,
  currentWeightKg,
  todaySplit,
  onStartTodaySplit,
}: BodyRecoveryMapProps) {
  const [mode, setMode] = useState<ViewMode>('recovery');

  const report = useMemo(
    () =>
      computeBodyRecovery({
        history,
        cardioLogs,
        nutritionLogs,
        nutritionGoals,
        waterByDate,
        currentWeightKg,
        todaySplit,
      }),
    [history, cardioLogs, nutritionLogs, nutritionGoals, waterByDate, currentWeightKg, todaySplit]
  );

  const defaultSelectedId: MuscleId = useMemo(() => {
    if (report.needsRestMuscles.length > 0) return report.needsRestMuscles[0].id;
    if (report.mostUsedMuscles.length > 0) return report.mostUsedMuscles[0].id;
    return 'chest';
  }, [report.needsRestMuscles, report.mostUsedMuscles]);

  const [selectedId, setSelectedId] = useState<MuscleId>(defaultSelectedId);
  const [hoveredId, setHoveredId] = useState<MuscleId | null>(null);

  useEffect(() => {
    // Keep selection valid if muscle data transitions from empty to populated
    if (!history.length) return;
    if (report.muscles[selectedId]?.status === 'idle' && defaultSelectedId !== selectedId) {
      setSelectedId(defaultSelectedId);
    }
  }, [history.length, defaultSelectedId, report.muscles, selectedId]);

  const activeId = hoveredId || selectedId;
  const activeMuscle: MuscleRecoveryItem = report.muscles[activeId];

  const maxStimulus = useMemo(
    () => Math.max(4, ...report.muscleList.map((m) => m.stimulusSets7d)),
    [report.muscleList]
  );

  const getMuscleStyle = (id: MuscleId) => {
    const m = report.muscles[id];
    const isSelected = selectedId === id;
    const isHovered = hoveredId === id;

    let fill = '#1e293b';
    let fillOpacity = 0.72;
    let stroke = '#334155';

    if (mode === 'recovery') {
      if (m.status === 'ready') {
        fill = '#10b981';
        fillOpacity = 0.48 + (m.recoveryPct - 80) * 0.015;
        stroke = '#34d399';
      } else if (m.status === 'recovering') {
        fill = '#f59e0b';
        fillOpacity = 0.56 + (80 - m.recoveryPct) * 0.008;
        stroke = '#fbbf24';
      } else if (m.status === 'fatigued') {
        fill = '#f43f5e';
        fillOpacity = 0.65 + (50 - m.recoveryPct) * 0.006;
        stroke = '#fb7185';
      }
    } else {
      // Stimulus heatmap (most used in last 7 days)
      if (m.stimulusSets7d > 0) {
        const ratio = Math.min(1, m.stimulusSets7d / maxStimulus);
        if (ratio >= 0.7) {
          fill = '#f43f5e';
          fillOpacity = 0.58 + ratio * 0.28;
          stroke = '#fb7185';
        } else if (ratio >= 0.35) {
          fill = '#f59e0b';
          fillOpacity = 0.52 + ratio * 0.25;
          stroke = '#fbbf24';
        } else {
          fill = '#38bdf8';
          fillOpacity = 0.42 + ratio * 0.25;
          stroke = '#7dd3fc';
        }
      }
    }

    return {
      fill,
      fillOpacity: Math.min(0.95, isHovered || isSelected ? fillOpacity + 0.16 : fillOpacity),
      stroke: isSelected ? '#f8fafc' : isHovered ? '#e2e8f0' : stroke,
      strokeWidth: isSelected ? 1.8 : isHovered ? 1.3 : 0.75,
      className: 'cursor-pointer outline-none transition-[fill,fill-opacity,stroke] duration-150',
    };
  };

  const muscleInteractiveProps = (id: MuscleId) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `${report.muscles[id].label}: ${report.muscles[id].recoveryPct}% recuperado`,
    onClick: () => setSelectedId(id),
    onMouseEnter: () => setHoveredId(id),
    onMouseLeave: () => setHoveredId(null),
    onFocus: () => setHoveredId(id),
    onBlur: () => setHoveredId(null),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSelectedId(id);
      }
    },
  });

  // Ring geometry (matches DashboardView & GutHealthCard)
  const size = 80;
  const strokeW = 7;
  const radius = (size - strokeW) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset =
    circumference - (Math.min(100, Math.max(0, report.overallScore)) / 100) * circumference;

  const rankedList =
    mode === 'recovery'
      ? [...report.muscleList]
          .filter((m) => m.status !== 'idle')
          .sort((a, b) => a.recoveryPct - b.recoveryPct)
          .slice(0, 6)
      : report.mostUsedMuscles.slice(0, 6);

  return (
    <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-5">
      {/* Header row + view toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Recuperação do corpo</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Estímulo e descanso por grupo muscular · últimos 7 dias
          </p>
        </div>

        <div
          className="inline-flex items-center self-start sm:self-auto p-1 rounded-lg bg-slate-950 border border-slate-800"
          role="tablist"
          aria-label="Modo de visualização do mapa corporal"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'recovery'}
            onClick={() => setMode('recovery')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'recovery'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Recuperação
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'stimulus'}
            onClick={() => setMode('stimulus')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              mode === 'stimulus'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mais usados (7d)
          </button>
        </div>
      </div>

      {/* Overall readiness summary (clean hairline-separated strip, no nested card box) */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-800/80">
        <div className="relative shrink-0 self-start sm:self-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#1e293b" strokeWidth={strokeW} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={report.hasWorkoutData ? TONE_HEX[report.tone] : '#334155'}
              strokeWidth={strokeW}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-mono text-xl font-bold tabular-nums leading-none ${
                report.hasWorkoutData ? TONE_TEXT[report.tone] : 'text-slate-400'
              }`}
            >
              {report.hasWorkoutData ? report.overallScore : '--'}
            </span>
            <span className="text-[10px] text-slate-500 mt-0.5">/100</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className={`font-semibold ${TONE_TEXT[report.tone]}`}>
              {report.hasWorkoutData ? report.statusLabel : 'Aguardando treinos'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400 tabular-nums">
              {report.needsRestMuscles.length > 0
                ? `${report.needsRestMuscles.length} grupo(s) em recuperação`
                : report.hasWorkoutData
                  ? 'Nenhum grupo fadigado'
                  : 'Sem histórico recente'}
            </span>
          </div>
          <div className="text-sm sm:text-base font-bold text-white">
            {report.headline}
          </div>
          <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
            {report.detail}
          </p>
          {report.todaySplitNote && (
            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="text-slate-300">{report.todaySplitNote}</span>
              {todaySplit && onStartTodaySplit && (
                <button
                  type="button"
                  onClick={onStartTodaySplit}
                  className="text-amber-400 hover:text-amber-300 font-semibold whitespace-nowrap"
                >
                  Abrir {todaySplit.name}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main grid: Interactive Body Map (Frente / Costas) + Muscle Detail Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Dual Anatomical Body SVG */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full grid grid-cols-2 gap-2 sm:gap-4 max-w-md mx-auto">
            {/* FRONT VIEW */}
            <figure className="flex flex-col items-center">
              <svg
                viewBox="0 0 180 340"
                className="w-full h-auto max-h-[340px] select-none"
                role="img"
                aria-label="Mapa corporal frontal de recuperação muscular"
              >
                {/* Head & Neck base */}
                <ellipse cx="90" cy="27" rx="14" ry="17" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
                <path d="M81 42 L81 55 L99 55 L99 42 Z" fill="#0f172a" stroke="#334155" strokeWidth="1" />

                {/* Base Torso / Pelvis / Limbs silhouette */}
                <path
                  d="M64 56 L116 56 L124 68 L119 116 L115 162 L120 176 L116 184 L64 184 L60 176 L65 162 L61 116 L56 68 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                {/* Arms silhouette */}
                <path
                  d="M57 62 C47 64 41 74 39 90 L33 132 L26 168 L22 184 L32 186 L40 166 L48 130 L56 96 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <path
                  d="M123 62 C133 64 139 74 141 90 L147 132 L154 168 L158 184 L148 186 L140 166 L132 130 L124 96 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                {/* Legs silhouette */}
                <path
                  d="M64 182 L88 182 L86 244 L82 272 L81 312 L84 328 L66 328 L64 310 L62 266 L58 232 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <path
                  d="M92 182 L116 182 L122 232 L118 266 L116 310 L114 328 L96 328 L99 312 L98 272 L94 244 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />

                {/* SHOULDERS (Front Delts) */}
                <g {...muscleInteractiveProps('shoulders')}>
                  <path
                    d="M64 56 C52 57 44 65 42 78 C46 84 55 82 61 74 L64 62 Z"
                    {...getMuscleStyle('shoulders')}
                  />
                  <path
                    d="M116 56 C128 57 136 65 138 78 C134 84 125 82 119 74 L116 62 Z"
                    {...getMuscleStyle('shoulders')}
                  />
                </g>

                {/* CHEST (Pecs) */}
                <g {...muscleInteractiveProps('chest')}>
                  <path
                    d="M65 62 L88 64 L88 94 C77 96 66 92 61 82 C60 74 62 67 65 62 Z"
                    {...getMuscleStyle('chest')}
                  />
                  <path
                    d="M115 62 L92 64 L92 94 C103 96 114 92 119 82 C120 74 118 67 115 62 Z"
                    {...getMuscleStyle('chest')}
                  />
                </g>

                {/* BICEPS */}
                <g {...muscleInteractiveProps('biceps')}>
                  <path
                    d="M42 82 C38 96 37 112 40 123 L48 122 C52 108 53 94 52 82 Z"
                    {...getMuscleStyle('biceps')}
                  />
                  <path
                    d="M138 82 C142 96 143 112 140 123 L132 122 C128 108 127 94 128 82 Z"
                    {...getMuscleStyle('biceps')}
                  />
                </g>

                {/* CORE / ABS */}
                <g {...muscleInteractiveProps('abs')}>
                  <rect x="73" y="99" width="15" height="17" rx="4" {...getMuscleStyle('abs')} />
                  <rect x="92" y="99" width="15" height="17" rx="4" {...getMuscleStyle('abs')} />
                  <rect x="74" y="119" width="14" height="16" rx="4" {...getMuscleStyle('abs')} />
                  <rect x="92" y="119" width="14" height="16" rx="4" {...getMuscleStyle('abs')} />
                  <path
                    d="M75 138 L88 138 L88 159 L79 156 C75 151 74 144 75 138 Z"
                    {...getMuscleStyle('abs')}
                  />
                  <path
                    d="M92 138 L105 138 C106 144 105 151 101 156 L92 159 Z"
                    {...getMuscleStyle('abs')}
                  />
                </g>

                {/* QUADS */}
                <g {...muscleInteractiveProps('quads')}>
                  <path
                    d="M62 184 L84 188 L82 246 L68 248 C61 232 59 208 62 184 Z"
                    {...getMuscleStyle('quads')}
                  />
                  <path
                    d="M118 184 L96 188 L98 246 L112 248 C119 232 121 208 118 184 Z"
                    {...getMuscleStyle('quads')}
                  />
                </g>

                {/* CALVES (Anterior view lower legs) */}
                <g {...muscleInteractiveProps('calves')}>
                  <path
                    d="M64 260 L79 260 C82 276 80 296 76 310 L68 310 C63 295 62 275 64 260 Z"
                    {...getMuscleStyle('calves')}
                  />
                  <path
                    d="M101 260 L116 260 C118 275 117 295 112 310 L104 310 C100 296 98 276 101 260 Z"
                    {...getMuscleStyle('calves')}
                  />
                </g>
              </svg>
              <figcaption className="mt-1.5 text-xs font-medium text-slate-400">
                Frente
              </figcaption>
            </figure>

            {/* BACK VIEW */}
            <figure className="flex flex-col items-center">
              <svg
                viewBox="0 0 180 340"
                className="w-full h-auto max-h-[340px] select-none"
                role="img"
                aria-label="Mapa corporal posterior de recuperação muscular"
              >
                {/* Head & Neck base */}
                <ellipse cx="90" cy="27" rx="14" ry="17" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
                <path d="M81 42 L81 55 L99 55 L99 42 Z" fill="#0f172a" stroke="#334155" strokeWidth="1" />

                {/* Base Torso / Pelvis silhouette */}
                <path
                  d="M64 56 L116 56 L124 68 L119 116 L115 162 L120 176 L116 184 L64 184 L60 176 L65 162 L61 116 L56 68 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                {/* Arms silhouette */}
                <path
                  d="M57 62 C47 64 41 74 39 90 L33 132 L26 168 L22 184 L32 186 L40 166 L48 130 L56 96 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <path
                  d="M123 62 C133 64 139 74 141 90 L147 132 L154 168 L158 184 L148 186 L140 166 L132 130 L124 96 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                {/* Legs silhouette */}
                <path
                  d="M64 182 L88 182 L86 244 L82 272 L81 312 L84 328 L66 328 L64 310 L62 266 L58 232 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <path
                  d="M92 182 L116 182 L122 232 L118 266 L116 310 L114 328 L96 328 L99 312 L98 272 L94 244 Z"
                  fill="#0f172a"
                  stroke="#334155"
                  strokeWidth="1"
                />

                {/* SHOULDERS (Rear Delts) */}
                <g {...muscleInteractiveProps('shoulders')}>
                  <path
                    d="M64 56 C52 57 44 65 42 78 C46 84 55 82 61 74 L64 62 Z"
                    {...getMuscleStyle('shoulders')}
                  />
                  <path
                    d="M116 56 C128 57 136 65 138 78 C134 84 125 82 119 74 L116 62 Z"
                    {...getMuscleStyle('shoulders')}
                  />
                </g>

                {/* BACK (Traps + Lats V-taper) */}
                <g {...muscleInteractiveProps('back')}>
                  <path
                    d="M78 52 L90 48 L102 52 L116 62 L118 88 L108 124 L92 124 L92 78 L88 78 L88 124 L72 124 L62 88 L64 62 Z"
                    {...getMuscleStyle('back')}
                  />
                </g>

                {/* TRICEPS */}
                <g {...muscleInteractiveProps('triceps')}>
                  <path
                    d="M42 82 C38 96 37 112 40 124 L48 122 C52 108 53 94 52 82 Z"
                    {...getMuscleStyle('triceps')}
                  />
                  <path
                    d="M138 82 C142 96 143 112 140 124 L132 122 C128 108 127 94 128 82 Z"
                    {...getMuscleStyle('triceps')}
                  />
                </g>

                {/* LOWER BACK */}
                <g {...muscleInteractiveProps('lowerBack')}>
                  <path
                    d="M73 128 L107 128 L106 154 C99 158 81 158 74 154 Z"
                    {...getMuscleStyle('lowerBack')}
                  />
                </g>

                {/* GLUTES */}
                <g {...muscleInteractiveProps('glutes')}>
                  <path
                    d="M65 160 C72 156 86 158 88 164 L88 188 C78 193 66 189 62 178 C61 170 62 164 65 160 Z"
                    {...getMuscleStyle('glutes')}
                  />
                  <path
                    d="M115 160 C108 156 94 158 92 164 L92 188 C102 193 114 189 118 178 C119 170 118 164 115 160 Z"
                    {...getMuscleStyle('glutes')}
                  />
                </g>

                {/* HAMSTRINGS */}
                <g {...muscleInteractiveProps('hamstrings')}>
                  <path
                    d="M63 194 L86 196 L84 248 L67 248 C61 232 60 212 63 194 Z"
                    {...getMuscleStyle('hamstrings')}
                  />
                  <path
                    d="M117 194 L94 196 L96 248 L113 248 C119 232 120 212 117 194 Z"
                    {...getMuscleStyle('hamstrings')}
                  />
                </g>

                {/* CALVES (Posterior gastrocnemius) */}
                <g {...muscleInteractiveProps('calves')}>
                  <path
                    d="M63 258 C68 254 78 254 81 260 C83 276 80 296 76 311 L68 311 C62 296 60 274 63 258 Z"
                    {...getMuscleStyle('calves')}
                  />
                  <path
                    d="M117 258 C112 254 102 254 99 260 C97 276 100 296 104 311 L112 311 C118 296 120 274 117 258 Z"
                    {...getMuscleStyle('calves')}
                  />
                </g>
              </svg>
              <figcaption className="mt-1.5 text-xs font-medium text-slate-400">
                Costas
              </figcaption>
            </figure>
          </div>

          {/* Explicit text legend (no hue-only state signaling) */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400">
            {mode === 'recovery' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  Pronto (80%+)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                  Recuperando (50–79%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                  Descanso (&lt;50%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-800 border border-slate-600" />
                  Sem estímulo
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
                  Estímulo leve
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                  Moderado
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                  Mais usado
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-800 border border-slate-600" />
                  Sem uso (7d)
                </span>
              </>
            )}
          </div>
        </div>

        {/* Detail Inspector & Ranked List (unboxed hairline layout) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Selected muscle detail */}
          <div className="space-y-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className={`font-semibold ${TONE_TEXT[activeMuscle.tone]}`}>
                    {activeMuscle.statusLabel}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    {activeMuscle.side === 'front'
                      ? 'Frente'
                      : activeMuscle.side === 'back'
                        ? 'Costas'
                        : 'Frente e costas'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mt-0.5 truncate">
                  {activeMuscle.label}
                </h3>
              </div>

              <div className="text-right shrink-0">
                <div className={`font-mono text-2xl font-bold tabular-nums leading-none ${TONE_TEXT[activeMuscle.tone]}`}>
                  {activeMuscle.status === 'idle' ? '--' : `${activeMuscle.recoveryPct}%`}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {activeMuscle.hoursRemaining > 0
                    ? `~${activeMuscle.hoursRemaining}h p/ recuperar`
                    : activeMuscle.status === 'idle'
                      ? 'Sem carga recente'
                      : 'Recuperado'}
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${TONE_BAR[activeMuscle.tone]}`}
                style={{ width: `${activeMuscle.status === 'idle' ? 0 : activeMuscle.recoveryPct}%` }}
              />
            </div>

            {/* Unboxed numeric facts */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div>
                <div className="text-[11px] text-slate-500">Estímulo (7d)</div>
                <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                  {activeMuscle.stimulusSets7d.toFixed(1).replace('.', ',')}
                </div>
                <div className="text-[10px] text-slate-500">séries equiv.</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Volume (7d)</div>
                <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                  {activeMuscle.volume7d.toLocaleString('pt-BR')}
                </div>
                <div className="text-[10px] text-slate-500">kg ponderado</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Último treino</div>
                <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                  {activeMuscle.hoursSinceLast === null
                    ? '--'
                    : activeMuscle.hoursSinceLast < 24
                      ? `${activeMuscle.hoursSinceLast}h`
                      : `${Math.round(activeMuscle.hoursSinceLast / 24)}d`}
                </div>
                <div className="text-[10px] text-slate-500">
                  {activeMuscle.lastDate ? formatDateBR(activeMuscle.lastDate).slice(0, 5) : 'nenhum'}
                </div>
              </div>
            </div>

            {/* Exercises contributing to this muscle */}
            {activeMuscle.recentExercises.length > 0 ? (
              <div className="pt-2 space-y-1.5">
                <div className="text-[11px] font-medium text-slate-400">
                  Exercícios que mais ativaram (7d)
                </div>
                <div className="divide-y divide-slate-800/60">
                  {activeMuscle.recentExercises.map((ex) => (
                    <div
                      key={ex.name}
                      className="py-1.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-200 truncate">{ex.name}</span>
                      <span className="text-[11px] text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                        {ex.sets.toFixed(1).replace('.', ',')} · {ex.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 pt-1">
                Nenhum exercício ativou {activeMuscle.label.toLowerCase()} nos últimos 7 dias.
              </p>
            )}
          </div>

          {/* Interactive Ranked List */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">
              {mode === 'recovery' ? 'Prioridade de descanso' : 'Grupos mais exigidos (7d)'}
            </div>
            {rankedList.length === 0 ? (
              <p className="text-xs text-slate-500">
                Conclua um treino para visualizar o ranking de estímulo e recuperação por músculo.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/60">
                {rankedList.map((m) => {
                  const isSel = selectedId === m.id;
                  const metricText =
                    mode === 'recovery'
                      ? `${m.recoveryPct}%`
                      : `${m.stimulusSets7d.toFixed(1).replace('.', ',')} sér.`;
                  const barPct =
                    mode === 'recovery'
                      ? m.recoveryPct
                      : Math.min(100, Math.round((m.stimulusSets7d / maxStimulus) * 100));
                  const barTone: RecoveryTone =
                    mode === 'recovery'
                      ? m.tone
                      : barPct >= 70
                        ? 'rose'
                        : barPct >= 35
                          ? 'amber'
                          : 'sky';

                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      className={`w-full py-2 px-2 -mx-2 rounded-lg text-left transition-colors flex items-center gap-3 ${
                        isSel ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <span className="text-xs font-medium text-slate-200 w-32 truncate shrink-0">
                        {m.label}
                      </span>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${TONE_BAR[barTone]}`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                      <span
                        className={`font-mono text-xs font-bold tabular-nums w-14 text-right shrink-0 ${TONE_TEXT[barTone]}`}
                      >
                        {metricText}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5 Systemic Pillars */}
      <div className="pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-4 gap-y-3">
        {report.pillars.map((pillar) => (
          <div key={pillar.id} className="space-y-1">
            <div className="text-[11px] text-slate-400 truncate">{pillar.label}</div>
            <div className="flex items-baseline justify-between gap-2 tabular-nums">
              <span className={`font-mono text-sm font-bold ${TONE_TEXT[pillar.tone]}`}>
                {pillar.valueLabel}
              </span>
              <span className="text-[10px] text-slate-500">{pillar.score}%</span>
            </div>
            <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${TONE_BAR[pillar.tone]}`}
                style={{ width: `${pillar.score}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-500 truncate">{pillar.targetLabel}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
