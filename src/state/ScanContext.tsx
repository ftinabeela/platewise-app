// Holds the photo + result between the Scanner and the Scan Result screen, including the
// foods the user added, removed or changed. (Passing a whole result through route params is clumsy.)
//
// It also keeps a short list of "events" (a food the user added that we do not have, a food the
// detector missed, a detection the user removed). The Scan Result screen sends them to the team
// only when the meal is saved, see src/lib/suggestions.ts.

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { customItem } from '@/src/lib/customFood';
import { fromDetected, manualItem, recomputeTotals, setItemCount as applyCount } from '@/src/lib/nutrition';
import type { Totals } from '@/src/types/api';
import type { FoodRecord, FoodSize, ScanSession } from '@/src/types/app';

interface ScanValue {
  scan: ScanSession | null;
  totals: Totals | null;
  startScan: (s: Omit<ScanSession, 'items' | 'events'>) => void;
  addFood: (food: FoodRecord) => void;
  /** A food that is not in our list. `name` must already be checked with validateCustomName. */
  addCustomFood: (name: string) => void;
  removeItem: (itemId: string) => void;
  /** Quantity stepper (count foods only). */
  setItemCount: (itemId: string, count: number) => void;
  /** Optional size hint on a custom food. */
  setItemSize: (itemId: string, size: FoodSize | null) => void;
  clearScan: () => void;
}

const ScanContext = createContext<ScanValue | null>(null);

const newItemId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export function ScanProvider({ children }: { children: ReactNode }) {
  const [scan, setScan] = useState<ScanSession | null>(null);

  const startScan = useCallback((s: Omit<ScanSession, 'items' | 'events'>) => {
    setScan({ ...s, items: fromDetected(s.response.items), events: [] });
  }, []);

  const addFood = useCallback((food: FoodRecord) => {
    setScan((s) => {
      if (!s) return s;
      const id = newItemId('m');
      // Already found by the detector? Then adding it again is not a miss.
      const alreadyFound = s.items.some((i) => i.source === 'detected' && i.food_key === food.foodKey);
      const events = alreadyFound
        ? (s.events ?? [])
        : [...(s.events ?? []), { itemId: id, reason: 'missed' as const, nameRaw: food.displayName, foodKey: food.foodKey, confidence: null }];
      return { ...s, items: [...s.items, manualItem(food, id)], events };
    });
  }, []);

  const addCustomFood = useCallback((name: string) => {
    setScan((s) => {
      if (!s) return s;
      const id = newItemId('c');
      return {
        ...s,
        items: [...s.items, customItem(name, id)],
        events: [...(s.events ?? []), { itemId: id, reason: 'not_in_list' as const, nameRaw: name, foodKey: null, confidence: null }],
      };
    });
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setScan((s) => {
      if (!s) return s;
      const gone = s.items.find((i) => i.item_id === itemId);
      const events = [...(s.events ?? [])];
      if (gone?.source === 'detected') {
        events.push({ itemId, reason: 'false_positive', nameRaw: gone.display_name, foodKey: gone.food_key, confidence: gone.confidence });
      }
      return { ...s, items: s.items.filter((i) => i.item_id !== itemId), events };
    });
  }, []);

  const setItemCount = useCallback((itemId: string, count: number) => {
    setScan((s) => (s ? { ...s, items: s.items.map((i) => (i.item_id === itemId ? applyCount(i, count) : i)) } : s));
  }, []);

  const setItemSize = useCallback((itemId: string, size: FoodSize | null) => {
    setScan((s) => (s ? { ...s, items: s.items.map((i) => (i.item_id === itemId && i.source === 'custom' ? { ...i, size } : i)) } : s));
  }, []);

  const clearScan = useCallback(() => setScan(null), []);

  const value = useMemo<ScanValue>(
    () => ({
      scan,
      totals: scan ? recomputeTotals(scan.items) : null,
      startScan,
      addFood,
      addCustomFood,
      removeItem,
      setItemCount,
      setItemSize,
      clearScan,
    }),
    [scan, startScan, addFood, addCustomFood, removeItem, setItemCount, setItemSize, clearScan],
  );
  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
}

export function useScan(): ScanValue {
  const ctx = useContext(ScanContext);
  if (!ctx) throw new Error('useScan must be used inside <ScanProvider>');
  return ctx;
}
