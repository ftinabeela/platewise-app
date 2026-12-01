// Holds the photo + result between the Scanner and the Scan Result screen, including the
// foods the user added or removed. (Passing a whole result through route params is clumsy.)

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { fromDetected, manualItem, recomputeTotals } from '@/src/lib/nutrition';
import type { Totals } from '@/src/types/api';
import type { FoodRecord, ScanSession } from '@/src/types/app';

interface ScanValue {
  scan: ScanSession | null;
  totals: Totals | null;
  startScan: (s: Omit<ScanSession, 'items'>) => void;
  addFood: (food: FoodRecord) => void;
  removeItem: (itemId: string) => void;
  clearScan: () => void;
}

const ScanContext = createContext<ScanValue | null>(null);

export function ScanProvider({ children }: { children: ReactNode }) {
  const [scan, setScan] = useState<ScanSession | null>(null);

  const startScan = useCallback((s: Omit<ScanSession, 'items'>) => {
    setScan({ ...s, items: fromDetected(s.response.items) });
  }, []);

  const addFood = useCallback((food: FoodRecord) => {
    setScan((s) => (s ? { ...s, items: [...s.items, manualItem(food, `m${Date.now().toString(36)}`)] } : s));
  }, []);

  const removeItem = useCallback((itemId: string) => {
    setScan((s) => (s ? { ...s, items: s.items.filter((i) => i.item_id !== itemId) } : s));
  }, []);

  const clearScan = useCallback(() => setScan(null), []);

  const value = useMemo<ScanValue>(
    () => ({ scan, totals: scan ? recomputeTotals(scan.items) : null, startScan, addFood, removeItem, clearScan }),
    [scan, startScan, addFood, removeItem, clearScan],
  );
  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
}

export function useScan(): ScanValue {
  const ctx = useContext(ScanContext);
  if (!ctx) throw new Error('useScan must be used inside <ScanProvider>');
  return ctx;
}
