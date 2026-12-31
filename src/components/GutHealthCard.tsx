import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Info,
  MessageSquareText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BodyMetric,
  CardioLog,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
} from '../types';
import { analyzeDailyGutHealth, GutTone } from '../utils/gutHealth';
import { formatDateBR, getTodayISO } from '../utils/metrics';

interface GutHealthCardProps {
  selectedDate: string;
  onChangeDate: (date: string) => void;
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  bodyMetrics: BodyMetric[];
  gutNotesByDate: Record<string, string>;
  currentWeightKg: number;
  onUpdateGutNote: (date: string, note: string) => void;
}

const toneRingHex: Record<GutTone, string> = {
  emerald: '#10b981',
  sky: '#38bdf8',
  amber: '#f59e0b',
  rose: '#f43f5e',
};

const toneTextClass: Record<GutTone, string> = {
  emerald: 'text-emerald-400',
  sky: 'text-sky-400',
  amber: 'text-amber-400',
  rose: 'text-rose-400',
};

const toneBarClass: Record<GutTone, string> = {
  emerald: 'bg-emerald-500',
  sky: 'bg-sky-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
};

const toneBadgeClass: Record<GutTone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  sky: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
};

export default function GutHealthCard({
  selectedDate,
  onChangeDate,
  nutritionLogs,
  nutritionGoals,
  waterByDate,
  history,
  cardioLogs,
  bodyMetrics,
  gutNotesByDate,
  currentWeightKg,
  onUpdateGutNote,
}: GutHealthCardProps) {
  const savedNote = gutNotesByDate[selectedDate] || '';
  const [noteDraft, setNoteDraft] = useState(savedNote);

  useEffect(() => {
    setNoteDraft(savedNote);
  }, [selectedDate, savedNote]);

  const analysis = useMemo(
    () =>
      analyzeDailyGutHealth({
        date: selectedDate,
        nutritionLogs,
        nutritionGoals,
        waterByDate,
        history,
        cardioLogs,
        bodyMetrics,
        gutNotesByDate,
        currentWeightKg,
      }),
    [
      selectedDate,
      nutritionLogs,
      nutritionGoals,
      waterByDate,
      history,
      cardioLogs,
      bodyMetrics,
      gutNotesByDate,
      currentWeightKg,
    ]
  );

  const isDirty = noteDraft.trim() !== savedNote.trim();
  const todayISO = getTodayISO();

  // Score ring geometry
  const size = 84;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = analysis.hasData ? analysis.score : 0;
  const offset = circumference - (Math.min(100, Math.max(0, pct)) / 100) * circumference;

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateGutNote(selectedDate, noteDraft);
  };

  return (
    <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-5 h-5 text-emerald-400 shrink-0" />
          <h2 className="text-base font-bold text-white truncate">
            Saúde intestinal · Insight diário
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {selectedDate !== todayISO && (
            <button
              type="button"
              onClick={() => onChangeDate(todayISO)}
              className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
            >
              Hoje
            </button>
          )}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onChangeDate(e.target.value)}
            aria-label="Data da análise intestinal"
            className="h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
          />
        </div>
      </div>

      {/* Main Forecast */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
        <div className="relative shrink-0 self-start sm:self-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#1e293b" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={analysis.hasData ? toneRingHex[analysis.tone] : '#334155'}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-mono text-xl font-bold tabular-nums leading-none ${
                analysis.hasData ? toneTextClass[analysis.tone] : 'text-slate-500'
              }`}
            >
              {analysis.hasData ? analysis.score : '--'}
            </span>
            <span className="text-[10px] text-slate-500 mt-0.5">/100</span>
          </div>
        </div>

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${toneBadgeClass[analysis.tone]}`}>
              {analysis.status}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {formatDateBR(selectedDate)}
            </span>
          </div>
          <div className="text-sm sm:text-base font-bold text-white">
            {analysis.predictionTitle}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {analysis.predictionDetail}
          </p>
          {analysis.hasData && (
            <div className="pt-1 text-xs text-slate-400">
              <span className="font-semibold text-slate-200">Efeito esperado: </span>
              <span>{analysis.expectedEffect}</span>
            </div>
          )}
        </div>
      </div>

      {/* 5 Pillars */}
      {analysis.hasData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {analysis.pillars.map((pillar) => (
            <div
              key={pillar.id}
              className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-3 space-y-2"
            >
              <div className="text-[11px] text-slate-400 truncate">{pillar.label}</div>
              <div className="flex items-baseline justify-between gap-1 tabular-nums">
                <span className={`font-mono text-sm font-bold ${toneTextClass[pillar.tone]}`}>
                  {pillar.valueLabel}
                </span>
                <span className="text-[10px] text-slate-500">{pillar.score}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${toneBarClass[pillar.tone]}`}
                  style={{ width: `${pillar.score}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-500 truncate">{pillar.targetLabel}</div>
            </div>
          ))}
        </div>
      )}

      {/* 7-day trend */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">Tendência dos últimos 7 dias</span>
          <span className="text-[11px] text-slate-500">Toque em um dia para ver o detalhe</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {analysis.trend.map((pt) => {
            const isSelected = pt.date === selectedDate;
            const barTone: GutTone =
              pt.score === null
                ? 'sky'
                : pt.score >= 80
                  ? 'emerald'
                  : pt.score >= 62
                    ? 'sky'
                    : pt.score >= 42
                      ? 'amber'
                      : 'rose';
            const heightPct = pt.score === null ? 8 : Math.max(16, pt.score);
            return (
              <button
                key={pt.date}
                type="button"
                onClick={() => onChangeDate(pt.date)}
                title={`${formatDateBR(pt.date)}: ${pt.score === null ? 'Sem dados' : `${pt.score}/100 (${pt.status})`}`}
                className={`flex flex-col items-center gap-1.5 p-1.5 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-slate-800/80 border-amber-500/50'
                    : 'bg-slate-950/40 border-slate-800/70 hover:border-slate-700'
                }`}
              >
                <div className="relative w-full h-14 flex items-end justify-center">
                  <div
                    className={`w-4 sm:w-5 rounded-t-md transition-all ${
                      pt.score === null ? 'bg-slate-800' : toneBarClass[barTone]
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  {pt.hasObservation && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-amber-300 absolute top-0 right-1"
                      title="Possui observação"
                    />
                  )}
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-200 tabular-nums">
                  {pt.score === null ? '--' : pt.score}
                </span>
                <span className={`text-[10px] ${isSelected ? 'text-amber-300 font-semibold' : 'text-slate-500'}`}>
                  {pt.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily insights */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Insights para {formatDateBR(selectedDate)}</span>
        </div>
        <div className="space-y-2">
          {analysis.insights.map((ins, idx) => {
            const Icon =
              ins.tone === 'positive'
                ? CheckCircle2
                : ins.tone === 'alert' || ins.tone === 'warning'
                  ? AlertCircle
                  : Info;
            const iconColor =
              ins.tone === 'positive'
                ? 'text-emerald-400'
                : ins.tone === 'alert'
                  ? 'text-rose-400'
                  : ins.tone === 'warning'
                    ? 'text-amber-400'
                    : 'text-sky-400';
            const boxClass =
              ins.tone === 'positive'
                ? 'bg-emerald-500/8 border-emerald-500/20'
                : ins.tone === 'alert'
                  ? 'bg-rose-500/10 border-rose-500/25'
                  : ins.tone === 'warning'
                    ? 'bg-amber-500/8 border-amber-500/20'
                    : 'bg-slate-950/60 border-slate-800/80';

            return (
              <div
                key={idx}
                className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs text-slate-200 leading-relaxed ${boxClass}`}
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                <span>{ins.text}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional free-text observation */}
      <form
        onSubmit={handleSaveNote}
        className="pt-3 border-t border-slate-800/80 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="gut-observation-input"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-300"
          >
            <MessageSquareText className="w-3.5 h-3.5 text-sky-400" />
            <span>Observação do dia (opcional)</span>
          </label>
          {analysis.observationTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {analysis.observationTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-medium text-amber-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <textarea
          id="gut-observation-input"
          rows={2}
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          placeholder="Ex.: acordei estufado, intestino preso, comi fora, tomei muito café, dormi mal, tudo normal..."
          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500 resize-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500">
            Qualquer anotação salva entra imediatamente na previsão e nos insights do dia.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {savedNote && (
              <button
                type="button"
                onClick={() => {
                  setNoteDraft('');
                  onUpdateGutNote(selectedDate, '');
                }}
                className="h-8 px-2.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-xs inline-flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar
              </button>
            )}
            <button
              type="submit"
              disabled={!isDirty}
              className="h-8 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold transition-colors"
            >
              Salvar observação
            </button>
          </div>
        </div>
      </form>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Estimativa educativa baseada nos dados registrados (fibras, água, macros, diversidade, movimento e observações). Não substitui avaliação médica.
      </p>
    </section>
  );
}
