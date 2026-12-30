import {
  BodyMetric,
  CardioLog,
  CardioType,
  FoodItem,
  MealType,
  MoodOption,
  NutritionGoals,
  NutritionLog,
  SubstituteOption,
  WorkoutRecord,
  WorkoutSplit,
} from '../types';

export const STORAGE_KEY = 'irontrack_v2_data';

export const CARDIO_METS: Record<CardioType, number> = {
  'Esteira (Caminhada)': 3.8,
  'Esteira (Corrida)': 9.0,
  'Bicicleta Ergométrica': 6.8,
  Elíptico: 5.5,
  Escada: 8.8,
  'Corrida Externa': 9.8,
  HIIT: 10.5,
  Natação: 8.0,
  'Beach Tennis': 7.5,
  Futevôlei: 8.0,
  Outro: 5.5,
};

export const MEAL_TYPES: MealType[] = [
  'Café da Manhã',
  'Lanche da Manhã',
  'Almoço',
  'Lanche da Tarde',
  'Jantar',
  'Ceia',
  'Suplementos',
];

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'tired', label: 'Cansado', emoji: '😫' },
  { id: 'low', label: 'Desanimado', emoji: '😕' },
  { id: 'neutral', label: 'Normal', emoji: '😐' },
  { id: 'good', label: 'Bem', emoji: '🙂' },
  { id: 'beast', label: 'No Talento', emoji: '🔥' },
];

export const SET_TYPE_LABELS: Record<'warmup' | 'feeder1' | 'feeder2' | 'working', string> = {
  warmup: 'Aquecimento',
  feeder1: 'Ajuste 1',
  feeder2: 'Ajuste 2',
  working: 'Trabalho',
};

export const DEFAULT_NUTRITION_GOALS: NutritionGoals = {
  goalType: 'hipertrofia',
  bmr: 1791,
  neatKcal: 250,
  calories: 2850,
  protein: 185,
  carbs: 360,
  fat: 72,
  fiber: 34,
  waterMl: 3500,
};

export const WEEKLY_SCHEDULE: Array<{ dayIndex: number; label: string; short: string; splitId: string | null; title: string }> = [
  { dayIndex: 1, label: 'Segunda', short: 'SEG', splitId: 'upper', title: 'Upper' },
  { dayIndex: 2, label: 'Terça', short: 'TER', splitId: 'lower', title: 'Lower' },
  { dayIndex: 3, label: 'Quarta', short: 'QUA', splitId: null, title: 'Descanso' },
  { dayIndex: 4, label: 'Quinta', short: 'QUI', splitId: 'pull', title: 'Pull' },
  { dayIndex: 5, label: 'Sexta', short: 'SEX', splitId: 'push', title: 'Push' },
  { dayIndex: 6, label: 'Sábado', short: 'SÁB', splitId: 'legs', title: 'Legs' },
  { dayIndex: 0, label: 'Domingo', short: 'DOM', splitId: null, title: 'Descanso' },
];

export const MUSCLE_GROUP_SUBSTITUTES: Record<string, SubstituteOption[]> = {
  'Peitoral Superior': [
    { name: 'Crossover na polia baixa', videoUrl: 'https://www.youtube.com/watch?v=M1N804yWA-8' },
    { name: 'Crucifixo inclinado cabo', videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ' },
    { name: 'Crucifixo inclinado com halteres', videoUrl: 'https://www.youtube.com/watch?v=89Y2g0W0E9o' },
    { name: 'Supino inclinado máquina ou halteres', videoUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8' },
    { name: 'Supino inclinado no Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ' },
    { name: 'Voador (Peck Deck)', videoUrl: 'https://www.youtube.com/watch?v=Z57CtFmRMxA' },
  ],
  Peitoral: [
    { name: 'Supino reto máquina ou Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ' },
    { name: 'Supino reto com halteres', videoUrl: 'https://www.youtube.com/watch?v=VmB1G1K7v94' },
    { name: 'Supino reto com barra', videoUrl: 'https://www.youtube.com/watch?v=rT7DgCr-3pg' },
    { name: 'Voador', videoUrl: 'https://www.youtube.com/watch?v=Z57CtFmRMxA' },
    { name: 'Crossover na polia média', videoUrl: 'https://www.youtube.com/watch?v=taI4XduLpTk' },
    { name: 'Crucifixo reto com halteres', videoUrl: 'https://www.youtube.com/watch?v=eozdVDA78K0' },
  ],
  'Costas (Largura)': [
    { name: 'Pulley frente aberto', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc' },
    { name: 'Pulley frente triângulo', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc' },
    { name: 'Barra fixa / Graviton', videoUrl: 'https://www.youtube.com/watch?v=eGo4IYlbE5g' },
    { name: 'Puxador articulado', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc' },
    { name: 'Pulldown na polia com corda', videoUrl: 'https://www.youtube.com/watch?v=wcVDItawocI' },
  ],
  'Costas (Espessura)': [
    { name: 'Remada baixa triângulo', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74' },
    { name: 'Remada curvada', videoUrl: 'https://www.youtube.com/watch?v=kBWAon7ItDw' },
    { name: 'Remada baixa pegada aberta', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74' },
    { name: 'Serrote', videoUrl: 'https://www.youtube.com/watch?v=pYcpY20QaE8' },
    { name: 'Remada cavalinho (T-Bar)', videoUrl: 'https://www.youtube.com/watch?v=j3Igk5nyZE4' },
    { name: 'Remada máquina articulada', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74' },
  ],
  'Ombro Lateral': [
    { name: 'Elevação lateral sentado', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo' },
    { name: 'Elevação lateral máquina ou cabo unilateral', videoUrl: 'https://www.youtube.com/watch?v=PPrzBWZDOhA' },
    { name: 'Elevação lateral em pé com halteres', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo' },
    { name: 'Elevação lateral na polia', videoUrl: 'https://www.youtube.com/watch?v=PPrzBWZDOhA' },
    { name: 'Desenvolvimento com halteres', videoUrl: 'https://www.youtube.com/watch?v=qEwKCR5JCog' },
  ],
  Bíceps: [
    { name: 'Rosca direta banco 45 graus', videoUrl: 'https://www.youtube.com/watch?v=soxrZlIl35U' },
    { name: 'Rosca direta cabo', videoUrl: 'https://www.youtube.com/watch?v=NFzTWp2qpiE' },
    { name: 'Rosca direta com barra W', videoUrl: 'https://www.youtube.com/watch?v=kwG2ipFRgfo' },
    { name: 'Rosca alternada com halteres', videoUrl: 'https://www.youtube.com/watch?v=sAq_ocpRh_I' },
    { name: 'Rosca Scott máquina ou barra', videoUrl: 'https://www.youtube.com/watch?v=fIWP-FRFNU0' },
    { name: 'Rosca martelo', videoUrl: 'https://www.youtube.com/watch?v=zC3nLlEvin4' },
  ],
  Tríceps: [
    { name: 'Tríceps francês com corda', videoUrl: 'https://www.youtube.com/watch?v=YbX7Wd8jQ-Q' },
    { name: 'Tríceps polia alta', videoUrl: 'https://www.youtube.com/watch?v=2-LAMcpzODU' },
    { name: 'Tríceps testa com barra W', videoUrl: 'https://www.youtube.com/watch?v=d_KZxkY_0cM' },
    { name: 'Tríceps corda na polia', videoUrl: 'https://www.youtube.com/watch?v=vB5OHsJ3EME' },
    { name: 'Tríceps mergulho na máquina', videoUrl: 'https://www.youtube.com/watch?v=6kALZikXxLc' },
  ],
  Quadríceps: [
    { name: 'Agachamento no Smith', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo' },
    { name: 'Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo' },
    { name: 'Agachamento Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo' },
    { name: 'Leg 45', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ' },
    { name: 'Agachamento livre com barra', videoUrl: 'https://www.youtube.com/watch?v=ultWZbUMPL8' },
    { name: 'Extensor', videoUrl: 'https://www.youtube.com/watch?v=YyvSfVjQeL0' },
    { name: 'Agachamento búlgaro', videoUrl: 'https://www.youtube.com/watch?v=2C-uNgKwPLE' },
    { name: 'Leg Press horizontal', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ' },
  ],
  'Posterior de Coxa': [
    { name: 'Flexor sentado', videoUrl: 'https://www.youtube.com/watch?v=Orxowest56U' },
    { name: 'Flexor deitado', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs' },
    { name: 'Stiff', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA' },
    { name: 'Levantamento terra romeno (RDL)', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA' },
    { name: 'Flexor em pé unilateral', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs' },
  ],
  Glúteos: [
    { name: 'Elevação de quadril', videoUrl: 'https://www.youtube.com/watch?v=xDmFkJxPzeM' },
    { name: 'Elevação pélvica máquina', videoUrl: 'https://www.youtube.com/watch?v=xDmFkJxPzeM' },
    { name: 'Cadeira abdutora', videoUrl: 'https://www.youtube.com/watch?v=G_8LItOiZ0Q' },
    { name: 'Afundo / Avanço com halteres', videoUrl: 'https://www.youtube.com/watch?v=QOVaHwm-Q6U' },
    { name: 'Stiff com halteres', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA' },
  ],
};

export const DEFAULT_SPLITS: WorkoutSplit[] = [
  {
    id: 'upper',
    name: 'Upper',
    focus: '',
    exercises: [
      { id: 'u1', name: 'Supino inclinado máquina ou halteres', videoUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8', targetSets: 3, targetReps: '8-10' },
      { id: 'u2', name: 'Crucifixo inclinado cabo', videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ', targetSets: 3, targetReps: '10-12' },
      { id: 'u3', name: 'Pulley frente aberto', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc', targetSets: 3, targetReps: '8-12' },
      { id: 'u4', name: 'Remada baixa triângulo', videoUrl: 'https://www.youtube.com/watch?v=GZbfZ033f74', targetSets: 3, targetReps: '10-12' },
      { id: 'u5', name: 'Elevação lateral sentado', videoUrl: 'https://www.youtube.com/watch?v=3VcKaXpzqRo', targetSets: 3, targetReps: '12-15' },
      { id: 'u6', name: 'Rosca direta cabo', videoUrl: 'https://www.youtube.com/watch?v=NFzTWp2qpiE', targetSets: 2, targetReps: '10-12' },
      { id: 'u7', name: 'Tríceps francês com corda', videoUrl: 'https://www.youtube.com/watch?v=YbX7Wd8jQ-Q', targetSets: 2, targetReps: '10-12' },
    ],
  },
  {
    id: 'lower',
    name: 'Lower',
    focus: '',
    exercises: [
      { id: 'l1', name: 'Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo', targetSets: 3, targetReps: '8-10' },
      { id: 'l2', name: 'Leg 45', videoUrl: 'https://www.youtube.com/watch?v=IZxyjW7MPJQ', targetSets: 3, targetReps: '10-12' },
      { id: 'l3', name: 'Extensor', videoUrl: 'https://www.youtube.com/watch?v=YyvSfVjQeL0', targetSets: 3, targetReps: '12-15' },
      { id: 'l4', name: 'Flexor sentado', videoUrl: 'https://www.youtube.com/watch?v=Orxowest56U', targetSets: 3, targetReps: '10-12' },
      { id: 'l5', name: 'Stiff', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA', targetSets: 3, targetReps: '8-10' },
      { id: 'l6', name: 'Elevação de quadril', videoUrl: 'https://www.youtube.com/watch?v=xDmFkJxPzeM', targetSets: 3, targetReps: '10-12' },
    ],
  },
  {
    id: 'pull',
    name: 'Pull',
    focus: '',
    exercises: [
      { id: 'pu1', name: 'Pulley frente triângulo', videoUrl: 'https://www.youtube.com/watch?v=CAwf7n6Luuc', targetSets: 3, targetReps: '8-12' },
      { id: 'pu2', name: 'Remada curvada', videoUrl: 'https://www.youtube.com/watch?v=kBWAon7ItDw', targetSets: 3, targetReps: '8-10' },
      { id: 'pu3', name: 'Serrote', videoUrl: 'https://www.youtube.com/watch?v=pYcpY20QaE8', targetSets: 3, targetReps: '10-12' },
      { id: 'pu4', name: 'Pulldown na polia com corda', videoUrl: 'https://www.youtube.com/watch?v=wcVDItawocI', targetSets: 3, targetReps: '12-15' },
      { id: 'pu5', name: 'Rosca direta banco 45 graus', videoUrl: 'https://www.youtube.com/watch?v=soxrZlIl35U', targetSets: 3, targetReps: '10-12' },
      { id: 'pu6', name: 'Rosca martelo', videoUrl: 'https://www.youtube.com/watch?v=zC3nLlEvin4', targetSets: 2, targetReps: '10-12' },
    ],
  },
  {
    id: 'push',
    name: 'Push',
    focus: '',
    exercises: [
      { id: 'ps1', name: 'Supino reto máquina ou Smith', videoUrl: 'https://www.youtube.com/watch?v=xUm0BiZCWlQ', targetSets: 3, targetReps: '6-10' },
      { id: 'ps2', name: 'Crucifixo inclinado cabo', videoUrl: 'https://www.youtube.com/watch?v=WEM9FCIPlxQ', targetSets: 3, targetReps: '10-12' },
      { id: 'ps3', name: 'Voador', videoUrl: 'https://www.youtube.com/watch?v=Z57CtFmRMxA', targetSets: 3, targetReps: '12-15' },
      { id: 'ps4', name: 'Desenvolvimento com halteres', videoUrl: 'https://www.youtube.com/watch?v=qEwKCR5JCog', targetSets: 3, targetReps: '8-10' },
      { id: 'ps5', name: 'Elevação lateral máquina ou cabo unilateral', videoUrl: 'https://www.youtube.com/watch?v=PPrzBWZDOhA', targetSets: 3, targetReps: '12-15' },
      { id: 'ps6', name: 'Tríceps polia alta', videoUrl: 'https://www.youtube.com/watch?v=2-LAMcpzODU', targetSets: 3, targetReps: '10-12' },
    ],
  },
  {
    id: 'legs',
    name: 'Legs',
    focus: '',
    exercises: [
      { id: 'lg1', name: 'Levantamento terra romeno (RDL)', videoUrl: 'https://www.youtube.com/watch?v=jEy_czb3RKA', targetSets: 3, targetReps: '8-10' },
      { id: 'lg2', name: 'Flexor deitado', videoUrl: 'https://www.youtube.com/watch?v=1Tq3QdYUuHs', targetSets: 3, targetReps: '10-12' },
      { id: 'lg3', name: 'Hack', videoUrl: 'https://www.youtube.com/watch?v=0tn5K9NlCfo', targetSets: 3, targetReps: '8-12' },
      { id: 'lg4', name: 'Agachamento búlgaro', videoUrl: 'https://www.youtube.com/watch?v=2C-uNgKwPLE', targetSets: 2, targetReps: '10-12' },
      { id: 'lg5', name: 'Extensor', videoUrl: 'https://www.youtube.com/watch?v=YyvSfVjQeL0', targetSets: 3, targetReps: '12-15' },
      { id: 'lg6', name: 'Cadeira abdutora', videoUrl: 'https://www.youtube.com/watch?v=G_8LItOiZ0Q', targetSets: 3, targetReps: '12-15' },
    ],
  },
];

export const DEFAULT_FOODS: FoodItem[] = [
  { id: 'frango', name: 'Peito de frango grelhado', measureLabel: '1 filé médio (120g)', gramsPerMeasure: 120, kcal: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
  { id: 'arroz', name: 'Arroz branco cozido', measureLabel: '1 col. servir (45g)', gramsPerMeasure: 45, kcal: 128, protein: 2.5, carbs: 28, fat: 0.3, fiber: 1.6 },
  { id: 'feijao', name: 'Feijão carioca cozido', measureLabel: '1 concha (80g)', gramsPerMeasure: 80, kcal: 76, protein: 4.8, carbs: 13.6, fat: 0.5, fiber: 8.5 },
  { id: 'ovo', name: 'Ovo inteiro cozido', measureLabel: '1 unidade (50g)', gramsPerMeasure: 50, kcal: 146, protein: 13, carbs: 0.6, fat: 9.5, fiber: 0 },
  { id: 'whey', name: 'Whey Protein concentrado', measureLabel: '1 scoop (30g)', gramsPerMeasure: 30, kcal: 400, protein: 80, carbs: 8, fat: 5, fiber: 0 },
  { id: 'aveia', name: 'Aveia em flocos', measureLabel: '1 col. sopa (15g)', gramsPerMeasure: 15, kcal: 394, protein: 13.9, carbs: 66.6, fat: 8.5, fiber: 9.1 },
  { id: 'banana', name: 'Banana prata', measureLabel: '1 unidade (70g)', gramsPerMeasure: 70, kcal: 98, protein: 1.3, carbs: 26, fat: 0.1, fiber: 2.0 },
  { id: 'pao', name: 'Pão integral', measureLabel: '1 fatia (25g)', gramsPerMeasure: 25, kcal: 253, protein: 9.4, carbs: 49.9, fat: 3.7, fiber: 6.9 },
  { id: 'patinho', name: 'Patinho moído cozido', measureLabel: '1 col. servir (100g)', gramsPerMeasure: 100, kcal: 219, protein: 35.9, carbs: 0, fat: 7.3, fiber: 0 },
  { id: 'batata', name: 'Batata doce cozida', measureLabel: '1 unidade média (130g)', gramsPerMeasure: 130, kcal: 77, protein: 0.6, carbs: 18.4, fat: 0.1, fiber: 2.2 },
  { id: 'azeite', name: 'Azeite de oliva extra virgem', measureLabel: '1 col. sopa (13g)', gramsPerMeasure: 13, kcal: 884, protein: 0, carbs: 0, fat: 100, fiber: 0 },
  { id: 'iogurte', name: 'Iogurte natural desnatado', measureLabel: '1 pote (170g)', gramsPerMeasure: 170, kcal: 41, protein: 3.8, carbs: 5.8, fat: 0.3, fiber: 0 },
  { id: 'pasta', name: 'Pasta de amendoim integral', measureLabel: '1 col. sopa (15g)', gramsPerMeasure: 15, kcal: 588, protein: 25, carbs: 20, fat: 50, fiber: 6 },
  { id: 'salada', name: 'Brócolis cozido', measureLabel: '1 xícara (90g)', gramsPerMeasure: 90, kcal: 35, protein: 2.4, carbs: 7.2, fat: 0.4, fiber: 3.3 },
  { id: 'granola', name: 'Granola', measureLabel: '1 col. sopa (20g)', gramsPerMeasure: 20, kcal: 421, protein: 9.0, carbs: 71.0, fat: 11.2, fiber: 7.0 },
  { id: 'mamao', name: 'Mamão', measureLabel: '1 fatia média (140g)', gramsPerMeasure: 140, kcal: 40, protein: 0.5, carbs: 10.4, fat: 0.1, fiber: 1.0 },
  { id: 'maca', name: 'Maçã', measureLabel: '1 unidade média (130g)', gramsPerMeasure: 130, kcal: 56, protein: 0.3, carbs: 15.2, fat: 0, fiber: 1.3 },
  { id: 'kiwi', name: 'Kiwi', measureLabel: '1 unidade média (76g)', gramsPerMeasure: 76, kcal: 51, protein: 1.3, carbs: 11.5, fat: 0.6, fiber: 2.7 },
  { id: 'uva', name: 'Uva', measureLabel: '1 cacho pequeno (100g)', gramsPerMeasure: 100, kcal: 53, protein: 0.7, carbs: 13.6, fat: 0.2, fiber: 0.9 },
  { id: 'mel', name: 'Mel', measureLabel: '1 col. sopa (15g)', gramsPerMeasure: 15, kcal: 309, protein: 0, carbs: 84.0, fat: 0, fiber: 0 },
  { id: 'hamburguer_caseiro', name: 'Bife de hambúrguer (caseiro)', measureLabel: '1 unidade (120g)', gramsPerMeasure: 120, kcal: 215, protein: 26.0, carbs: 0.5, fat: 12.0, fiber: 0 },
  { id: 'pizza', name: 'Pizza (mussarela)', measureLabel: '1 fatia média (100g)', gramsPerMeasure: 100, kcal: 266, protein: 11.4, carbs: 33.0, fat: 9.7, fiber: 2.0 },
  { id: 'coca_zero', name: 'Coca-Cola Zero', measureLabel: '1 lata (350ml)', gramsPerMeasure: 350, kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  { id: 'suco_uva', name: 'Suco integral de uva', measureLabel: '1 copo (200ml)', gramsPerMeasure: 200, kcal: 62, protein: 0.4, carbs: 15.0, fat: 0, fiber: 0.2 },
];

export const createInitialBodyMetrics = (): BodyMetric[] => [];

export const createInitialHistory = (): WorkoutRecord[] => [];

export const createInitialCardio = (): CardioLog[] => [];

export const createInitialNutrition = (): NutritionLog[] => [];

