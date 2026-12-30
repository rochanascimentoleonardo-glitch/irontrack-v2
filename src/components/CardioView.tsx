import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Flame, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CARDIO_METS } from '../data/catalog';
import { CardioLog, CardioType } from '../types';
import {
  estimateCardioCalories,
  formatDateBR,
  getDaysAgoISO,
  getTodayISO,
} from '../utils/metrics';

interface CardioViewProps {
  cardioLogs: CardioLog[];
  currentWeightKg: number;
  onAdd: (entry: Omit<CardioLog, 'id'>) => void;
  onUpdate: (entry: CardioLog) => void;
  onDelete: (id: string) => void;
}

const CARDIO_TYPES = Object.keys(CARDIO_METS) as CardioType[];

export default function CardioView({
  cardioLogs,
  currentWeightKg,
  onAdd,
  onUpdate,
  onDelete,
}: CardioViewProps) {
  const [date, setDate] = useState(getTodayISO());
  const [type, setType] = useState<CardioType>('Esteira (Caminhada)');
  const [duration, setDuration] = useState('30');
  const [distance, setDistance] = useState('2.5');
  const [caloriesOverride, setCaloriesOverride] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<'duration' | 'distance' | 'calories'>('duration');
  const [subTab, setSubTab] = useState<'log' | 'history'>('log');

  const estimatedKcal = useMemo(
    () => estimateCardioCalories(type, Number(duration) || 0, currentWeightKg),
    [type, duration, currentWeightKg]
  );

  const resetForm = () => {
    setDate(getTodayISO());
    setType('Esteira (Caminhada)');
    setDuration('30');
    setDistance('2.5');
    setCaloriesOverride('');
    setNotes('');
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dur = Math.max(1, Number(duration) || 0);
    const dist = Math.max(0, Number(distance) || 0);
    const cal = caloriesOverride.trim()
      ? Math.max(0, Math.round(Number(caloriesOverride)))
      : estimatedKcal;

    const payload = {
      date,
      type,
      duration: dur,
      distance: dist,
      calories: cal,
      notes: notes.trim(),
    };

    if (editingId) {
      onUpdate({ ...payload, id: editingId });
    } else {
      onAdd(payload);
    }
    resetForm();
  };

  const startEdit = (entry: CardioLog) => {
    setEditingId(entry.id);
    setDate(entry.date.slice(0, 10));
    setType(entry.type);
    setDuration(String(entry.duration));
    setDistance(String(entry.distance));
    setCaloriesOverride(String(entry.calories));
    setNotes(entry.notes || '');
    setSubTab('log');
  };

  const sortedLogs = useMemo(
    () => [...cardioLogs].sort((a, b) => b.date.localeCompare(a.date)),
    [cardioLogs]
  );

  const dailySeries = useMemo(() => {
    const map = new Map<string, { duration: number; distance: number; calories: number }>();
    for (let i = 13; i >= 0; i--) {
      map.set(getDaysAgoISO(i), { duration: 0, distance: 0, calories: 0 });
    }
    cardioLogs.forEach((c) => {
      const key = c.date.slice(0, 10);
      if (map.has(key)) {
        const cur = map.get(key)!;
        cur.duration += Number(c.duration) || 0;
        cur.distance += Number(c.distance) || 0;
        cur.calories += Number(c.calories) || 0;
      }
    });
    return Array.from(map.entries()).map(([iso, v]) => ({
      day: formatDateBR(iso).slice(0, 5),
      duration: v.duration,
      distance: Number(v.distance.toFixed(1)),
      calories: Math.round(v.calories),
    }));
  }, [cardioLogs]);

  const weeklySeries = useMemo(() => {
    const weeks: Array<{ label: string; minutes: number; calories: number }> = [];
    for (let w = 3; w >= 0; w--) {
      const start = getDaysAgoISO(w * 7 + 6);
      const end = getDaysAgoISO(w * 7);
      const items = cardioLogs.filter((c) => {
        const d = c.date.slice(0, 10);
        return d >= start && d <= end;
      });
      weeks.push({
        label: w === 0 ? 'Esta sem.' : `-${w} sem.`,
        minutes: items.reduce((a, b) => a + (Number(b.duration) || 0), 0),
        calories: Math.round(items.reduce((a, b) => a + (Number(b.calories) || 0), 0)),
      });
    }
    return weeks;
  }, [cardioLogs]);

  const metricLabel =
    chartMetric === 'duration' ? 'Minutos' : chartMetric === 'distance' ? 'Distância (km)' : 'Calorias (kcal)';

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Cardio
        </h1>
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('log')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'log' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Registrar
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'history' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Histórico
          </button>
        </div>
      </div>

      {subTab === 'log' ? (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">
              {editingId ? 'Editar sessão' : 'Registrar sessão'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancelar
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Data</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Modalidade</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as CardioType)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-sky-500"
              >
                {CARDIO_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t} (MET {CARDIO_METS[t]})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Tempo (min)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white tabular-nums font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Distância (km)</label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white tabular-nums font-mono focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Calorias manuais (opcional — est. {estimatedKcal} kcal)
              </label>
              <input
                type="number"
                min={0}
                placeholder={`Automático: ${estimatedKcal} kcal`}
                value={caloriesOverride}
                onChange={(e) => setCaloriesOverride(e.target.value)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white tabular-nums font-mono placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Observações</label>
              <input
                type="text"
                placeholder="Ex.: Inclinação 6%, ritmo constante"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Salvar alterações' : 'Adicionar cardio'}
          </button>
        </form>

        {/* Charts */}
        <div className="lg:col-span-8 space-y-5">
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">Evolução diária (14 dias)</h2>
                <p className="text-xs text-slate-400">{metricLabel}</p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800 self-start">
                {(
                  [
                    ['duration', 'Min'],
                    ['distance', 'Km'],
                    ['calories', 'Kcal'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChartMetric(key)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      chartMetric === key
                        ? 'bg-sky-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailySeries} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey={chartMetric}
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#38bdf8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
            <h2 className="text-base font-bold text-white">Resumo semanal (minutos)</h2>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklySeries} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#f8fafc',
                    }}
                    formatter={(val: unknown) => [`${String(val)} min`, 'Total']}
                  />
                  <Bar dataKey="minutes" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </div>
      ) : (
      /* Histórico tab */
      <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
        <h2 className="text-base font-bold text-white mb-3">Histórico de sessões</h2>
        {sortedLogs.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">Nenhuma sessão de cardio registrada ainda.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {sortedLogs.map((c) => (
              <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-white">{c.type}</div>
                  <div className="text-xs text-slate-400 tabular-nums flex flex-wrap items-center gap-1.5 mt-0.5">
                    <span>{formatDateBR(c.date)}</span>
                    <span>·</span>
                    <span>{c.duration} min</span>
                    {c.distance > 0 && (
                      <>
                        <span>·</span>
                        <span>{c.distance.toFixed(1)} km</span>
                      </>
                    )}
                    <span>·</span>
                    <span className="text-amber-400 inline-flex items-center gap-0.5">
                      <Flame className="w-3 h-3" /> {c.calories} kcal
                    </span>
                    {c.notes && (
                      <>
                        <span>·</span>
                        <span className="text-slate-500">{c.notes}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => startEdit(c)}
                    aria-label="Editar sessão"
                    className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(c.id)}
                    aria-label="Excluir sessão"
                    className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      )}
    </div>
  );
}
