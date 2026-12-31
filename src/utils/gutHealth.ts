import {
  BodyMetric,
  CardioLog,
  NutritionGoals,
  NutritionLog,
  WorkoutRecord,
} from '../types';
import { computeWorkoutMetrics, formatDateBR } from './metrics';

export type GutStatus = 'Ótimo' | 'Equilibrado' | 'Atenção' | 'Alerta' | 'Sem dados';
export type GutTone = 'emerald' | 'sky' | 'amber' | 'rose';

export interface GutPillar {
  id: string;
  label: string;
  score: number;
  valueLabel: string;
  targetLabel: string;
  tone: GutTone;
}

export interface GutInsight {
  text: string;
  tone: 'positive' | 'info' | 'warning' | 'alert';
}

export interface GutTrendPoint {
  date: string;
  shortLabel: string;
  score: number | null;
  status: GutStatus;
  hasObservation: boolean;
}

export interface GutDailyAnalysis {
  date: string;
  hasData: boolean;
  score: number;
  status: GutStatus;
  tone: GutTone;
  predictionTitle: string;
  predictionDetail: string;
  expectedEffect: string;
  pillars: GutPillar[];
  insights: GutInsight[];
  observation: string;
  observationTags: string[];
  trend: GutTrendPoint[];
}

export interface AnalyzeGutParams {
  date: string;
  nutritionLogs: NutritionLog[];
  nutritionGoals: NutritionGoals;
  waterByDate: Record<string, number>;
  history: WorkoutRecord[];
  cardioLogs: CardioLog[];
  bodyMetrics: BodyMetric[];
  gutNotesByDate: Record<string, string>;
  currentWeightKg?: number;
}

const PLANT_FRIENDLY_IDS = new Set([
  'feijao',
  'aveia',
  'banana',
  'pao',
  'batata',
  'salada',
  'granola',
  'mamao',
  'maca',
  'kiwi',
  'uva',
  'pasta',
]);

const FERMENTED_IDS = new Set(['iogurte']);

const HEAVY_FOOD_IDS = new Set(['pizza', 'coca_zero', 'hamburguer_caseiro']);

const PLANT_KEYWORDS = [
  'aveia',
  'banana',
  'mamao',
  'maca',
  'kiwi',
  'uva',
  'laranja',
  'pera',
  'abacate',
  'manga',
  'morango',
  'brocolis',
  'salada',
  'alface',
  'tomate',
  'cenoura',
  'abobrinha',
  'couve',
  'espinafre',
  'legume',
  'feijao',
  'lentilha',
  'grao',
  'batata',
  'mandioca',
  'integral',
  'granola',
  'chia',
  'linhaca',
  'psyllium',
  'castanha',
  'amendoim',
  'noz',
];

const HEAVY_KEYWORDS = [
  'pizza',
  'coca',
  'refri',
  'hamburg',
  'fritur',
  'batata frita',
  'bacon',
  'salsicha',
  'linguica',
  'embutido',
  'salgad',
  'bolo',
  'doce',
  'sorvete',
  'chocolate',
  'cerveja',
  'vinho',
  'alcool',
  'lanche',
];

const FERMENTED_KEYWORDS = ['iogurte', 'kefir', 'kombucha', 'coalhada', 'kimchi'];

const normalizeText = (raw: string): string =>
  raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const shiftISO = (baseISO: string, deltaDays: number): string => {
  const [y, m, d] = baseISO.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

const shortDayLabel = (iso: string): string => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return names[dt.getDay()];
};

const scoreToTone = (score: number): GutTone => {
  if (score >= 80) return 'emerald';
  if (score >= 62) return 'sky';
  if (score >= 42) return 'amber';
  return 'rose';
};

const scoreToStatus = (score: number, hasData: boolean): GutStatus => {
  if (!hasData) return 'Sem dados';
  if (score >= 80) return 'Ótimo';
  if (score >= 62) return 'Equilibrado';
  if (score >= 42) return 'Atenção';
  return 'Alerta';
};

const isPlantFood = (log: NutritionLog): boolean => {
  if (PLANT_FRIENDLY_IDS.has(log.foodId)) return true;
  if (log.fiber >= 2.0) return true;
  const name = normalizeText(log.foodName);
  return PLANT_KEYWORDS.some((kw) => name.includes(kw));
};

const isFermentedFood = (log: NutritionLog): boolean => {
  if (FERMENTED_IDS.has(log.foodId)) return true;
  const name = normalizeText(log.foodName);
  return FERMENTED_KEYWORDS.some((kw) => name.includes(kw));
};

const IRRITANT_KEYWORDS = [
  'coca',
  'refri',
  'energetico',
  'cafe',
  'cerveja',
  'vinho',
  'alcool',
  'pimenta',
  'picante',
  'adoçante',
  'adocante',
  'diet',
  'light',
];

const isIrritantItem = (log: NutritionLog): boolean => {
  if (log.foodId === 'coca_zero') return true;
  const name = normalizeText(log.foodName);
  return IRRITANT_KEYWORDS.some((kw) => name.includes(kw));
};

const isHeavyFood = (log: NutritionLog): boolean => {
  if (HEAVY_FOOD_IDS.has(log.foodId)) return true;
  const name = normalizeText(log.foodName);
  return HEAVY_KEYWORDS.some((kw) => name.includes(kw));
};

interface ObservationSignals {
  tags: string[];
  slow: boolean;
  loose: boolean;
  gas: boolean;
  reflux: boolean;
  meds: boolean;
  stressOrSleep: boolean;
  coffeeOrAlcohol: boolean;
  normal: boolean;
  scoreDelta: number;
}

const parseObservation = (raw: string): ObservationSignals => {
  const n = normalizeText(raw);
  const signals: ObservationSignals = {
    tags: [],
    slow: false,
    loose: false,
    gas: false,
    reflux: false,
    meds: false,
    stressOrSleep: false,
    coffeeOrAlcohol: false,
    normal: false,
    scoreDelta: 0,
  };
  if (!n) return signals;

  if (/(preso|constipa|ressecad|dificuldad|duro|dura|travad|nao fui|sem ir|3 dias|2 dias)/.test(n)) {
    signals.slow = true;
    signals.tags.push('Trânsito lento');
    signals.scoreDelta -= 12;
  }
  if (/(mole|solto|diarreia|liquido|liquida|urgenc|desarranj)/.test(n)) {
    signals.loose = true;
    signals.tags.push('Trânsito acelerado');
    signals.scoreDelta -= 12;
  }
  if (/(estufad|incha|gases|distens|flatulenc|cheio|barriga dura|colica|dor)/.test(n)) {
    signals.gas = true;
    signals.tags.push('Gases / estufamento');
    signals.scoreDelta -= 8;
  }
  if (/(azia|reflux|queima|enjoo|nausea|ma digest|indigest|pesad)/.test(n)) {
    signals.reflux = true;
    signals.tags.push('Desconforto digestivo');
    signals.scoreDelta -= 8;
  }
  if (/(antibiotic|remedio|medicament|suplemento novo|antiinflam)/.test(n)) {
    signals.meds = true;
    signals.tags.push('Medicação');
    signals.scoreDelta -= 5;
  }
  if (/(estress|ansios|dormi mal|pouco sono|sem dormir|cansad|nervos)/.test(n)) {
    signals.stressOrSleep = true;
    signals.tags.push('Sono / estresse');
    signals.scoreDelta -= 5;
  }
  if (/(cafe|alcool|cerveja|vinho|bebi|vodka|whisky|energetico)/.test(n)) {
    signals.coffeeOrAlcohol = true;
    signals.tags.push('Café / álcool');
    signals.scoreDelta -= 4;
  }
  if (/(normal|regular|tranquil|otimo|bem|leve|perfeit|certinho)/.test(n) && !signals.slow && !signals.loose && !signals.gas) {
    signals.normal = true;
    signals.tags.push('Evolução positiva');
    signals.scoreDelta += 6;
  }

  return signals;
};

const computeDayCore = (params: AnalyzeGutParams, targetDate: string) => {
  const {
    nutritionLogs,
    nutritionGoals,
    waterByDate,
    history,
    cardioLogs,
    bodyMetrics,
    gutNotesByDate,
    currentWeightKg = 75,
  } = params;

  const start7 = shiftISO(targetDate, -6);
  const dayLogs = nutritionLogs.filter((l) => l.date.slice(0, 10) === targetDate);
  const weekLogs = nutritionLogs.filter((l) => {
    const d = l.date.slice(0, 10);
    return d >= start7 && d <= targetDate;
  });

  const waterMl = waterByDate[targetDate] || 0;
  const observation = (gutNotesByDate[targetDate] || '').trim();
  const prevObsDate1 = shiftISO(targetDate, -1);
  const prevObsDate2 = shiftISO(targetDate, -2);
  const recentObs: Array<{ date: string; text: string }> = [prevObsDate1, prevObsDate2]
    .map((d) => ({ date: d, text: (gutNotesByDate[d] || '').trim() }))
    .filter((o) => o.text.length > 0);

  const dayWorkouts = history.filter((h) => h.date.slice(0, 10) === targetDate);
  const weekWorkouts = history.filter((h) => {
    const d = h.date.slice(0, 10);
    return d >= start7 && d <= targetDate;
  });
  const dayCardios = cardioLogs.filter((c) => c.date.slice(0, 10) === targetDate);
  const weekCardios = cardioLogs.filter((c) => {
    const d = c.date.slice(0, 10);
    return d >= start7 && d <= targetDate;
  });

  const hasData =
    dayLogs.length > 0 ||
    waterMl > 0 ||
    dayWorkouts.length > 0 ||
    dayCardios.length > 0 ||
    observation.length > 0;

  if (!hasData) {
    return {
      hasData: false,
      score: 0,
      status: 'Sem dados' as GutStatus,
      tone: 'sky' as GutTone,
      predictionTitle: 'Aguardando registros do dia',
      predictionDetail: 'Registre refeições, água, treino ou uma observação para gerar a previsão do trânsito intestinal.',
      expectedEffect: 'Sem dados suficientes',
      pillars: [] as GutPillar[],
      insights: [
        {
          text: `Ainda não há registros em ${formatDateBR(targetDate)}. Assim que você lançar alimentos ou água, a previsão diária é calculada automaticamente.`,
          tone: 'info' as const,
        },
      ],
      observation,
      observationTags: [] as string[],
    };
  }

  // Totals
  const kcal = dayLogs.reduce((acc, l) => acc + (Number(l.kcal) || 0), 0);
  const proteinG = dayLogs.reduce((acc, l) => acc + (Number(l.protein) || 0), 0);
  const fatG = dayLogs.reduce((acc, l) => acc + (Number(l.fat) || 0), 0);
  const fiberG = dayLogs.reduce((acc, l) => acc + (Number(l.fiber) || 0), 0);

  const fiberTarget = Math.max(20, Number(nutritionGoals.fiber) || 30);
  const waterTarget = Math.max(1800, Number(nutritionGoals.waterMl) || 3000);
  const fiberDensity = kcal > 0 ? (fiberG / kcal) * 1000 : 0; // ideal >= 14 g/1000 kcal
  const waterPerFiber = fiberG > 0 ? waterMl / fiberG : waterMl >= waterTarget * 0.7 ? 120 : 0;
  const proteinPerFiber = fiberG > 0 ? proteinG / fiberG : proteinG > 0 ? 30 : 0;

  // Late-night share (Jantar + Ceia)
  const lateKcal = dayLogs
    .filter((l) => l.meal === 'Jantar' || l.meal === 'Ceia')
    .reduce((acc, l) => acc + (Number(l.kcal) || 0), 0);
  const lateShare = kcal > 0 ? lateKcal / kcal : 0;

  // Food diversity & quality
  const uniqueFoods7d = new Set(weekLogs.map((l) => normalizeText(l.foodName))).size;
  const plantFoods7d = new Set(weekLogs.filter(isPlantFood).map((l) => normalizeText(l.foodName))).size;
  const fermentedToday = dayLogs.some(isFermentedFood);
  const heavyItemsToday = dayLogs.filter(isHeavyFood);
  const heavyCount7d = weekLogs.filter(isHeavyFood).length;
  const irritantItemsToday = dayLogs.filter(isIrritantItem);
  const dayCardioMin = dayCardios.reduce((acc, c) => acc + (Number(c.duration) || 0), 0);

  // Physical stimulus
  const cardioMin7d = weekCardios.reduce((acc, c) => acc + (Number(c.duration) || 0), 0);
  const heavyDaysSet = new Set(
    weekWorkouts
      .filter((w) => (w.demand?.level || computeWorkoutMetrics(w, currentWeightKg).demand.level) === 'Pesado')
      .map((w) => w.date.slice(0, 10))
  );
  const consecutiveHeavy =
    heavyDaysSet.has(targetDate) &&
    heavyDaysSet.has(shiftISO(targetDate, -1)) &&
    heavyDaysSet.has(shiftISO(targetDate, -2));
  const lowMoodToday = dayWorkouts.some((w) => w.moodAfter === 'tired' || w.moodAfter === 'low');

  // Weight fluctuation (<=3 days)
  const sortedBody = [...bodyMetrics]
    .filter((b) => b.date.slice(0, 10) <= targetDate)
    .sort((a, b) => a.date.localeCompare(b.date));
  let weightSwingPct = 0;
  let weightSwingKg = 0;
  if (sortedBody.length >= 2) {
    const latest = sortedBody[sortedBody.length - 1];
    const prev = sortedBody[sortedBody.length - 2];
    const dLatest = new Date(latest.date.slice(0, 10)).getTime();
    const dPrev = new Date(prev.date.slice(0, 10)).getTime();
    const diffDays = Math.abs(dLatest - dPrev) / 86400000;
    if (diffDays <= 4 && prev.weight > 0) {
      weightSwingKg = Number((latest.weight - prev.weight).toFixed(1));
      weightSwingPct = Math.abs((latest.weight - prev.weight) / prev.weight) * 100;
    }
  }

  // Pillar scores (0-100)
  let fiberScore = dayLogs.length === 0 ? 50 : Math.min(100, Math.round((fiberG / fiberTarget) * 100));
  if (dayLogs.length > 0 && fiberDensity >= 14) {
    fiberScore = Math.min(100, fiberScore + 8);
  }

  let hydrationScore: number;
  if (waterMl === 0 && dayLogs.length === 0) {
    hydrationScore = 50;
  } else {
    const goalRatio = Math.min(1, waterMl / waterTarget);
    const fiberRatio = fiberG >= 15 ? Math.min(1, waterPerFiber / 100) : Math.min(1, waterMl / (waterTarget * 0.8));
    hydrationScore = Math.round((goalRatio * 0.55 + fiberRatio * 0.45) * 100);
  }

  let balanceScore: number;
  if (dayLogs.length === 0) {
    balanceScore = 50;
  } else {
    // Ideal protein:fiber <= 6.5; >12 heavily penalizes
    if (proteinPerFiber <= 6.5) balanceScore = 95;
    else if (proteinPerFiber <= 9) balanceScore = 76;
    else if (proteinPerFiber <= 12) balanceScore = 58;
    else balanceScore = 36;
    if (heavyItemsToday.length >= 2) balanceScore -= 18;
    else if (heavyItemsToday.length === 1) balanceScore -= 8;
    if (fatG > 110) balanceScore -= 8;
    if (lateShare > 0.55 && kcal > 1200) balanceScore -= 8;
    if (fermentedToday) balanceScore += 6;
    balanceScore = Math.max(15, Math.min(100, balanceScore));
  }

  const diversityScore =
    weekLogs.length === 0
      ? 50
      : Math.max(
          20,
          Math.min(
            100,
            Math.round((Math.min(uniqueFoods7d, 14) / 14) * 55 + (Math.min(plantFoods7d, 8) / 8) * 45)
          )
        );

  let movementScore = Math.min(
    100,
    Math.round(
      (Math.min(cardioMin7d, 120) / 120) * 50 +
        (Math.min(weekWorkouts.length, 4) / 4) * 50
    )
  );
  if (consecutiveHeavy) movementScore = Math.max(25, movementScore - 20);
  if (lowMoodToday) movementScore = Math.max(20, movementScore - 10);

  // Observation parsing
  const obs = parseObservation(observation);

  // Weighted total score
  let score = Math.round(
    fiberScore * 0.25 +
      hydrationScore * 0.25 +
      balanceScore * 0.2 +
      diversityScore * 0.15 +
      movementScore * 0.15
  );
  score = Math.max(0, Math.min(100, score + obs.scoreDelta));

  const tone = scoreToTone(score);
  const status = scoreToStatus(score, true);

  // Automatic risk factors for accelerated transit / GI irritation (distinct from confirmed diarrhea report)
  const looseAutoReasons: string[] = [];
  const fatPct = kcal >= 1200 ? (fatG * 9) / kcal : 0;
  if (fatG > 110 || fatPct > 0.38) {
    looseAutoReasons.push(`excesso de gordura (${fatG.toFixed(0)} g)`);
  }
  if (irritantItemsToday.length >= 2 || (irritantItemsToday.length >= 1 && obs.coffeeOrAlcohol)) {
    looseAutoReasons.push(`bebidas/itens irritantes (${irritantItemsToday.length}x)`);
  }
  if (fiberG > Math.max(45, fiberTarget * 1.45)) {
    looseAutoReasons.push(`salto alto de fibras (${fiberG.toFixed(1)} g)`);
  }
  if (consecutiveHeavy || dayCardioMin >= 75) {
    looseAutoReasons.push(
      consecutiveHeavy
        ? '3 dias seguidos de treino Pesado'
        : `cardio prolongado (${dayCardioMin} min)`
    );
  }
  const looseRiskAuto =
    looseAutoReasons.length >= 2 ||
    fatG >= 135 ||
    fiberG >= Math.max(52, fiberTarget * 1.7) ||
    irritantItemsToday.length >= 3;

  // Transit prediction (forecast for next 24h)
  const slowRisk =
    obs.slow ||
    (dayLogs.length > 0 && fiberG < fiberTarget * 0.55) ||
    (fiberG >= 22 && waterPerFiber < 75) ||
    (waterMl > 0 && waterMl < waterTarget * 0.55 && dayLogs.length > 0);
  const gasRisk =
    obs.gas ||
    (dayLogs.length > 0 && proteinPerFiber > 11 && proteinG > 90) ||
    heavyItemsToday.length >= 2 ||
    (lateShare > 0.58 && kcal > 1300) ||
    (weightSwingPct >= 1.2 && weightSwingKg > 0);
  const looseConfirmed = obs.loose;
  const refluxRisk = obs.reflux || (lateShare > 0.65 && fatG > 45 && kcal > 1200);

  let predictionTitle = 'Tendência regular e confortável';
  let predictionDetail =
    'A combinação atual de fibras, hidratação e movimento favorece um trânsito intestinal regular nas próximas 24h.';
  let expectedEffect = 'Fezes moldadas e evacuação regular';

  if (looseConfirmed) {
    predictionTitle = 'Sinal de trânsito acelerado';
    predictionDetail =
      'Sua observação indica fezes mais soltas. Nas próximas 24h, priorize reposição hídrica e refeições leves com menor teor de gordura, café e adoçantes.';
    expectedEffect = 'Fezes soltas / urgência (relatado)';
  } else if (looseRiskAuto) {
    predictionTitle = 'Risco de trânsito acelerado / irritação';
    predictionDetail = `Fatores detectados hoje: ${looseAutoReasons.join(', ')}. Isso não confirma diarreia, mas aumenta a chance de fezes mais amolecidas ou desconforto intestinal nas próximas 24h.`;
    expectedEffect = 'Risco de fezes amolecidas ou urgência leve';
  } else if (slowRisk && gasRisk) {
    predictionTitle = 'Risco de trânsito lento e estufamento';
    predictionDetail =
      'Baixa relação água/fibra ou excesso proteico sem fibras suficientes aumenta a chance de ressecamento e gases. Reforce água e frutas solúveis.';
    expectedEffect = 'Fezes mais firmes, gases e estufamento';
  } else if (slowRisk) {
    predictionTitle = 'Risco de trânsito lento / ressecamento';
    predictionDetail =
      fiberG >= 22 && waterPerFiber < 75
        ? 'Boa ingestão de fibras, mas com água abaixo do ideal para acompanhá-las — isso pode ressecar o bolo fecal.'
        : 'Volume reduzido de fibras ou hidratação no dia tende a deixar o trânsito intestinal mais lento.';
    expectedEffect = 'Fezes mais secas ou intervalo maior entre evacuações';
  } else if (gasRisk) {
    predictionTitle = 'Possível sensação de gases ou estufamento';
    predictionDetail =
      'O perfil do dia (alta proteína frente às fibras, alimentos mais pesados ou concentração noturna) pode gerar fermentação ou distensão leve.';
    expectedEffect = 'Gases, distensão leve ou digestão mais lenta';
  } else if (refluxRisk) {
    predictionTitle = 'Atenção à digestão mais pesada';
    predictionDetail =
      'Refeições maiores à noite ou desconforto relatado pedem um intervalo maior antes de deitar e menor carga de gordura.';
    expectedEffect = 'Esvaziamento gástrico lento / sensação de peso';
  } else if (score < 62) {
    const candidates = [
      { id: 'fiber', label: 'Fibras', score: fiberScore },
      { id: 'hydration', label: 'Água × Fibra', score: hydrationScore },
      { id: 'balance', label: 'Proteína/Fibra', score: balanceScore },
      { id: 'diversity', label: 'Diversidade (7d)', score: diversityScore },
      { id: 'movement', label: 'Estímulo físico', score: movementScore },
    ].sort((a, b) => a.score - b.score);

    const weakest = candidates[0];
    const second = candidates[1];

    if (waterMl === 0 && dayLogs.length > 0) {
      predictionTitle = 'Falta registrar a água do dia';
      predictionDetail = `Sem o consumo de água lançado, não dá para avaliar o risco de ressecamento com precisão. Além disso, o pilar mais baixo hoje é ${weakest.label} (${weakest.score}%).`;
      expectedEffect = 'Previsão parcial (registre a água do dia)';
    } else if (weakest.id === 'fiber') {
      predictionTitle = 'Fibras abaixo do ideal para regular o ritmo';
      predictionDetail = `Você está em ${fiberG.toFixed(1)} g de fibra (meta ${fiberTarget} g). Com menos volume fecal, o intestino tende a ficar mais preguiçoso nas próximas 24–48h${
        second.score < 65 ? ` — reforçado por ${second.label} (${second.score}%).` : '.'
      }`;
      expectedEffect = 'Tendência a ritmo mais lento em 24–48h';
    } else if (weakest.id === 'hydration') {
      predictionTitle = 'Hidratação baixa pode ressecar as fezes';
      predictionDetail = `Com ${waterMl} ml registrados${
        fiberG > 0 ? ` (${Math.round(waterPerFiber)} ml por grama de fibra)` : ''
      }, a tendência é de bolo fecal mais firme e esforço maior${
        second.score < 65 ? `, somado a ${second.label} (${second.score}%).` : '.'
      }`;
      expectedEffect = 'Fezes mais firmes ou ressecadas';
    } else if (weakest.id === 'balance') {
      predictionTitle = 'Digestão mais pesada pela proporção do dia';
      predictionDetail = `A relação proteína/fibra (${proteinPerFiber.toFixed(1)}:1)${
        heavyItemsToday.length > 0 ? ' e itens mais pesados' : ''
      } tende a deixar o esvaziamento gástrico e o trânsito mais lentos${
        second.score < 65 ? `, junto com ${second.label} (${second.score}%).` : '.'
      }`;
      expectedEffect = 'Digestão mais arrastada e possível estufamento';
    } else if (weakest.id === 'diversity') {
      predictionTitle = 'Baixa variedade de fibras na semana';
      predictionDetail = `Apenas ${plantFoods7d} alimento(s) vegetal/fibroso diferente(s) nos últimos 7 dias reduzem o estímulo à microbiota e podem deixar o ritmo irregular${
        second.score < 65 ? ` (também puxado por ${second.label} em ${second.score}%).` : '.'
      }`;
      expectedEffect = 'Ritmo menos previsível (pouca variedade prebiótica)';
    } else {
      predictionTitle = 'Pouco estímulo físico para a motilidade';
      predictionDetail = `${
        consecutiveHeavy
          ? 'Três dias seguidos de treino Pesado podem gerar desconforto gastrointestinal por estresse físico.'
          : `Com ${cardioMin7d} min de cardio e ${weekWorkouts.length} treino(s) em 7 dias, falta estímulo de movimento para acelerar o intestino.`
      }${second.score < 65 ? ` Outro ponto de atenção: ${second.label} (${second.score}%).` : ''}`;
      expectedEffect = consecutiveHeavy
        ? 'Possível desconforto ou sensibilidade intestinal'
        : 'Tendência a trânsito mais lento por baixa motilidade';
    }
  }

  // Actionable daily insights
  const insights: GutInsight[] = [];

  if (observation) {
    if (obs.slow) {
      insights.push({
        text: `Observação considerada ("${observation}"): em quadro de intestino preso, priorize +500–800 ml de água, 1 fruta rica em fibra solúvel (mamão ou kiwi) e 15–20 min de caminhada leve.`,
        tone: 'alert',
      });
    } else if (obs.loose) {
      insights.push({
        text: `Observação considerada ("${observation}"): em trânsito acelerado, reforce a hidratação aos poucos e evite excesso de café, refrigerante zero, gordura e fibras insolúveis por 24h.`,
        tone: 'alert',
      });
    } else if (obs.gas) {
      insights.push({
        text: `Observação considerada ("${observation}"): estufamento/gases costumam reagir bem a fracionar porções proteicas, mastigar com calma e reduzir bebidas gaseificadas hoje.`,
        tone: 'warning',
      });
    } else if (obs.reflux) {
      insights.push({
        text: `Observação considerada ("${observation}"): tente encerrar o jantar pelo menos 2–3h antes de dormir e moderar frituras/molhos pesados.`,
        tone: 'warning',
      });
    } else if (obs.meds) {
      insights.push({
        text: `Observação considerada ("${observation}"): medicações podem alterar temporariamente a flora intestinal — capriche em hidratação, frutas e iogurte natural.`,
        tone: 'warning',
      });
    } else if (obs.stressOrSleep) {
      insights.push({
        text: `Observação considerada ("${observation}"): sono ruim e estresse alteram o eixo intestino-cérebro, podendo prender ou acelerar o intestino mesmo com dieta em dia.`,
        tone: 'info',
      });
    } else if (obs.coffeeOrAlcohol) {
      insights.push({
        text: `Observação considerada ("${observation}"): café e álcool interferem na motilidade e hidratação; compense com água extra ao longo do dia.`,
        tone: 'info',
      });
    } else if (obs.normal) {
      insights.push({
        text: `Observação considerada ("${observation}"): ótimo sinal! O padrão alimentar e de hidratação atual está funcionando bem para o seu intestino.`,
        tone: 'positive',
      });
    } else {
      insights.push({
        text: `Observação registrada e considerada na análise do dia: "${observation}".`,
        tone: 'info',
      });
    }
  } else if (recentObs.length > 0) {
    const last = recentObs[0];
    const lastSignals = parseObservation(last.text);
    if (lastSignals.slow || lastSignals.loose || lastSignals.gas) {
      insights.push({
        text: `Continuidade (${formatDateBR(last.date)}): você anotou "${last.text}". Vale acompanhar se o ajuste de hoje aliviou esse sinal.`,
        tone: 'info',
      });
    }
  }

  if (dayLogs.length > 0) {
    if (fiberG >= fiberTarget * 0.85) {
      insights.push({
        text: `Fibras em ótimo nível (${fiberG.toFixed(1)} g / meta ${fiberTarget} g · ${fiberDensity.toFixed(1)} g/1000 kcal).`,
        tone: 'positive',
      });
    } else if (fiberG < fiberTarget * 0.6) {
      insights.push({
        text: `Fibras abaixo do ideal (${fiberG.toFixed(1)} g de ${fiberTarget} g). Incluir aveia, feijão, brócolis, mamão ou kiwi já aproxima a meta.`,
        tone: 'warning',
      });
    }

    if (fiberG >= 20 && waterPerFiber < 80) {
      insights.push({
        text: `Atenção à proporção água × fibra: ${Math.round(waterPerFiber)} ml por grama de fibra (ideal ≥ 90–100 ml/g). Água insuficiente com muita fibra pode prender o intestino.`,
        tone: 'alert',
      });
    }

    if (proteinPerFiber > 10 && proteinG >= 80) {
      insights.push({
        text: `Relação proteína/fibra elevada (${proteinPerFiber.toFixed(1)}:1). Sem fibras proporcionais, dietas proteicas deixam a digestão mais lenta e aumentam gases.`,
        tone: 'warning',
      });
    }

    if (looseRiskAuto && !looseConfirmed) {
      insights.push({
        text: `Fatores de irritação/trânsito acelerado (${looseAutoReasons.join(', ')}): modere gordura, adoçantes e bebidas gaseificadas hoje e reforce a água aos poucos.`,
        tone: 'warning',
      });
    }

    if (heavyItemsToday.length > 0) {
      const names = Array.from(new Set(heavyItemsToday.map((i) => i.foodName))).slice(0, 2).join(', ');
      insights.push({
        text: `Itens que exigem moderação digestiva hoje (${names}). ${
          heavyCount7d >= 4 ? `Foram ${heavyCount7d} ocorrências nos últimos 7 dias.` : 'Equilibre com fibras e água.'
        }`,
        tone: heavyItemsToday.length >= 2 || heavyCount7d >= 5 ? 'warning' : 'info',
      });
    }

    if (lateShare > 0.55 && kcal > 1200) {
      insights.push({
        text: `${Math.round(lateShare * 100)}% das calorias ficaram entre jantar e ceia — distribuir melhor ao longo do dia reduz sensação de estufamento.`,
        tone: 'info',
      });
    }

    if (fermentedToday) {
      insights.push({
        text: 'Boa escolha: você incluiu alimento fermentado hoje, o que apoia o equilíbrio da microbiota.',
        tone: 'positive',
      });
    }
  } else if (waterMl > 0) {
    insights.push({
      text: `Você registrou ${waterMl} ml de água, mas ainda sem refeições — a previsão fica mais precisa ao lançar os alimentos do dia.`,
      tone: 'info',
    });
  }

  if (weekLogs.length > 0 && plantFoods7d < 4) {
    insights.push({
      text: `Baixa variedade vegetal na semana (${plantFoods7d} tipo(s)). Alternar frutas, aveia, grãos e legumes estimula diversidade intestinal.`,
      tone: 'info',
    });
  } else if (plantFoods7d >= 7) {
    insights.push({
      text: `Boa diversidade vegetal nos últimos 7 dias (${plantFoods7d} alimentos ricos em fibras/plantas).`,
      tone: 'positive',
    });
  }

  if (cardioMin7d >= 90) {
    insights.push({
      text: `Ótimo estímulo à motilidade intestinal com ${cardioMin7d} min de cardio nos últimos 7 dias.`,
      tone: 'positive',
    });
  } else if (cardioMin7d < 30 && weekWorkouts.length < 2) {
    insights.push({
      text: 'Baixo estímulo físico recente: 20–30 min de caminhada já aceleram positivamente o trânsito intestinal.',
      tone: 'info',
    });
  }

  if (consecutiveHeavy) {
    insights.push({
      text: 'Sequência de 3 dias seguidos de treino Pesado — o estresse físico elevado pode causar desconforto gastrointestinal temporário.',
      tone: 'warning',
    });
  }

  if (weightSwingPct >= 1.2 && weightSwingKg > 0) {
    insights.push({
      text: `Alta rápida de peso (+${weightSwingKg.toFixed(1)} kg entre últimas pesagens próximas), sinal frequente de retenção ou estufamento abdominal.`,
      tone: 'info',
    });
  }

  const pillars: GutPillar[] = [
    {
      id: 'fiber',
      label: 'Fibras',
      score: fiberScore,
      valueLabel: `${fiberG.toFixed(1)} g`,
      targetLabel: `meta ${fiberTarget} g`,
      tone: scoreToTone(fiberScore),
    },
    {
      id: 'hydration',
      label: 'Água × Fibra',
      score: hydrationScore,
      valueLabel: fiberG > 0 ? `${Math.round(waterPerFiber)} ml/g` : `${waterMl} ml`,
      targetLabel: fiberG > 0 ? 'ideal ≥ 95 ml/g' : `meta ${waterTarget} ml`,
      tone: scoreToTone(hydrationScore),
    },
    {
      id: 'balance',
      label: 'Equilíbrio Proteína/Fibra',
      score: balanceScore,
      valueLabel: dayLogs.length > 0 && fiberG > 0 ? `${proteinPerFiber.toFixed(1)}:1` : '--',
      targetLabel: 'ideal ≤ 6,5:1',
      tone: scoreToTone(balanceScore),
    },
    {
      id: 'diversity',
      label: 'Diversidade (7d)',
      score: diversityScore,
      valueLabel: `${uniqueFoods7d} itens`,
      targetLabel: `${plantFoods7d} vegetais/frutas`,
      tone: scoreToTone(diversityScore),
    },
    {
      id: 'movement',
      label: 'Estímulo físico (7d)',
      score: movementScore,
      valueLabel: `${cardioMin7d} min`,
      targetLabel: `${weekWorkouts.length} treinos`,
      tone: scoreToTone(movementScore),
    },
  ];

  return {
    hasData: true,
    score,
    status,
    tone,
    predictionTitle,
    predictionDetail,
    expectedEffect,
    pillars,
    insights: insights.slice(0, 6),
    observation,
    observationTags: obs.tags,
  };
};

export const analyzeDailyGutHealth = (params: AnalyzeGutParams): GutDailyAnalysis => {
  const core = computeDayCore(params, params.date);
  const trend: GutTrendPoint[] = [];

  for (let i = -6; i <= 0; i++) {
    const d = shiftISO(params.date, i);
    const dayCore = i === 0 ? core : computeDayCore(params, d);
    trend.push({
      date: d,
      shortLabel: shortDayLabel(d),
      score: dayCore.hasData ? dayCore.score : null,
      status: dayCore.status,
      hasObservation: Boolean((params.gutNotesByDate[d] || '').trim()),
    });
  }

  return {
    date: params.date,
    ...core,
    trend,
  };
};
