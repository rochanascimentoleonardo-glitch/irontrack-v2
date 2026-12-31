import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Database,
  Globe,
  Loader2,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { FoodItem } from '../types';

interface FoodSearchInputProps {
  foods: FoodItem[];
  selectedFoodId: string;
  selectedFoodLabel?: string;
  placeholder?: string;
  onSelectFood: (food: FoodItem, fromOnline?: boolean) => void;
  onCreateFood?: (prefillName: string) => void;
  compact?: boolean;
}

const normalizeSearch = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

interface OffProduct {
  code?: string;
  product_name?: string;
  product_name_pt?: string;
  brands?: string;
  serving_size?: string;
  nutriments?: {
    'energy-kcal_100g'?: number;
    energy_100g?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    fiber_100g?: number;
  };
}

const parseOffProduct = (p: OffProduct): FoodItem | null => {
  const rawName = (p.product_name_pt || p.product_name || '').trim();
  if (!rawName) return null;
  const n = p.nutriments || {};
  let kcal = Number(n['energy-kcal_100g']);
  if (!Number.isFinite(kcal) || kcal < 0) {
    const kj = Number(n.energy_100g);
    kcal = Number.isFinite(kj) && kj > 0 ? kj / 4.184 : 0;
  }
  const protein = Number(n.proteins_100g) || 0;
  const carbs = Number(n.carbohydrates_100g) || 0;
  const fat = Number(n.fat_100g) || 0;
  const fiber = Number(n.fiber_100g) || 0;
  if (kcal === 0 && protein === 0 && carbs === 0 && fat === 0) return null;

  const brand = (p.brands || '').split(',')[0].trim();
  const displayName =
    brand && !rawName.toLowerCase().includes(brand.toLowerCase())
      ? `${rawName} (${brand})`
      : rawName;

  return {
    id: `off-${p.code || normalizeSearch(displayName).replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
    name: displayName.slice(0, 90),
    measureLabel: p.serving_size?.trim() ? p.serving_size.trim().slice(0, 30) : '100g',
    gramsPerMeasure: 100,
    kcal: Math.round(kcal),
    protein: Number(protein.toFixed(1)),
    carbs: Number(carbs.toFixed(1)),
    fat: Number(fat.toFixed(1)),
    fiber: Number(fiber.toFixed(1)),
    isCustom: true,
  };
};

export default function FoodSearchInput({
  foods,
  selectedFoodId,
  selectedFoodLabel,
  placeholder = 'Buscar alimento (ex: frango, arroz, maçã...)',
  onSelectFood,
  onCreateFood,
  compact = false,
}: FoodSearchInputProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const selectedFood = useMemo(
    () => foods.find((f) => f.id === selectedFoodId) || null,
    [foods, selectedFoodId]
  );

  const [query, setQuery] = useState(selectedFood?.name || selectedFoodLabel || '');
  const [isOpen, setIsOpen] = useState(false);
  const [onlineResults, setOnlineResults] = useState<FoodItem[]>([]);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineSearchedFor, setOnlineSearchedFor] = useState<string>('');
  const [onlineError, setOnlineError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery(selectedFood?.name || selectedFoodLabel || '');
    }
  }, [selectedFood?.id, selectedFood?.name, selectedFoodLabel, isOpen]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const localMatches = useMemo(() => {
    const norm = normalizeSearch(query);
    if (!norm) return foods.slice(0, 20);
    const tokens = norm.split(/\s+/).filter(Boolean);
    return foods
      .map((f) => {
        const nameNorm = normalizeSearch(f.name);
        const allMatch = tokens.every((t) => nameNorm.includes(t));
        if (!allMatch) return null;
        let rank = 3;
        if (nameNorm === norm) rank = 0;
        else if (nameNorm.startsWith(norm)) rank = 1;
        else if (f.isCustom) rank = 2;
        return { food: f, rank };
      })
      .filter((x): x is { food: FoodItem; rank: number } => x !== null)
      .sort((a, b) => a.rank - b.rank || a.food.name.localeCompare(b.food.name))
      .slice(0, 20)
      .map((x) => x.food);
  }, [foods, query]);

  const handleOnlineSearch = async () => {
    const term = query.trim();
    if (term.length < 2) return;
    setOnlineLoading(true);
    setOnlineError(null);
    setOnlineResults([]);
    setOnlineSearchedFor(term);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
        term
      )}&search_simple=1&action=process&json=1&page_size=12&fields=code,product_name,product_name_pt,brands,nutriments,serving_size`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error('Falha na consulta online.');
      const data = (await res.json()) as { products?: OffProduct[] };
      const parsed = (data.products || [])
        .map(parseOffProduct)
        .filter((item): item is FoodItem => item !== null)
        .slice(0, 10);
      setOnlineResults(parsed);
    } catch {
      setOnlineError('Não foi possível consultar a base online agora. Você pode cadastrar manualmente.');
    } finally {
      window.clearTimeout(timer);
      setOnlineLoading(false);
    }
  };

  const handlePick = (food: FoodItem, fromOnline = false) => {
    onSelectFood(food, fromOnline);
    setQuery(food.name);
    setIsOpen(false);
  };

  const trimmedQuery = query.trim();
  const hasLocalExactOrAny = localMatches.length > 0;
  const hasOnline = onlineResults.length > 0;
  const searchedOnlineCurrent = onlineSearchedFor.toLowerCase() === trimmedQuery.toLowerCase();

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            setIsOpen(true);
            inputRef.current?.select();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsOpen(false);
              inputRef.current?.blur();
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setOnlineError(null);
          }}
          placeholder={placeholder}
          aria-label="Pesquisar alimento"
          className={`w-full ${
            compact ? 'h-10 text-xs' : 'h-10 text-sm'
          } bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-8 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOnlineResults([]);
              setOnlineSearchedFor('');
              setOnlineError(null);
              setIsOpen(true);
              inputRef.current?.focus();
            }}
            aria-label="Limpar busca"
            className="absolute right-2.5 text-slate-500 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-11 z-40 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden max-h-80 flex flex-col">
          {/* Status bar */}
          <div className="px-3 py-2 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              {trimmedQuery
                ? hasLocalExactOrAny
                  ? `${localMatches.length} encontrado(s) na base`
                  : 'Não encontrado na base local'
                : `${foods.length} alimentos na base local`}
            </span>
            {trimmedQuery && (
              <span
                className={`px-1.5 py-0.5 rounded font-semibold ${
                  hasLocalExactOrAny
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {hasLocalExactOrAny ? 'Na base' : 'Não encontrado'}
              </span>
            )}
          </div>

          <div className="overflow-y-auto divide-y divide-slate-800/70">
            {/* Local matches */}
            {localMatches.map((food) => {
              const active = food.id === selectedFoodId;
              return (
                <button
                  key={food.id}
                  type="button"
                  onClick={() => handlePick(food, false)}
                  className={`w-full text-left px-3 py-2.5 hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-2 ${
                    active ? 'bg-emerald-500/10' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-white truncate">
                        {food.name}
                      </span>
                      {food.isCustom && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 shrink-0">
                          Meu
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                      {food.kcal} kcal · P {food.protein}g · C {food.carbs}g · G {food.fat}g · F {food.fiber}g
                      <span className="text-slate-500"> / 100g</span>
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                </button>
              );
            })}

            {/* Online matches */}
            {hasOnline && (
              <div className="bg-slate-950/40">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5 border-b border-slate-800/70">
                  <Globe className="w-3 h-3" />
                  Resultados online (Open Food Facts)
                </div>
                {onlineResults.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => handlePick(food, true)}
                    className="w-full text-left px-3 py-2.5 hover:bg-slate-800/80 transition-colors border-b border-slate-800/50 last:border-b-0"
                  >
                    <div className="text-xs font-semibold text-white truncate">{food.name}</div>
                    <div className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                      {food.kcal} kcal · P {food.protein}g · C {food.carbs}g · G {food.fat}g · F {food.fiber}g
                      <span className="text-slate-500"> / 100g</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Empty / online search / register prompt */}
            {trimmedQuery.length >= 2 && (
              <div className="p-3 bg-slate-950/50 space-y-2">
                {!hasLocalExactOrAny && (
                  <div className="text-xs text-slate-400">
                    “<span className="text-slate-200 font-medium">{trimmedQuery}</span>” não está na base local.
                  </div>
                )}

                {onlineError && (
                  <div className="text-[11px] text-amber-300">{onlineError}</div>
                )}

                {searchedOnlineCurrent && !onlineLoading && !hasOnline && !onlineError && (
                  <div className="text-[11px] text-slate-400">
                    Nenhum resultado encontrado também na base online.
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleOnlineSearch}
                    disabled={onlineLoading}
                    className="flex-1 min-w-[160px] h-8 px-3 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                  >
                    {onlineLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Buscando online...
                      </>
                    ) : (
                      <>
                        <Globe className="w-3.5 h-3.5" />
                        Buscar na base online
                      </>
                    )}
                  </button>

                  {onCreateFood && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false);
                        onCreateFood(trimmedQuery);
                      }}
                      className="flex-1 min-w-[150px] h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Cadastrar alimento
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
