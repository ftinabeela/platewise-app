// Holds the photo + result between the scan screen and the results screen.
// (Passing a whole result through route params is clumsy, so we keep it here.)

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { ScanSession } from '@/src/types/app';

interface ScanValue {
  scan: ScanSession | null;
  setScan: (s: ScanSession) => void;
  clearScan: () => void;
}

const ScanContext = createContext<ScanValue | null>(null);

export function ScanProvider({ children }: { children: ReactNode }) {
  const [scan, setScan] = useState<ScanSession | null>(null);
  const value = useMemo<ScanValue>(() => ({ scan, setScan, clearScan: () => setScan(null) }), [scan]);
  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
}

export function useScan(): ScanValue {
  const ctx = useContext(ScanContext);
  if (!ctx) throw new Error('useScan must be used inside <ScanProvider>');
  return ctx;
}
