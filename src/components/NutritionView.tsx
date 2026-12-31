import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Droplets, Flame, Pencil, Plus, Settings2, Trash2, X } from 'lucide-react';
import { DEFAULT_FOODS, MEAL_TYPES } from '../data/catalog';
import FoodSearchInput from './FoodSearchInput';
import GutHealthCard from './GutHealthCard';
import {
  BodyMetric,
  CardioLog,
  FoodItem,
  MealType,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
} from '../types';
import {
  computeWorkoutMetrics,
  formatDateBR,
  getDaysAgoISO,
  getDemandBadgeClass,
  getTodayISO,
} from '../utils/metrics';

interface NutritionViewProps {
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  gutNotesByDate: Record<string, string>;
  customFoods: FoodItem[];
  bodyMetrics: BodyMetric[];
  onUpdateGoals: (goals: NutritionGoals) => void;
  onAddNutritionLog: (entry: Omit<NutritionLog, 'id'>) => void;
  onUpdateNutritionLog: (entry: NutritionLog) => void;
  onDeleteNutritionLog: (id: string) => void;
  onAddWater: (date: string, deltaMl: number) => void;
  onUpdateGutNote: (date: string, note: string) => void;
  onAddCustomFood: (food: FoodItem) => void;
  onAddBodyMetric: (entry: Omit<BodyMetric, 'id'>) => void;
  onDeleteBodyMetric: (id: string) => void;
}

export default function NutritionView({
  history,
  cardioLogs,
  nutritionLogs,
  nutritionGoals,
  waterByDate,
  gutNotesByDate,
  customFoods,
  bodyMetrics,
  onUpdateGoals,
  onAddNutritionLog,
  onUpdateNutritionLog,
  onDeleteNutritionLog,
  onAddWater,
  onUpdateGutNote,
  onAddCustomFood,
  onAddBodyMetric,
  onDeleteBodyMetric,
}: NutritionViewProps) {
  const [subTab, setSubTab] = useState<'diet' | 'history' | 'body'>('diet');
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [showGoalsEditor, setShowGoalsEditor] = useState(false);
  const [editingLog, setEditingLog] = useState<NutritionLog | null>(null);

  // Food entry form
  const [meal, setMeal] = useState<MealType>('Almoço');
  const allFoods = useMemo(() => [...DEFAULT_FOODS, ...customFoods], [customFoods]);
  const [foodId, setFoodId] = useState<string>(DEFAULT_FOODS[0].id);
  const [grams, setGrams] = useState('150');

  // Custom food form
  const [showCustomFood, setShowCustomFood] = useState(false);
  const [cfName, setCfName] = useState('');
  const [cfKcal, setCfKcal] = useState('');
  const [cfProt, setCfProt] = useState('');
  const [cfCarbs, setCfCarbs] = useState('');
  const [cfFat, setCfFat] = useState('');
  const [cfFiber, setCfFiber] = useState('0');

  // Body metric form
  const [bmDate, setBmDate] = useState(getTodayISO());
  const [bmWeight, setBmWeight] = useState('');
  const [bmMuscle, setBmMuscle] = useState('');
  const [bmFat, setBmFat] = useState('');
  const [bmNotes, setBmNotes] = useState('');

  // Chart controls
  const [dietRange, setDietRange] = useState<7 | 14 | 30>(14);
  const [dietMetric, setDietMetric] = useState<'all' | 'kcal' | 'protein' | 'fiber' | 'fat'>('all');
  const [bodyChartView, setBodyChartView] = useState<'weight' | 'muscleMass' | 'bodyFat' | 'all'>('weight');

  const sortedBody = useMemo(
    () => [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date)),
    [bodyMetrics]
  );
  const latestWeightKg = sortedBody.length ? sortedBody[sortedBody.length - 1].weight : 75;

  const summary = useMemo(() => {
    const dayLogs = nutritionLogs.filter((l) => l.date.slice(0, 10) === selectedDate);
    const consumed = dayLogs.reduce(
      (acc, l) => ({
        kcal: acc.kcal + l.kcal,
        protein: acc.protein + l.protein,
        carbs: acc.carbs + l.carbs,
        fat: acc.fat + l.fat,
        fiber: acc.fiber + l.fiber,
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );

    const dayWorkouts = history.filter((h) => h.date.slice(0, 10) === selectedDate);
    const workoutDetails = dayWorkouts.map((h) => {
      const m = computeWorkoutMetrics(h, latestWeightKg);
      return {
        id: h.id,
        splitName: h.splitName,
        demand: h.demand || m.demand,
        calories: m.estimatedCalories,
      };
    });
    const workoutKcal = Math.round(workoutDetails.reduce((a, w) => a + w.calories, 0));

    const dayCardios = cardioLogs.filter((c) => c.date.slice(0, 10) === selectedDate);
    const cardioKcal = Math.round(dayCardios.reduce((a, c) => a + (Number(c.calories) || 0), 0));

    const bmr = Number(nutritionGoals.bmr) || 1791;
    const neatKcal = Number(nutritionGoals.neatKcal) || 0;
    const totalBurn = bmr + neatKcal + workoutKcal + cardioKcal;
    const balance = Math.round(consumed.kcal - totalBurn);
    const waterMl = waterByDate[selectedDate] || 0;

    return {
      dayLogs,
      consumed,
      workoutDetails,
      workoutKcal,
      cardioKcal,
      bmr,
      neatKcal,
      totalBurn,
      balance,
      waterMl,
      kcalPct: Math.min(100, Math.round((consumed.kcal / Math.max(1, nutritionGoals.calories)) * 100)),
      proteinPct: Math.min(100, Math.round((consumed.protein / Math.max(1, nutritionGoals.protein)) * 100)),
      carbsPct: Math.min(100, Math.round((consumed.carbs / Math.max(1, nutritionGoals.carbs)) * 100)),
      fatPct: Math.min(100, Math.round((consumed.fat / Math.max(1, nutritionGoals.fat)) * 100)),
      fiberPct: Math.min(100, Math.round((consumed.fiber / Math.max(1, nutritionGoals.fiber)) * 100)),
      waterPct: Math.min(100, Math.round((waterMl / Math.max(1, nutritionGoals.waterMl)) * 100)),
    };
  }, [nutritionLogs, selectedDate, history, cardioLogs, nutritionGoals, waterByDate, latestWeightKg]);

  const selectedFoodObj = useMemo(
    () => allFoods.find((f) => f.id === foodId) || null,
    [allFoods, foodId]
  );

  const selectedPreview = useMemo(() => {
    const g = Math.max(1, Number(grams) || 0);
    if (!selectedFoodObj || !g) return null;
    const factor = g / 100;
    return {
      kcal: Math.round(selectedFoodObj.kcal * factor),
      protein: Number((selectedFoodObj.protein * factor).toFixed(1)),
      carbs: Number((selectedFoodObj.carbs * factor).toFixed(1)),
      fat: Number((selectedFoodObj.fat * factor).toFixed(1)),
      fiber: Number((selectedFoodObj.fiber * factor).toFixed(1)),
    };
  }, [selectedFoodObj, grams]);

  const handleSelectFoodItem = (food: FoodItem, fromOnline?: boolean) => {
    if (fromOnline && !allFoods.some((f) => f.id === food.id)) {
      onAddCustomFood(food);
    }
    setFoodId(food.id);
    if (food.gramsPerMeasure > 0 && food.gramsPerMeasure !== 100) {
      setGrams(String(food.gramsPerMeasure));
    }
  };

  const handleRequestCreateFood = (prefillName: string) => {
    setCfName(prefillName);
    setShowCustomFood(true);
  };

  const handleAddFood = (e: React.FormEvent) => {
    e.preventDefault();
    const food = allFoods.find((f) => f.id === foodId);
    const g = Math.max(1, Number(grams) || 0);
    if (!food) return;
    const factor = g / 100;
    onAddNutritionLog({
      date: selectedDate,
      meal,
      foodId: food.id,
      foodName: food.name,
      grams: g,
      kcal: Math.round(food.kcal * factor),
      protein: Number((food.protein * factor).toFixed(1)),
      carbs: Number((food.carbs * factor).toFixed(1)),
      fat: Number((food.fat * factor).toFixed(1)),
      fiber: Number((food.fiber * factor).toFixed(1)),
    });
  };

  const handleCreateCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cfName.trim()) return;
    const newFood: FoodItem = {
      id: `custom-${Date.now()}`,
      name: cfName.trim(),
      measureLabel: '100g',
      gramsPerMeasure: 100,
      kcal: Number(cfKcal) || 0,
      protein: Number(cfProt) || 0,
      carbs: Number(cfCarbs) || 0,
      fat: Number(cfFat) || 0,
      fiber: Number(cfFiber) || 0,
      isCustom: true,
    };
    onAddCustomFood(newFood);
    setFoodId(newFood.id);
    setCfName('');
    setCfKcal('');
    setCfProt('');
    setCfCarbs('');
    setCfFat('');
    setCfFiber('0');
    setShowCustomFood(false);
  };

  const handleAddBody = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(bmWeight);
    if (!w || w <= 0) return;
    onAddBodyMetric({
      date: bmDate,
      weight: w,
      muscleMass: Number(bmMuscle) || 0,
      bodyFat: Number(bmFat) || 0,
      notes: bmNotes.trim(),
    });
    setBmWeight('');
    setBmMuscle('');
    setBmFat('');
    setBmNotes('');
  };

  const dietTrendData = useMemo(() => {
    const map = new Map<string, { kcal: number; protein: number; fiber: number; fat: number }>();
    for (let i = dietRange - 1; i >= 0; i--) {
      map.set(getDaysAgoISO(i), { kcal: 0, protein: 0, fiber: 0, fat: 0 });
    }
    nutritionLogs.forEach((l) => {
      const key = l.date.slice(0, 10);
      if (map.has(key)) {
        const cur = map.get(key)!;
        cur.kcal += Number(l.kcal) || 0;
        cur.protein += Number(l.protein) || 0;
        cur.fiber += Number(l.fiber) || 0;
        cur.fat += Number(l.fat) || 0;
      }
    });
    return Array.from(map.entries()).map(([iso, v]) => ({
      iso,
      day: formatDateBR(iso).slice(0, 5),
      kcal: Math.round(v.kcal),
      protein: Number(v.protein.toFixed(1)),
      fiber: Number(v.fiber.toFixed(1)),
      fat: Number(v.fat.toFixed(1)),
    }));
  }, [nutritionLogs, dietRange]);

  const dietHasAnyData = useMemo(
    () => dietTrendData.some((d) => d.kcal > 0 || d.protein > 0 || d.fiber > 0 || d.fat > 0),
    [dietTrendData]
  );

  const bodyChartData = useMemo(
    () =>
      sortedBody.map((b) => ({
        date: formatDateBR(b.date).slice(0, 5),
        weight: b.weight,
        muscleMass: b.muscleMass || null,
        bodyFat: b.bodyFat || null,
      })),
    [sortedBody]
  );

  const getTightDomain = (values: number[], minPad = 0.5): [number, number] => {
    if (values.length === 0) return [0, 10];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min;
    const pad = Math.max(minPad, span * 0.18);
    const low = Math.max(0, Math.floor((min - pad) * 2) / 2);
    const high = Math.ceil((max + pad) * 2) / 2;
    if (high <= low) return [low, low + 1];
    return [low, high];
  };

  const bodyDomains = useMemo(() => {
    const weights = sortedBody.map((b) => b.weight).filter((v) => v > 0);
    const muscles = sortedBody.map((b) => b.muscleMass).filter((v) => v > 0);
    const fats = sortedBody.map((b) => b.bodyFat).filter((v) => v > 0);
    return {
      weight: getTightDomain(weights, 0.5),
      muscleMass: getTightDomain(muscles, 0.5),
      bodyFat: getTightDomain(fats, 0.5),
      secondary: getTightDomain([...muscles, ...fats], 1),
    };
  }, [sortedBody]);

  const firstBody = sortedBody[0];
  const latestBody = sortedBody[sortedBody.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Nutrição e Corpo
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('diet')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'diet' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Dieta
          </button>
          <button
            type="button"
            onClick={() => setSubTab('body')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'body' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Corpo & Saúde
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'history' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Histórico
          </button>
        </div>
      </div>

      {subTab === 'diet' ? (
        <div className="space-y-4">
          {/* Date + Goals toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-10 bg-slate-900 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={() => setShowGoalsEditor((v) => !v)}
              className="h-10 px-3.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors"
            >
              <Settings2 className="w-4 h-4" />
              {showGoalsEditor ? 'Fechar metas' : 'Ajustar metas e NEAT'}
            </button>
          </div>

          {showGoalsEditor && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['bmr', 'Basal (kcal)'],
                ['neatKcal', 'Ativ. diária / NEAT (kcal)'],
                ['calories', 'Meta Calorias (kcal)'],
                ['waterMl', 'Meta Água (ml)'],
                ['protein', 'Proteína (g)'],
                ['carbs', 'Carboidratos (g)'],
                ['fat', 'Gordura (g)'],
                ['fiber', 'Fibras (g)'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[11px] text-slate-400 mb-1">{label}</label>
                  <input
                    type="number"
                    min={0}
                    value={nutritionGoals[key as keyof NutritionGoals] as number}
                    onChange={(e) =>
                      onUpdateGoals({
                        ...nutritionGoals,
                        [key]: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs font-mono text-white tabular-nums focus:outline-none focus:border-emerald-500"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Top Metabolic Cards (3 balanced quadrants, sem balanço calórico) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-400">Ingerido no dia</div>
                <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-2xl sm:text-3xl font-bold text-white">
                    {Math.round(summary.consumed.kcal)}
                  </span>
                  <span className="text-xs text-slate-400">/ {nutritionGoals.calories} kcal</span>
                </div>
              </div>
              <div className="mt-3">
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${summary.kcalPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-400 mt-1.5 tabular-nums">
                  {summary.kcalPct}% da meta calórica
                </div>
              </div>
            </div>

            {/* Consumo Metabólico Detalhado */}
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Consumo metabólico</span>
                  <Flame className="w-4 h-4 text-amber-400" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-2xl sm:text-3xl font-bold text-white">
                    {summary.totalBurn}
                  </span>
                  <span className="text-xs text-slate-400">kcal gastas</span>
                </div>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="text-[11px] text-slate-400 leading-relaxed tabular-nums">
                  Basal: {summary.bmr}
                  {summary.neatKcal > 0 ? ` · NEAT: ${summary.neatKcal}` : ''}
                  {` · Treino: ${summary.workoutKcal}`}
                  {` · Cardio: ${summary.cardioKcal}`}
                </div>
                {summary.workoutDetails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {summary.workoutDetails.map((wd) => (
                      <span
                        key={wd.id}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getDemandBadgeClass(
                          wd.demand.level
                        )}`}
                      >
                        {wd.splitName.split(' ')[0]}: {wd.demand.level} (~{wd.calories} kcal)
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Hidratação Diária (sem percentual) */}
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Hidratação diária</span>
                  <Droplets className="w-4 h-4 text-sky-400" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-2xl sm:text-3xl font-bold text-white">
                    {summary.waterMl}
                  </span>
                  <span className="text-xs text-slate-400">/ {nutritionGoals.waterMl} ml</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-sky-500 transition-all"
                    style={{ width: `${summary.waterPct}%` }}
                  />
                </div>
                <div className="flex gap-1.5">
                  {[250, 500].map((ml) => (
                    <button
                      key={ml}
                      type="button"
                      onClick={() => onAddWater(selectedDate, ml)}
                      className="flex-1 h-8 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-semibold transition-colors"
                    >
                      +{ml} ml
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onAddWater(selectedDate, -250)}
                    className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                  >
                    -250
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Individual Macro Progress Bars */}
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MacroBar
              label="Proteína"
              current={summary.consumed.protein}
              goal={nutritionGoals.protein}
              pct={summary.proteinPct}
              color="bg-emerald-500"
            />
            <MacroBar
              label="Carboidratos"
              current={summary.consumed.carbs}
              goal={nutritionGoals.carbs}
              pct={summary.carbsPct}
              color="bg-amber-500"
            />
            <MacroBar
              label="Gorduras"
              current={summary.consumed.fat}
              goal={nutritionGoals.fat}
              pct={summary.fatPct}
              color="bg-rose-500"
            />
            <MacroBar
              label="Fibras"
              current={summary.consumed.fiber}
              goal={nutritionGoals.fiber}
              pct={summary.fiberPct}
              color="bg-sky-500"
            />
          </section>

          {/* Add Food Form */}
          <form
            onSubmit={handleAddFood}
            className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Adicionar alimento</h2>
              <button
                type="button"
                onClick={() => setShowCustomFood((v) => !v)}
                className="text-xs font-medium text-emerald-400 hover:underline"
              >
                {showCustomFood ? 'Fechar cadastro' : '+ Novo alimento personalizado'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <select
                value={meal}
                onChange={(e) => setMeal(e.target.value as MealType)}
                className="sm:col-span-3 h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {MEAL_TYPES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <div className="sm:col-span-5">
                <FoodSearchInput
                  foods={allFoods}
                  selectedFoodId={foodId}
                  onSelectFood={handleSelectFoodItem}
                  onCreateFood={handleRequestCreateFood}
                />
              </div>

              <input
                type="number"
                min={1}
                placeholder="Gramas"
                value={grams}
                onChange={(e) => setGrams(e.target.value)}
                className="sm:col-span-2 h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-emerald-500"
              />

              <button
                type="submit"
                className="sm:col-span-2 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-1 transition-colors"
              >
                <Plus className="w-4 h-4" /> Lançar
              </button>
            </div>

            {selectedFoodObj && selectedPreview && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 bg-slate-950/50 border border-slate-800/80 rounded-xl px-3 py-2">
                <span className="tabular-nums">
                  {grams || 0}g: <strong className="text-white">{selectedPreview.kcal} kcal</strong> · P {selectedPreview.protein}g · C {selectedPreview.carbs}g · G {selectedPreview.fat}g · F {selectedPreview.fiber}g
                </span>
                {selectedFoodObj.measureLabel !== '100g' && (
                  <button
                    type="button"
                    onClick={() => setGrams(String(selectedFoodObj.gramsPerMeasure))}
                    className="text-emerald-400 hover:underline font-medium shrink-0"
                  >
                    Usar porção: {selectedFoodObj.measureLabel}
                  </button>
                )}
              </div>
            )}
          </form>

          {showCustomFood && (
            <form
              onSubmit={handleCreateCustomFood}
              className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-4 space-y-3"
            >
              <h3 className="text-sm font-bold text-white">Cadastrar alimento (valores por 100g)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Nome do alimento"
                  value={cfName}
                  onChange={(e) => setCfName(e.target.value)}
                  className="col-span-2 h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  required
                  placeholder="Kcal"
                  value={cfKcal}
                  onChange={(e) => setCfKcal(e.target.value)}
                  className="h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  required
                  step="0.1"
                  placeholder="Prot (g)"
                  value={cfProt}
                  onChange={(e) => setCfProt(e.target.value)}
                  className="h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  required
                  step="0.1"
                  placeholder="Carb (g)"
                  value={cfCarbs}
                  onChange={(e) => setCfCarbs(e.target.value)}
                  className="h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
                <input
                  type="number"
                  required
                  step="0.1"
                  placeholder="Gord (g)"
                  value={cfFat}
                  onChange={(e) => setCfFat(e.target.value)}
                  className="h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <input
                  type="number"
                  step="0.1"
                  placeholder="Fibras (g)"
                  value={cfFiber}
                  onChange={(e) => setCfFiber(e.target.value)}
                  className="w-28 h-9 bg-slate-950 border border-slate-700 rounded-lg px-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold"
                >
                  Salvar alimento
                </button>
              </div>
            </form>
          )}

          {/* Consumo diário em linhas: Kcal, Proteína, Fibra e Gordura */}
          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">Consumo diário</h2>
                <p className="text-xs text-slate-400">Kcal, proteína, gordura e fibra em linhas</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-0.5 bg-slate-950 border border-slate-800 rounded-lg">
                  {([7, 14, 30] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDietRange(days)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        dietRange === days
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {days}d
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todos', dot: '' },
                  { id: 'kcal', label: 'Kcal', dot: 'bg-amber-400' },
                  { id: 'protein', label: 'Proteína', dot: 'bg-emerald-400' },
                  { id: 'fat', label: 'Gordura', dot: 'bg-rose-400' },
                  { id: 'fiber', label: 'Fibra', dot: 'bg-sky-400' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDietMetric(item.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    dietMetric === item.id
                      ? 'bg-slate-800 border-emerald-500/50 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {item.dot && <span className={`w-2 h-2 rounded-full ${item.dot}`} />}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {dietHasAnyData ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={dietTrendData}
                    margin={{ top: 8, right: dietMetric === 'all' || dietMetric === 'kcal' ? 4 : 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={16}
                    />
                    <YAxis
                      yAxisId="grams"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      hide={dietMetric === 'kcal'}
                      unit="g"
                      width={44}
                      domain={[
                        0,
                        (dataMax: number) => {
                          const maxGoal =
                            dietMetric === 'protein'
                              ? nutritionGoals.protein || 0
                              : dietMetric === 'fat'
                                ? nutritionGoals.fat || 0
                                : dietMetric === 'fiber'
                                  ? nutritionGoals.fiber || 0
                                  : Math.max(
                                      nutritionGoals.protein || 0,
                                      nutritionGoals.fat || 0,
                                      nutritionGoals.fiber || 0
                                    );
                          return Math.ceil((Math.max(dataMax, maxGoal) * 1.12) / 10) * 10;
                        },
                      ]}
                    />
                    <YAxis
                      yAxisId="kcal"
                      orientation="right"
                      tick={{ fill: '#f59e0b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      hide={dietMetric !== 'all' && dietMetric !== 'kcal'}
                      width={46}
                      domain={[
                        0,
                        (dataMax: number) =>
                          Math.ceil((Math.max(dataMax, nutritionGoals.calories || 0) * 1.1) / 100) * 100,
                      ]}
                    />
                    {nutritionGoals.calories > 0 &&
                      (dietMetric === 'all' || dietMetric === 'kcal') && (
                        <ReferenceLine
                          yAxisId="kcal"
                          y={nutritionGoals.calories}
                          stroke="#f59e0b"
                          strokeDasharray="5 4"
                          strokeOpacity={0.75}
                          label={{
                            value: dietMetric === 'kcal' ? `Meta ${nutritionGoals.calories} kcal` : `${nutritionGoals.calories} kcal`,
                            position: 'insideTopRight',
                            fill: '#fbbf24',
                            fontSize: 10,
                          }}
                        />
                      )}
                    {nutritionGoals.protein > 0 &&
                      (dietMetric === 'all' || dietMetric === 'protein') && (
                        <ReferenceLine
                          yAxisId="grams"
                          y={nutritionGoals.protein}
                          stroke="#10b981"
                          strokeDasharray="5 4"
                          strokeOpacity={0.7}
                          label={{
                            value: dietMetric === 'protein' ? `Meta ${nutritionGoals.protein}g` : `P ${nutritionGoals.protein}g`,
                            position: 'insideTopLeft',
                            fill: '#34d399',
                            fontSize: 10,
                          }}
                        />
                      )}
                    {nutritionGoals.fat > 0 &&
                      (dietMetric === 'all' || dietMetric === 'fat') && (
                        <ReferenceLine
                          yAxisId="grams"
                          y={nutritionGoals.fat}
                          stroke="#f43f5e"
                          strokeDasharray="5 4"
                          strokeOpacity={0.7}
                          label={{
                            value: dietMetric === 'fat' ? `Meta ${nutritionGoals.fat}g` : `G ${nutritionGoals.fat}g`,
                            position: 'insideTopLeft',
                            fill: '#fb7185',
                            fontSize: 10,
                          }}
                        />
                      )}
                    {nutritionGoals.fiber > 0 &&
                      (dietMetric === 'all' || dietMetric === 'fiber') && (
                        <ReferenceLine
                          yAxisId="grams"
                          y={nutritionGoals.fiber}
                          stroke="#38bdf8"
                          strokeDasharray="5 4"
                          strokeOpacity={0.7}
                          label={{
                            value: dietMetric === 'fiber' ? `Meta ${nutritionGoals.fiber}g` : `F ${nutritionGoals.fiber}g`,
                            position: 'insideTopLeft',
                            fill: '#7dd3fc',
                            fontSize: 10,
                          }}
                        />
                      )}
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                      formatter={(val: unknown, name: unknown) => {
                        const label = String(name);
                        const num = String(val);
                        if (label.toLowerCase().includes('kcal')) return [`${num} kcal`, label];
                        return [`${num} g`, label];
                      }}
                    />
                    {(dietMetric === 'all' || dietMetric === 'kcal') && (
                      <Line
                        yAxisId="kcal"
                        type="monotone"
                        dataKey="kcal"
                        name="Kcal"
                        stroke="#f59e0b"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: '#f59e0b' }}
                        activeDot={{ r: 4.5 }}
                      />
                    )}
                    {(dietMetric === 'all' || dietMetric === 'protein') && (
                      <Line
                        yAxisId="grams"
                        type="monotone"
                        dataKey="protein"
                        name="Proteína"
                        stroke="#10b981"
                        strokeWidth={2.2}
                        dot={{ r: 2.5, fill: '#10b981' }}
                        activeDot={{ r: 4.5 }}
                      />
                    )}
                    {(dietMetric === 'all' || dietMetric === 'fat') && (
                      <Line
                        yAxisId="grams"
                        type="monotone"
                        dataKey="fat"
                        name="Gordura"
                        stroke="#f43f5e"
                        strokeWidth={2}
                        dot={{ r: 2.5, fill: '#f43f5e' }}
                        activeDot={{ r: 4.5 }}
                      />
                    )}
                    {(dietMetric === 'all' || dietMetric === 'fiber') && (
                      <Line
                        yAxisId="grams"
                        type="monotone"
                        dataKey="fiber"
                        name="Fibra"
                        stroke="#38bdf8"
                        strokeWidth={2}
                        dot={{ r: 2.5, fill: '#38bdf8' }}
                        activeDot={{ r: 4.5 }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-44 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                Lance alimentos nos dias recentes para visualizar as linhas de consumo.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-amber-400" />
                Kcal{nutritionGoals.calories > 0 ? ` (meta ${nutritionGoals.calories})` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-emerald-400" />
                Proteína{nutritionGoals.protein > 0 ? ` (meta ${nutritionGoals.protein}g)` : ' (g)'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-rose-400" />
                Gordura{nutritionGoals.fat > 0 ? ` (meta ${nutritionGoals.fat}g)` : ' (g)'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 rounded-full bg-sky-400" />
                Fibra{nutritionGoals.fiber > 0 ? ` (meta ${nutritionGoals.fiber}g)` : ' (g)'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <span className="w-3 border-t border-dashed border-slate-400" />
                Linhas tracejadas = metas
              </span>
            </div>
          </section>
        </div>
      ) : subTab === 'history' ? (
        /* HISTÓRICO DAS REFEIÇÕES */
        <div className="space-y-4">
          <div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-10 bg-slate-900 border border-slate-700 rounded-xl px-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-3">
            {MEAL_TYPES.map((mealName) => {
              const items = summary.dayLogs.filter((l) => l.meal === mealName);
              if (items.length === 0) return null;
              const mealKcal = Math.round(items.reduce((a, b) => a + b.kcal, 0));
              return (
                <section
                  key={mealName}
                  className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-white">{mealName}</h3>
                    <span className="text-xs font-mono text-amber-400 tabular-nums">
                      {mealKcal} kcal
                    </span>
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-100 truncate">
                            {item.foodName} ({item.grams}g)
                          </div>
                          <div className="text-slate-400 tabular-nums mt-0.5">
                            {item.kcal} kcal · P {item.protein}g · C {item.carbs}g · G {item.fat}g
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingLog(item)}
                            aria-label="Editar alimento"
                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-emerald-300 flex items-center justify-center"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteNutritionLog(item.id)}
                            aria-label="Remover alimento"
                            className="w-8 h-8 rounded-lg text-slate-500 hover:text-rose-400 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
            {summary.dayLogs.length === 0 && (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-500">
                Nenhum alimento lançado para {formatDateBR(selectedDate)}.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* CORPO & SAÚDE */
        <div className="space-y-4">
          <GutHealthCard
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            nutritionLogs={nutritionLogs}
            nutritionGoals={nutritionGoals}
            waterByDate={waterByDate}
            history={history}
            cardioLogs={cardioLogs}
            bodyMetrics={bodyMetrics}
            gutNotesByDate={gutNotesByDate}
            currentWeightKg={latestWeightKg}
            onUpdateGutNote={onUpdateGutNote}
          />

          {firstBody && latestBody && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4">
                <div className="text-xs text-slate-400">Peso atual vs inicial</div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-white tabular-nums">
                  {latestBody.weight.toFixed(1)} kg
                </div>
                <div className="text-xs text-slate-400 mt-1 tabular-nums">
                  Variação: {(latestBody.weight - firstBody.weight).toFixed(1)} kg
                </div>
              </div>
              <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4">
                <div className="text-xs text-slate-400">Massa muscular</div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                  {latestBody.muscleMass ? `${latestBody.muscleMass.toFixed(1)} kg` : '--'}
                </div>
                <div className="text-xs text-slate-400 mt-1 tabular-nums">
                  Variação: +{(latestBody.muscleMass - firstBody.muscleMass).toFixed(1)} kg
                </div>
              </div>
              <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4">
                <div className="text-xs text-slate-400">% de Gordura</div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-sky-400 tabular-nums">
                  {latestBody.bodyFat ? `${latestBody.bodyFat.toFixed(1)}%` : '--'}
                </div>
                <div className="text-xs text-slate-400 mt-1 tabular-nums">
                  Variação: {(latestBody.bodyFat - firstBody.bodyFat).toFixed(1)}%
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <form
              onSubmit={handleAddBody}
              className="lg:col-span-4 bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-3"
            >
              <h2 className="text-base font-bold text-white">Nova pesagem</h2>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Data</label>
                <input
                  type="date"
                  value={bmDate}
                  onChange={(e) => setBmDate(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  placeholder="78.5"
                  value={bmWeight}
                  onChange={(e) => setBmWeight(e.target.value)}
                  className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm font-mono text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Músculo (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="37.4"
                    value={bmMuscle}
                    onChange={(e) => setBmMuscle(e.target.value)}
                    className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Gordura (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="16.2"
                    value={bmFat}
                    onChange={(e) => setBmFat(e.target.value)}
                    className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm font-mono text-white"
                  />
                </div>
              </div>
              <input
                type="text"
                placeholder="Observação (opcional)"
                value={bmNotes}
                onChange={(e) => setBmNotes(e.target.value)}
                className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold"
              >
                Registrar avaliação
              </button>
            </form>

            <section className="lg:col-span-8 bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <h2 className="text-base font-bold text-white">Evolução corporal</h2>
                  <p className="text-xs text-slate-400">
                    Escala ajustada ao seu intervalo para destacar pequenas variações
                  </p>
                </div>
                <div className="flex items-center gap-1 p-0.5 bg-slate-950 border border-slate-800 rounded-lg self-start overflow-x-auto max-w-full">
                  {(
                    [
                      ['weight', 'Peso'],
                      ['muscleMass', 'Músculo'],
                      ['bodyFat', 'Gordura'],
                      ['all', 'Comparar'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setBodyChartView(key)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        bodyChartView === key
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {bodyChartData.length > 0 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={bodyChartData} margin={{ top: 8, right: bodyChartView === 'all' ? 4 : 12, left: -12, bottom: 0 }}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis
                        yAxisId="left"
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals
                        tickCount={6}
                        width={46}
                        unit={bodyChartView === 'bodyFat' ? '%' : ' kg'}
                        domain={
                          bodyChartView === 'weight'
                            ? bodyDomains.weight
                            : bodyChartView === 'muscleMass'
                              ? bodyDomains.muscleMass
                              : bodyChartView === 'bodyFat'
                                ? bodyDomains.bodyFat
                                : bodyDomains.weight
                        }
                      />
                      {bodyChartView === 'all' && (
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          tick={{ fill: '#94a3b8', fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          allowDecimals
                          tickCount={6}
                          width={42}
                          domain={bodyDomains.secondary}
                        />
                      )}
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          border: '1px solid #334155',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#f8fafc',
                        }}
                        formatter={(val: unknown, name: unknown) => {
                          const label = String(name);
                          const unit = label.includes('%') ? '%' : ' kg';
                          return [`${Number(val).toFixed(1)}${unit}`, label];
                        }}
                      />
                      {(bodyChartView === 'weight' || bodyChartView === 'all') && (
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="weight"
                          name="Peso (kg)"
                          stroke="#f59e0b"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#f59e0b' }}
                          activeDot={{ r: 5 }}
                        />
                      )}
                      {(bodyChartView === 'muscleMass' || bodyChartView === 'all') && (
                        <Line
                          yAxisId={bodyChartView === 'all' ? 'right' : 'left'}
                          type="monotone"
                          dataKey="muscleMass"
                          name="Músculo (kg)"
                          stroke="#10b981"
                          strokeWidth={2.3}
                          dot={{ r: 3.5, fill: '#10b981' }}
                          activeDot={{ r: 5 }}
                          connectNulls
                        />
                      )}
                      {(bodyChartView === 'bodyFat' || bodyChartView === 'all') && (
                        <Line
                          yAxisId={bodyChartView === 'all' ? 'right' : 'left'}
                          type="monotone"
                          dataKey="bodyFat"
                          name="Gordura (%)"
                          stroke="#38bdf8"
                          strokeWidth={2.3}
                          dot={{ r: 3.5, fill: '#38bdf8' }}
                          activeDot={{ r: 5 }}
                          connectNulls
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-56 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  Registre sua primeira pesagem para acompanhar a evolução.
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 rounded-full bg-amber-400" />
                  Peso (kg)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 rounded-full bg-emerald-400" />
                  Músculo (kg)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 rounded-full bg-sky-400" />
                  Gordura (%)
                </span>
              </div>
            </section>
          </div>

          <section className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-bold text-white mb-3">Histórico de avaliações</h2>
            <div className="divide-y divide-slate-800/80">
              {[...sortedBody].reverse().map((b) => (
                <div key={b.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="tabular-nums flex flex-wrap items-center gap-2 text-slate-300">
                    <span className="font-semibold text-white">{formatDateBR(b.date)}</span>
                    <span>·</span>
                    <span>Peso: {b.weight.toFixed(1)} kg</span>
                    {b.muscleMass > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-emerald-400">Músculo: {b.muscleMass.toFixed(1)} kg</span>
                      </>
                    )}
                    {b.bodyFat > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-sky-400">Gordura: {b.bodyFat.toFixed(1)}%</span>
                      </>
                    )}
                    {b.notes && <span className="text-slate-500">· {b.notes}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteBodyMetric(b.id)}
                    aria-label="Excluir avaliação"
                    className="w-8 h-8 rounded-lg text-slate-500 hover:text-rose-400 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {editingLog && (
        <EditNutritionModal
          log={editingLog}
          allFoods={allFoods}
          onAddCustomFood={onAddCustomFood}
          onSave={(updated) => {
            onUpdateNutritionLog(updated);
            setEditingLog(null);
          }}
          onClose={() => setEditingLog(null)}
        />
      )}
    </div>
  );
}

function EditNutritionModal({
  log,
  allFoods,
  onAddCustomFood,
  onSave,
  onClose,
}: {
  log: NutritionLog;
  allFoods: FoodItem[];
  onAddCustomFood: (food: FoodItem) => void;
  onSave: (updated: NutritionLog) => void;
  onClose: () => void;
}) {
  const [date, setDate] = useState(log.date.slice(0, 10));
  const [meal, setMeal] = useState<MealType>(log.meal);
  const [foodId, setFoodId] = useState(log.foodId);
  const [grams, setGrams] = useState(String(log.grams));

  const selectedFood = allFoods.find((f) => f.id === foodId);
  const ratio = Math.max(0, Number(grams) || 0) / 100;
  const preview = selectedFood
    ? {
        kcal: Math.round(selectedFood.kcal * ratio),
        protein: Number((selectedFood.protein * ratio).toFixed(1)),
        carbs: Number((selectedFood.carbs * ratio).toFixed(1)),
        fat: Number((selectedFood.fat * ratio).toFixed(1)),
        fiber: Number((selectedFood.fiber * ratio).toFixed(1)),
      }
    : {
        kcal: Math.round((log.kcal / Math.max(1, log.grams)) * Math.max(0, Number(grams) || 0)),
        protein: Number(((log.protein / Math.max(1, log.grams)) * Math.max(0, Number(grams) || 0)).toFixed(1)),
        carbs: Number(((log.carbs / Math.max(1, log.grams)) * Math.max(0, Number(grams) || 0)).toFixed(1)),
        fat: Number(((log.fat / Math.max(1, log.grams)) * Math.max(0, Number(grams) || 0)).toFixed(1)),
        fiber: Number(((log.fiber / Math.max(1, log.grams)) * Math.max(0, Number(grams) || 0)).toFixed(1)),
      };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const g = Math.max(1, Number(grams) || 0);
    onSave({
      ...log,
      date: date || log.date,
      meal,
      foodId: selectedFood ? selectedFood.id : log.foodId,
      foodName: selectedFood ? selectedFood.name : log.foodName,
      grams: g,
      ...preview,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Editar refeição</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Data</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Refeição</label>
            <select
              value={meal}
              onChange={(e) => setMeal(e.target.value as MealType)}
              className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              {MEAL_TYPES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Alimento</label>
          <FoodSearchInput
            foods={allFoods}
            selectedFoodId={foodId}
            selectedFoodLabel={log.foodName}
            compact
            onSelectFood={(food, fromOnline) => {
              if (fromOnline && !allFoods.some((f) => f.id === food.id)) {
                onAddCustomFood(food);
              }
              setFoodId(food.id);
            }}
          />
        </div>

        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Quantidade (g / ml)</label>
          <input
            type="number"
            min={1}
            value={grams}
            onChange={(e) => setGrams(e.target.value)}
            className="w-full h-10 bg-slate-950 border border-slate-700 rounded-xl px-3 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 tabular-nums text-center">
          {preview.kcal} kcal · P {preview.protein}g · C {preview.carbs}g · G {preview.fat}g
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
          >
            Salvar alterações
          </button>
        </div>
      </form>
    </div>
  );
}

function MacroBar({
  label,
  current,
  goal,
  pct,
  color,
}: {
  label: string;
  current: number;
  goal: number;
  pct: number;
  color: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono text-slate-400 tabular-nums">
          {Math.round(current)}/{goal}g
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[11px] text-slate-500 tabular-nums">{pct}%</div>
    </div>
  );
}
