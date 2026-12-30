import {
  BodyMetric,
  CardioLog,
  DemandLevel,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
} from '../types';
import {
  computeWorkoutMetrics,
  getDaysAgoISO,
  getTodayISO,
} from './metrics';

export interface WeeklyMetricSummary {
  workoutCount: number;
  totalVolume: number;
  totalSets: number;
  workoutKcal: number;
  avgDemandScore: number;
  avgDemandLevel: DemandLevel | null;
  cardioCount: number;
  cardioMinutes: number;
  cardioKcal: number;
  dietDaysLogged: number;
  avgKcal: number;
  avgProtein: number;
  avgDietAdherence: number;
  waterDaysLogged: number;
  avgWaterMl: number;
  avgWaterPct: number;
}

export interface BodyComparison {
  hasCurrent: boolean;
  hasPrevious: boolean;
  latestDate: string | null;
  latestWeight: number | null;
  weightDelta: number | null;
  latestMuscle: number | null;
  muscleDelta: number | null;
  latestBodyFat: number | null;
  bodyFatDelta: number | null;
}

export interface WeeklyAnalysis {
  hasData: boolean;
  periodLabel: string;
  prevPeriodLabel: string;
  score: number;
  rating: 'Excelente' | 'Boa' | 'Em evolução' | 'Atenção' | 'Sem dados';
  summary: string;
  current: WeeklyMetricSummary;
  previous: WeeklyMetricSummary;
  volumeDeltaPct: number | null;
  cardioDeltaMin: number;
  body: BodyComparison;
  strengths: string[];
  alerts: string[];
  actions: string[];
}

const formatShortBR = (iso: string): string => {
  const [y, m, d] = iso.slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}`;
};

const summarizePeriod = (
  startISO: string,
  endISO: string,
  history: WorkoutRecord[],
  cardioLogs: CardioLog[],
  nutritionLogs: NutritionLog[],
  nutritionGoals: NutritionGoals,
  waterByDate: Record<string, number>,
  currentWeightKg: number
): WeeklyMetricSummary => {
  const inRange = (dateStr: string) => {
    const d = dateStr.slice(0, 10);
    return d >= startISO && d <= endISO;
  };

  const workouts = history.filter((h) => inRange(h.date));
  let totalVolume = 0;
  let totalSets = 0;
  let workoutKcal = 0;
  let scoreSum = 0;

  workouts.forEach((w) => {
    const m = computeWorkoutMetrics(w, currentWeightKg);
    totalVolume += m.totalVolume;
    totalSets += m.completedSets;
    workoutKcal += Number(w.estimatedCalories) > 0 ? Number(w.estimatedCalories) : m.estimatedCalories;
    scoreSum += w.demand?.score ?? m.demand.score;
  });

  const avgDemandScore = workouts.length ? Math.round(scoreSum / workouts.length) : 0;
  const avgDemandLevel: DemandLevel | null = !workouts.length
    ? null
    : avgDemandScore >= 68
      ? 'Pesado'
      : avgDemandScore >= 42
        ? 'Moderado'
        : 'Leve';

  const cardios = cardioLogs.filter((c) => inRange(c.date));
  const cardioMinutes = cardios.reduce((acc, c) => acc + (Number(c.duration) || 0), 0);
  const cardioKcal = Math.round(cardios.reduce((acc, c) => acc + (Number(c.calories) || 0), 0));

  const nutByDay = new Map<string, { kcal: number; protein: number; carbs: number; fat: number }>();
  nutritionLogs.forEach((n) => {
    const key = n.date.slice(0, 10);
    if (key < startISO || key > endISO) return;
    const cur = nutByDay.get(key) || { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    cur.kcal += Number(n.kcal) || 0;
    cur.protein += Number(n.protein) || 0;
    cur.carbs += Number(n.carbs) || 0;
    cur.fat += Number(n.fat) || 0;
    nutByDay.set(key, cur);
  });

  const dietDaysLogged = nutByDay.size;
  let kcalSum = 0;
  let proteinSum = 0;
  let adherenceSum = 0;

  nutByDay.forEach((d) => {
    kcalSum += d.kcal;
    proteinSum += d.protein;
    const adh = Math.round(
      ((Math.min(1, d.kcal / Math.max(1, nutritionGoals.calories)) +
        Math.min(1, d.protein / Math.max(1, nutritionGoals.protein)) +
        Math.min(1, d.carbs / Math.max(1, nutritionGoals.carbs)) +
        Math.min(1, d.fat / Math.max(1, nutritionGoals.fat))) /
        4) *
        100
    );
    adherenceSum += adh;
  });

  const waterEntries = Object.entries(waterByDate).filter(
    ([d, ml]) => d >= startISO && d <= endISO && Number(ml) > 0
  );
  const waterDaysLogged = waterEntries.length;
  const waterSum = waterEntries.reduce((acc, [, ml]) => acc + Number(ml), 0);
  const avgWaterMl = waterDaysLogged ? Math.round(waterSum / waterDaysLogged) : 0;
  const avgWaterPct = waterDaysLogged
    ? Math.min(100, Math.round((avgWaterMl / Math.max(1, nutritionGoals.waterMl)) * 100))
    : 0;

  return {
    workoutCount: workouts.length,
    totalVolume: Math.round(totalVolume),
    totalSets,
    workoutKcal: Math.round(workoutKcal),
    avgDemandScore,
    avgDemandLevel,
    cardioCount: cardios.length,
    cardioMinutes,
    cardioKcal,
    dietDaysLogged,
    avgKcal: dietDaysLogged ? Math.round(kcalSum / dietDaysLogged) : 0,
    avgProtein: dietDaysLogged ? Math.round(proteinSum / dietDaysLogged) : 0,
    avgDietAdherence: dietDaysLogged ? Math.round(adherenceSum / dietDaysLogged) : 0,
    waterDaysLogged,
    avgWaterMl,
    avgWaterPct,
  };
};

export function buildWeeklyAnalysis({
  history,
  cardioLogs,
  bodyMetrics,
  nutritionLogs,
  nutritionGoals,
  waterByDate,
  currentWeightKg,
}: {
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  bodyMetrics: BodyMetric[];
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  currentWeightKg: number;
}): WeeklyAnalysis {
  const curStart = getDaysAgoISO(6);
  const curEnd = getTodayISO();
  const prevStart = getDaysAgoISO(13);
  const prevEnd = getDaysAgoISO(7);

  const current = summarizePeriod(
    curStart,
    curEnd,
    history,
    cardioLogs,
    nutritionLogs,
    nutritionGoals,
    waterByDate,
    currentWeightKg
  );
  const previous = summarizePeriod(
    prevStart,
    prevEnd,
    history,
    cardioLogs,
    nutritionLogs,
    nutritionGoals,
    waterByDate,
    currentWeightKg
  );

  const sortedBody = [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date));
  const latestBody = sortedBody.length ? sortedBody[sortedBody.length - 1] : null;
  const prevBodyCandidate =
    sortedBody.length >= 2
      ? [...sortedBody]
          .slice(0, -1)
          .reverse()
          .find((b) => b.date.slice(0, 10) <= prevEnd) || sortedBody[sortedBody.length - 2]
      : null;

  const body: BodyComparison = {
    hasCurrent: Boolean(latestBody),
    hasPrevious: Boolean(latestBody && prevBodyCandidate),
    latestDate: latestBody ? latestBody.date.slice(0, 10) : null,
    latestWeight: latestBody ? latestBody.weight : null,
    weightDelta:
      latestBody && prevBodyCandidate
        ? Number((latestBody.weight - prevBodyCandidate.weight).toFixed(1))
        : null,
    latestMuscle: latestBody?.muscleMass ? latestBody.muscleMass : null,
    muscleDelta:
      latestBody?.muscleMass && prevBodyCandidate?.muscleMass
        ? Number((latestBody.muscleMass - prevBodyCandidate.muscleMass).toFixed(1))
        : null,
    latestBodyFat: latestBody?.bodyFat ? latestBody.bodyFat : null,
    bodyFatDelta:
      latestBody?.bodyFat && prevBodyCandidate?.bodyFat
        ? Number((latestBody.bodyFat - prevBodyCandidate.bodyFat).toFixed(1))
        : null,
  };

  const hasData =
    current.workoutCount > 0 ||
    current.cardioCount > 0 ||
    current.dietDaysLogged > 0 ||
    current.waterDaysLogged > 0 ||
    body.hasCurrent;

  const volumeDeltaPct =
    previous.totalVolume > 0 && current.totalVolume > 0
      ? Math.round(((current.totalVolume - previous.totalVolume) / previous.totalVolume) * 100)
      : null;
  const cardioDeltaMin = current.cardioMinutes - previous.cardioMinutes;

  // Score calculation (0-100) based purely on real recorded weekly metrics
  const workoutScore = Math.min(35, Math.round((current.workoutCount / 4) * 35));
  const cardioScore = Math.min(20, Math.round((current.cardioMinutes / 100) * 20));
  const dietScore =
    current.dietDaysLogged > 0
      ? Math.round(((Math.min(7, current.dietDaysLogged) / 7) * 0.4 + (current.avgDietAdherence / 100) * 0.6) * 30)
      : 0;
  const waterScore =
    current.waterDaysLogged > 0
      ? Math.round(((Math.min(7, current.waterDaysLogged) / 7) * 0.4 + (current.avgWaterPct / 100) * 0.6) * 15)
      : 0;

  const score = hasData ? Math.min(100, workoutScore + cardioScore + dietScore + waterScore) : 0;
  const rating: WeeklyAnalysis['rating'] = !hasData
    ? 'Sem dados'
    : score >= 80
      ? 'Excelente'
      : score >= 60
        ? 'Boa'
        : score >= 35
          ? 'Em evolução'
          : 'Atenção';

  const strengths: string[] = [];
  const alerts: string[] = [];
  const actions: string[] = [];

  // Treinos feedback
  if (current.workoutCount >= 4) {
    strengths.push(
      `Ótima frequência de musculação: ${current.workoutCount} treinos nos últimos 7 dias (${current.totalVolume.toLocaleString('pt-BR')} kg de volume).`
    );
  } else if (current.workoutCount >= 2) {
    alerts.push(
      `Frequência moderada (${current.workoutCount} treinos na semana). Para máxima evolução, busque manter 4 a 5 sessões.`
    );
    actions.push('Agende pelo menos mais 1 a 2 treinos na próxima semana para fechar o ciclo completo das fichas.');
  } else if (current.workoutCount === 1) {
    alerts.push('Apenas 1 treino registrado nos últimos 7 dias.');
    actions.push('Retome a constância priorizando os treinos base (Upper/Lower) nos próximos dias.');
  } else {
    alerts.push('Nenhum treino de musculação registrado nos últimos 7 dias.');
    actions.push('Inicie a próxima semana com pelo menos 3 treinos para reativar o ritmo.');
  }

  if (volumeDeltaPct !== null) {
    if (volumeDeltaPct >= 5) {
      strengths.push(`Progressão de volume de +${volumeDeltaPct}% em relação aos 7 dias anteriores.`);
    } else if (volumeDeltaPct <= -10) {
      alerts.push(
        `Queda de ${volumeDeltaPct}% no volume semanal em relação à semana anterior.`
      );
      actions.push('Revise sono, recuperação e cargas — se houver fadiga acumulada, faça uma semana mais leve.');
    }
  }

  if (current.workoutCount >= 3 && current.avgDemandScore >= 75) {
    alerts.push(
      `Exigência média elevada (${current.avgDemandScore}/100). Atenção ao acúmulo de fadiga.`
    );
    actions.push('Inclua descanso adequado ou reduza 1 série por exercício se sentir queda de desempenho.');
  }

  // Cardio feedback
  if (current.cardioMinutes >= 90) {
    strengths.push(
      `Cardio consistente: ${current.cardioMinutes} min (${current.cardioCount} sessões, ~${current.cardioKcal} kcal).`
    );
  } else if (current.cardioMinutes > 0) {
    alerts.push(`Volume de cardio baixo (${current.cardioMinutes} min nos últimos 7 dias).`);
    actions.push('Tente somar entre 90 e 150 minutos semanais de cardio (25–30 min após o treino ou em dias alternados).');
  } else {
    alerts.push('Nenhuma sessão de cardio registrada nos últimos 7 dias.');
    actions.push('Adicione 2 a 3 sessões curtas de cardio (20–30 min) para saúde cardiovascular e gasto energético.');
  }

  // Dieta feedback
  if (current.dietDaysLogged >= 5 && current.avgDietAdherence >= 80) {
    strengths.push(
      `Excelente disciplina alimentar: ${current.avgDietAdherence}% de adesão média em ${current.dietDaysLogged} dias registrados.`
    );
  } else if (current.dietDaysLogged > 0) {
    if (current.avgDietAdherence < 75) {
      alerts.push(
        `Adesão média à dieta em ${current.avgDietAdherence}% (${current.avgKcal} kcal/dia vs meta de ${nutritionGoals.calories} kcal).`
      );
      actions.push('Planeje as refeições principais com antecedência para se aproximar da meta calórica diária.');
    }
    if (current.avgProtein < nutritionGoals.protein * 0.85) {
      alerts.push(
        `Proteína média abaixo da meta (${current.avgProtein}g/dia vs ${nutritionGoals.protein}g/dia).`
      );
      actions.push(
        `Inclua +${Math.max(15, Math.round(nutritionGoals.protein - current.avgProtein))}g de proteína por dia (frango, ovos, whey ou patinho).`
      );
    } else if (current.avgProtein >= nutritionGoals.protein * 0.9) {
      strengths.push(`Meta de proteína bem atendida (${current.avgProtein}g/dia em média).`);
    }
    if (current.dietDaysLogged < 4) {
      actions.push(`Registre mais dias na aba Nutrição (${current.dietDaysLogged}/7 registrados) para análises mais precisas.`);
    }
  } else {
    alerts.push('Nenhuma refeição registrada nos últimos 7 dias.');
    actions.push('Comece registrando café, almoço e jantar na aba Nutrição para acompanhar sua adesão real.');
  }

  // Água feedback
  if (current.waterDaysLogged >= 4 && current.avgWaterPct >= 80) {
    strengths.push(`Boa hidratação: média de ${current.avgWaterMl} ml/dia (${current.avgWaterPct}% da meta).`);
  } else if (current.waterDaysLogged > 0) {
    alerts.push(`Hidratação abaixo da meta (${current.avgWaterMl} ml/dia vs ${nutritionGoals.waterMl} ml/dia).`);
    actions.push('Deixe uma garrafa de água por perto durante os treinos e trabalho para atingir a meta diária.');
  } else {
    actions.push('Registre sua ingestão diária de água na aba Nutrição.');
  }

  // Corpo feedback
  if (body.hasCurrent && body.latestDate) {
    if (body.latestDate < curStart) {
      alerts.push('Última avaliação corporal foi há mais de 7 dias.');
      actions.push('Faça uma nova pesagem em jejum esta semana para acompanhar a tendência real.');
    } else if (body.weightDelta !== null) {
      if (body.bodyFatDelta !== null && body.bodyFatDelta < -0.2 && (body.muscleDelta ?? 0) >= 0) {
        strengths.push(
          `Sinal claro de recomposição corporal: gordura ${body.bodyFatDelta}% e massa muscular ${body.muscleDelta !== null && body.muscleDelta >= 0 ? `+${body.muscleDelta}` : body.muscleDelta} kg.`
        );
      } else if (nutritionGoals.goalType === 'cutting' && body.weightDelta > 0.3) {
        alerts.push(`Peso subiu +${body.weightDelta} kg apesar da meta de cutting.`);
        actions.push('Revise calorias líquidas/lanches ou aumente o gasto diário com +15 min de cardio.');
      } else if (nutritionGoals.goalType === 'hipertrofia' && body.weightDelta < -0.4) {
        alerts.push(`Peso caiu ${body.weightDelta} kg apesar da meta de hipertrofia.`);
        actions.push('Considere aumentar cerca de 150–250 kcal/dia (principalmente carboidratos) para sustentar ganho de massa.');
      }
    }
  } else {
    actions.push('Registre peso, % de gordura e massa muscular em Nutrição → Corpo & Saúde.');
  }

  if (actions.length === 0) {
    actions.push('Mantenha a consistência atual e busque pequenas progressões de carga ou repetição nas séries principais.');
  }

  const summary = !hasData
    ? 'Registre treinos, cardio, refeições ou medidas corporais para liberar sua análise semanal personalizada.'
    : score >= 80
      ? `Semana sólida (${score}/100)! Você manteve ótima consistência e está no ritmo certo para evoluir.`
      : score >= 60
        ? `Boa semana (${score}/100). Alguns ajustes pontuais em cardio, dieta ou volume vão acelerar seus resultados.`
        : `Semana abaixo do potencial (${score}/100). Foque nos próximos passos abaixo para recuperar a consistência.`;

  return {
    hasData,
    periodLabel: `${formatShortBR(curStart)} – ${formatShortBR(curEnd)}`,
    prevPeriodLabel: `${formatShortBR(prevStart)} – ${formatShortBR(prevEnd)}`,
    score,
    rating,
    summary,
    current,
    previous,
    volumeDeltaPct,
    cardioDeltaMin,
    body,
    strengths,
    alerts,
    actions,
  };
}
