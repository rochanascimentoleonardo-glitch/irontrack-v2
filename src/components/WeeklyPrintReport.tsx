import { BodyMetric, CardioLog, NutritionGoals, NutritionLog, WorkoutRecord } from '../types';
import { computeWorkoutMetrics, formatDateBR, getDaysAgoISO } from '../utils/metrics';

interface WeeklyPrintReportProps {
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  nutritionLogs: NutritionLog[];
  bodyMetrics: BodyMetric[];
  nutritionGoals: NutritionGoals;
}

export default function WeeklyPrintReport({
  history,
  cardioLogs,
  nutritionLogs,
  bodyMetrics,
  nutritionGoals,
}: WeeklyPrintReportProps) {
  const sevenDaysAgo = getDaysAgoISO(6);
  const recentWorkouts = history
    .filter((h) => h.date.slice(0, 10) >= sevenDaysAgo)
    .sort((a, b) => b.date.localeCompare(a.date));
  const recentCardio = cardioLogs.filter((c) => c.date.slice(0, 10) >= sevenDaysAgo);
  const recentNutrition = nutritionLogs.filter((n) => n.date.slice(0, 10) >= sevenDaysAgo);

  const sortedBody = [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = sortedBody.length ? sortedBody[sortedBody.length - 1].weight : 75;

  const totalVolume = recentWorkouts.reduce((acc, w) => acc + (Number(w.totalVolume) || 0), 0);
  const totalWorkoutKcal = recentWorkouts.reduce((acc, w) => {
    const kcal =
      Number(w.estimatedCalories) > 0
        ? Number(w.estimatedCalories)
        : computeWorkoutMetrics(w, latestWeight).estimatedCalories;
    return acc + kcal;
  }, 0);
  const totalCardioMin = recentCardio.reduce((acc, c) => acc + (Number(c.duration) || 0), 0);
  const totalCardioKcal = recentCardio.reduce((acc, c) => acc + (Number(c.calories) || 0), 0);
  const loggedDays = new Set(recentNutrition.map((n) => n.date.slice(0, 10))).size || 1;
  const avgDietKcal = Math.round(
    recentNutrition.reduce((acc, n) => acc + (Number(n.kcal) || 0), 0) / loggedDays
  );

  return (
    <div className="print-only hidden p-8 text-slate-900 bg-white">
      <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">IronTrack — Relatório Semanal</h1>
          <p className="text-sm text-slate-600 mt-1">
            Período: {formatDateBR(sevenDaysAgo)} até {formatDateBR(new Date().toISOString())}
          </p>
        </div>
        <div className="text-right text-sm text-slate-600">
          <div>Peso atual: {latestWeight.toFixed(1)} kg</div>
          <div>Meta diária: {nutritionGoals.calories} kcal</div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-500">Treinos</div>
          <div className="text-xl font-bold">{recentWorkouts.length}</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-500">Volume / Gasto</div>
          <div className="text-xl font-bold">{totalVolume.toLocaleString('pt-BR')} kg</div>
          <div className="text-xs text-slate-600">~{totalWorkoutKcal} kcal</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-500">Cardio</div>
          <div className="text-xl font-bold">{totalCardioMin} min</div>
          <div className="text-xs text-slate-600">~{totalCardioKcal} kcal</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs text-slate-500">Média Dieta</div>
          <div className="text-xl font-bold">{avgDietKcal} kcal</div>
          <div className="text-xs text-slate-600">{loggedDays} dia(s) com registro</div>
        </div>
      </div>

      <h2 className="text-lg font-bold mb-2">Treinos realizados</h2>
      <table className="w-full border-collapse text-sm mb-6">
        <thead>
          <tr className="border-b border-slate-400 text-left">
            <th className="py-2 pr-3">Data</th>
            <th className="py-2 pr-3">Divisão</th>
            <th className="py-2 pr-3">Séries</th>
            <th className="py-2 pr-3">Volume</th>
            <th className="py-2 pr-3">Duração</th>
            <th className="py-2">Exigência / Gasto</th>
          </tr>
        </thead>
        <tbody>
          {recentWorkouts.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-4 text-center text-slate-500">
                Nenhum treino registrado nos últimos 7 dias.
              </td>
            </tr>
          ) : (
            recentWorkouts.map((w) => {
              const m = computeWorkoutMetrics(w, latestWeight);
              const demand = w.demand || m.demand;
              const kcal = Number(w.estimatedCalories) > 0 ? Number(w.estimatedCalories) : m.estimatedCalories;
              return (
                <tr key={w.id} className="border-b border-slate-200">
                  <td className="py-2 pr-3">{formatDateBR(w.date)}</td>
                  <td className="py-2 pr-3 font-semibold">{w.splitName}</td>
                  <td className="py-2 pr-3">{w.completedSets}</td>
                  <td className="py-2 pr-3">{w.totalVolume.toLocaleString('pt-BR')} kg</td>
                  <td className="py-2 pr-3">{w.durationMinutes} min</td>
                  <td className="py-2">
                    {demand.level} ({demand.score}/100) · ~{kcal} kcal
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
