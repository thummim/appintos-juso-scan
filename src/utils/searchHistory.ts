import type { AddressSearchResult } from '../services/types';

const KEY = 'sangkwonScan:searchHistory';
const MAX = 8;

export interface HistoryEntry {
  roadAddr: string;
  bdNm?: string;
  addr: AddressSearchResult;
  ts: number;
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addHistory(addr: AddressSearchResult): void {
  try {
    const current = loadHistory();
    // Dedupe by roadAddr, push to front
    const filtered = current.filter((h) => h.roadAddr !== addr.roadAddr);
    const next: HistoryEntry[] = [
      { roadAddr: addr.roadAddr, bdNm: addr.bdNm, addr, ts: Date.now() },
      ...filtered,
    ].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full / disabled — ignore
  }
}

export function removeHistory(roadAddr: string): void {
  try {
    const next = loadHistory().filter((h) => h.roadAddr !== roadAddr);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
