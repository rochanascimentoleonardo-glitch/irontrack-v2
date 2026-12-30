import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bell,
  ChevronLeft,
  ChevronRight,
  Droplets,
  RefreshCw,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { WEEKLY_SCHEDULE } from '../data/catalog';
import {
  BodyMetric,
  CardioLog,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
  WorkoutSplit,
} from '../types';
import {
  calcEpley1RM,
  computeWorkoutMetrics,
  getDaysAgoISO,
  getTodayISO,
} from '../utils/metrics';

interface DashboardViewProps {
  splits: WorkoutSplit[];
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  bodyMetrics: BodyMetric[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  isRefreshing?: boolean;
  onRefresh: () => void;
  onStartSplit: (split: WorkoutSplit) => void;
  onGoToTab: (tab: 'workout' | 'cardio' | 'nutrition') => void;
}

export default function DashboardView({
  splits,
  history,
  cardioLogs,
  bodyMetrics,
  nutritionLogs,
  nutritionGoals,
  waterByDate,
  isRefreshing = false,
  onRefresh,
  onStartSplit,
  onGoToTab,
}: DashboardViewProps) {
  const calendarDate = useMemo(() => new Date(), []);
  const scheduleScrollRef = useRef<HTMLDivElement | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const container = scheduleScrollRef.current;
    if (!container) return;
    const todayEl = container.querySelector<HTMLButtonElement>('[data-today="true"]');
    if (todayEl && container.scrollWidth > container.clientWidth) {
      todayEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, []);

  const scrollSchedule = (dir: -1 | 1) => {
    scheduleScrollRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  const sortedBody = useMemo(
    () => [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date)),
    [bodyMetrics]
  );
  const hasWeight = sortedBody.length > 0;
  const latestWeight = hasWeight ? sortedBody[sortedBody.length - 1].weight : 75;
  const prevWeight = sortedBody.length >= 2 ? sortedBody[sortedBody.length - 2].weight : latestWeight;
  const weightDelta = Number((latestWeight - prevWeight).toFixed(1));

  const sevenDaysAgo = getDaysAgoISO(6);
  const recentCardio = useMemo(
    () => cardioLogs.filter((c) => c.date.slice(0, 10) >= sevenDaysAgo),
    [cardioLogs, sevenDaysAgo]
  );
  const cardioMin7d = recentCardio.reduce((acc, c) => acc + (Number(c.duration) || 0), 0);
  const cardioKcal7d = recentCardio.reduce((acc, c) => acc + (Number(c.calories) || 0), 0);

  const recentWorkouts = useMemo(
    () => history.filter((h) => h.date.slice(0, 10) >= sevenDaysAgo),
    [history, sevenDaysAgo]
  );
  const weeklyVolume = recentWorkouts.reduce((acc, h) => acc + (Number(h.totalVolume) || 0), 0);
  const weeklyWorkoutKcal = recentWorkouts.reduce(
    (acc, h) => acc + computeWorkoutMetrics(h, latestWeight).estimatedCalories,
    0
  );

  const highest1RM = useMemo(() => {
    let best = { value: 0, exercise: '--' };
    history.forEach((h) => {
      h.exercises.forEach((ex) => {
        ex.sets.forEach((s) => {
          if (!s.completed) return;
          const rm = calcEpley1RM(Number(s.weight), Number(s.reps));
          if (rm > best.value) {
            best = { value: rm, exercise: ex.name };
          }
        });
      });
    });
    return best;
  }, [history]);

  // Monthly calendar
  const calendarData = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const trainedMap = new Map<string, WorkoutRecord[]>();
    history.forEach((h) => {
      const key = h.date.slice(0, 10);
      const list = trainedMap.get(key) || [];
      list.push(h);
      trainedMap.set(key, list);
    });

    const cells: Array<{ day: number | null; iso: string | null; count: number; level: string | null }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push({ day: null, iso: null, count: 0, level: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const list = trainedMap.get(iso) || [];
      const firstDemand = list[0]
        ? list[0].demand?.level || computeWorkoutMetrics(list[0], latestWeight).demand.level
        : null;
      cells.push({ day: d, iso, count: list.length, level: firstDemand });
    }
    return cells;
  }, [calendarDate, history, latestWeight]);

  const todayISO = getTodayISO();
  const todayDayIndex = new Date().getDay();
  const monthLabel = calendarDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const weekTrainedByDay = useMemo(() => {
    const now = new Date();
    const offsetToMonday = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offsetToMonday);
    const byDayIndex = new Map<number, WorkoutRecord[]>();

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const matched = history.filter((h) => h.date.slice(0, 10) === iso);
      if (matched.length > 0) {
        byDayIndex.set(d.getDay(), matched);
      }
    }
    return byDayIndex;
  }, [history]);

  const todayLogs = nutritionLogs.filter((n) => n.date.slice(0, 10) === todayISO);
  const kcalToday = todayLogs.reduce((acc, n) => acc + (Number(n.kcal) || 0), 0);
  const proteinToday = todayLogs.reduce((acc, n) => acc + (Number(n.protein) || 0), 0);
  const carbsToday = todayLogs.reduce((acc, n) => acc + (Number(n.carbs) || 0), 0);
  const fatToday = todayLogs.reduce((acc, n) => acc + (Number(n.fat) || 0), 0);
  const dietAdherencePct = Math.round(
    ((Math.min(1, kcalToday / Math.max(1, nutritionGoals.calories)) +
      Math.min(1, proteinToday / Math.max(1, nutritionGoals.protein)) +
      Math.min(1, carbsToday / Math.max(1, nutritionGoals.carbs)) +
      Math.min(1, fatToday / Math.max(1, nutritionGoals.fat))) /
      4) *
      100
  );

  const waterToday = waterByDate[todayISO] || 0;
  const waterPct = Math.min(100, Math.round((waterToday / Math.max(1, nutritionGoals.waterMl)) * 100));

  const size = 84;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const renderRing = (pct: number, strokeColor: string, textColor: string) => {
    const offset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;
    return (
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#1e293b" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-mono text-lg font-bold tabular-nums ${textColor}`}>{pct}%</span>
        </div>
      </div>
    );
  };

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; actionLabel?: string; onAction?: () => void }> = [];

    const todaySlot = WEEKLY_SCHEDULE.find((s) => s.dayIndex === todayDayIndex);
    const todaySplit = todaySlot?.splitId ? splits.find((s) => s.id === todaySlot.splitId) : null;
    const trainedToday = history.some((h) => h.date.slice(0, 10) === todayISO);
    if (todaySplit && !trainedToday) {
      items.push({
        id: 'workout-today',
        title: `Treino de hoje: ${todaySplit.name}`,
        detail: `${todaySplit.exercises.length} exercícios na ficha.`,
        actionLabel: 'Iniciar',
        onAction: () => {
          setShowNotifications(false);
          onStartSplit(todaySplit);
        },
      });
    }

    if (waterPct < 80) {
      const remaining = Math.max(0, nutritionGoals.waterMl - waterToday);
      items.push({
        id: 'water',
        title: 'Hidratação pendente',
        detail: `Faltam ${remaining} ml para sua meta diária.`,
        actionLabel: 'Registrar',
        onAction: () => {
          setShowNotifications(false);
          onGoToTab('nutrition');
        },
      });
    }

    if (kcalToday < nutritionGoals.calories * 0.8) {
      const remaining = Math.max(0, Math.round(nutritionGoals.calories - kcalToday));
      items.push({
        id: 'diet',
        title: 'Meta da dieta em aberto',
        detail: `Faltam ~${remaining} kcal hoje.`,
        actionLabel: 'Abrir dieta',
        onAction: () => {
          setShowNotifications(false);
          onGoToTab('nutrition');
        },
      });
    }

    if (recentCardio.length === 0) {
      items.push({
        id: 'cardio',
        title: 'Sem cardio nos últimos 7 dias',
        detail: 'Que tal registrar uma sessão leve?',
        actionLabel: 'Registrar',
        onAction: () => {
          setShowNotifications(false);
          onGoToTab('cardio');
        },
      });
    }

    const lastBodyDate = sortedBody.length ? sortedBody[sortedBody.length - 1].date.slice(0, 10) : null;
    if (!lastBodyDate || lastBodyDate < getDaysAgoISO(7)) {
      items.push({
        id: 'body',
        title: !lastBodyDate ? 'Registre sua primeira pesagem' : 'Pesagem desatualizada',
        detail: !lastBodyDate
          ? 'Ajuda a calcular o gasto calórico com precisão.'
          : 'Última avaliação corporal há mais de 7 dias.',
        actionLabel: 'Atualizar',
        onAction: () => {
          setShowNotifications(false);
          onGoToTab('nutrition');
        },
      });
    }

    return items;
  }, [
    todayDayIndex,
    splits,
    history,
    todayISO,
    waterPct,
    waterToday,
    nutritionGoals.waterMl,
    nutritionGoals.calories,
    kcalToday,
    recentCardio.length,
    sortedBody,
    onStartSplit,
    onGoToTab,
  ]);

  return (
    <div className="space-y-4">
      <div className="relative flex items-center justify-between gap-3 pb-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight truncate">
          Painel de Performance
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Atualizar dados"
            title="Atualizar dados da nuvem"
            className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowNotifications((v) => !v)}
            aria-label="Notificações"
            title="Notificações"
            className={`relative w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
              showNotifications
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-400" />
            )}
          </button>
        </div>

        {showNotifications && (
          <div className="absolute right-0 top-12 z-30 w-80 max-w-[calc(100vw-2rem)] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Notificações</h3>
              <button
                type="button"
                onClick={() => setShowNotifications(false)}
                aria-label="Fechar notificações"
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">Tudo em dia hoje!</p>
            ) : (
              <div className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n.id} className="py-2.5 flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{n.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{n.detail}</div>
                    </div>
                    {n.actionLabel && n.onAction && (
                      <button
                        type="button"
                        onClick={n.onAction}
                        className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 shrink-0 whitespace-nowrap"
                      >
                        {n.actionLabel}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-slate-400">Peso atual</div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums font-mono">
            <span className="text-2xl sm:text-3xl font-bold text-white">
              {hasWeight ? latestWeight.toFixed(1) : '--'}
            </span>
            {hasWeight && <span className="text-xs text-slate-400">kg</span>}
          </div>
          <div className="mt-2 text-xs text-slate-400 tabular-nums">
            {!hasWeight
              ? 'Nenhuma pesagem registrada'
              : sortedBody.length >= 2
                ? `${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg desde última pesagem`
                : 'Primeira pesagem registrada'}
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-slate-400">Cardio (7 dias)</div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums font-mono">
            <span className="text-2xl sm:text-3xl font-bold text-white">{cardioMin7d}</span>
            <span className="text-xs text-slate-400">min</span>
          </div>
          <div className="mt-2 text-xs text-sky-400 tabular-nums">
            {cardioKcal7d} kcal · {recentCardio.length} sessões
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-slate-400">Volume e gasto (7 dias)</div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums font-mono">
            <span className="text-2xl sm:text-3xl font-bold text-white">
              {weeklyVolume.toLocaleString('pt-BR')}
            </span>
            <span className="text-xs text-slate-400">kg</span>
          </div>
          <div className="mt-2 text-xs text-amber-400 tabular-nums">
            ~{weeklyWorkoutKcal} kcal · {recentWorkouts.length} treinos
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
          <div className="text-xs text-slate-400">Maior 1RM estimado</div>
          <div className="mt-2 flex items-baseline gap-1.5 tabular-nums font-mono">
            <span className="text-2xl sm:text-3xl font-bold text-white">{highest1RM.value}</span>
            <span className="text-xs text-slate-400">kg</span>
          </div>
          <div className="mt-2 text-xs text-slate-400 truncate" title={highest1RM.exercise}>
            {highest1RM.exercise}
          </div>
        </div>
      </div>

      {/* Dieta & Água lado a lado */}
      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onGoToTab('nutrition')}
          className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800/90 hover:border-emerald-500/40 rounded-2xl p-4 transition-colors flex flex-col items-center justify-center gap-2.5 text-center"
        >
          {renderRing(dietAdherencePct, '#10b981', 'text-emerald-400')}
          <div className="space-y-0.5">
            <div className="text-sm font-bold text-white inline-flex items-center gap-1.5">
              <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Dieta</span>
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums font-mono">
              {Math.round(kcalToday)}/{nutritionGoals.calories} kcal
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onGoToTab('nutrition')}
          className="bg-slate-900/90 hover:bg-slate-900 border border-slate-800/90 hover:border-sky-500/40 rounded-2xl p-4 transition-colors flex flex-col items-center justify-center gap-2.5 text-center"
        >
          {renderRing(waterPct, '#38bdf8', 'text-sky-400')}
          <div className="space-y-0.5">
            <div className="text-sm font-bold text-white inline-flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Água</span>
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums font-mono">
              {waterToday}/{nutritionGoals.waterMl} ml
            </div>
          </div>
        </button>
      </div>

      {/* Agenda Semanal (Carrossel horizontal) */}
      <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-bold text-white">Agenda semanal</h2>
          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              aria-label="Dias anteriores"
              onClick={() => scrollSchedule(-1)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Próximos dias"
              onClick={() => scrollSchedule(1)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <span className="hidden lg:inline text-xs text-slate-400">
            Toque em um dia para abrir a ficha
          </span>
        </div>

        <div
          ref={scheduleScrollRef}
          className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar lg:grid lg:grid-cols-7 lg:overflow-visible"
        >
          {WEEKLY_SCHEDULE.map((slot) => {
            const isToday = slot.dayIndex === todayDayIndex;
            const split = slot.splitId ? splits.find((s) => s.id === slot.splitId) : null;
            const dayWorkouts = weekTrainedByDay.get(slot.dayIndex) || [];
            const trained = dayWorkouts.length > 0;
            return (
              <button
                key={slot.label}
                type="button"
                data-today={isToday ? 'true' : undefined}
                disabled={!split}
                onClick={() => split && onStartSplit(split)}
                title={
                  trained
                    ? `${dayWorkouts.length} treino(s) realizado(s): ${dayWorkouts.map((w) => w.splitName).join(', ')}`
                    : undefined
                }
                className={`relative min-w-[130px] lg:min-w-0 shrink-0 snap-start text-left rounded-xl p-3 border transition-colors ${
                  trained
                    ? isToday
                      ? 'bg-emerald-500/15 border-emerald-400/60 ring-1 ring-amber-400/50'
                      : 'bg-emerald-500/10 border-emerald-500/40 hover:border-emerald-400/60'
                    : isToday
                      ? 'bg-amber-500/12 border-amber-500/40'
                      : split
                        ? 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                        : 'bg-slate-950/30 border-slate-800/60 opacity-70 cursor-default'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-medium">
                  <span
                    className={
                      trained
                        ? 'text-emerald-300'
                        : isToday
                          ? 'text-amber-300'
                          : 'text-slate-400'
                    }
                  >
                    {slot.short}
                    {isToday ? ' · Hoje' : ''}
                  </span>
                  {trained && (
                    <span
                      className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 flex items-center justify-center shrink-0"
                      aria-label="Treino realizado"
                    >
                      <Award className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm font-bold text-white truncate">{slot.title}</div>
                <div
                  className={`text-[11px] mt-0.5 truncate ${
                    trained ? 'text-emerald-300 font-medium' : 'text-slate-500'
                  }`}
                >
                  {trained
                    ? dayWorkouts.length > 1
                      ? `${dayWorkouts.length} treinos feitos`
                      : 'Treino concluído'
                    : split
                      ? `${split.exercises.length} exercícios`
                      : 'Recuperação'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Calendário Mensal */}
      <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
        <h2 className="text-base font-bold text-white capitalize">{monthLabel}</h2>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500">
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((l, idx) => (
            <div key={idx} className="py-1">
              {l}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 max-w-md sm:max-w-full">
          {calendarData.map((cell, idx) => {
            if (!cell.day) return <div key={`e-${idx}`} />;
            const isToday = cell.iso === todayISO;
            const trained = cell.count > 0;
            const colorClass = trained
              ? cell.level === 'Pesado'
                ? 'bg-rose-500/20 text-rose-200 border-rose-500/40'
                : cell.level === 'Moderado'
                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
                  : 'bg-sky-500/20 text-sky-200 border-sky-500/40'
              : isToday
                ? 'bg-slate-800 text-white border-amber-400/60'
                : 'bg-slate-950/50 text-slate-400 border-slate-800/70';

            return (
              <div
                key={cell.iso}
                title={trained ? `${cell.count} treino(s) · ${cell.level}` : undefined}
                className={`relative h-10 sm:h-11 rounded-lg border flex items-center justify-center text-xs font-medium tabular-nums ${colorClass}`}
              >
                <span>{cell.day}</span>
                {trained && (
                  <span
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-950 border border-amber-400/70 text-amber-300 flex items-center justify-center shadow-sm"
                    aria-hidden="true"
                  >
                    <Award className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-4 text-[11px]">
          <span className="inline-flex items-center gap-1 text-sky-300">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            Leve
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Moderado
          </span>
          <span className="inline-flex items-center gap-1 text-rose-300">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            Pesado
          </span>
        </div>
      </section>
    </div>
  );
}
