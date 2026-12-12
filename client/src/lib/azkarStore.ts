import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import type { AppRouter } from "../../../server/routers";
import type { inferRouterOutputs } from "@trpc/server";

export type AzkarItem = inferRouterOutputs<AppRouter>["azkar"]["list"][number];

export const FONT_STEPS = ["text-lg leading-9", "text-xl leading-10", "text-2xl leading-[3rem]"];

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Today's progress; progress from previous days is discarded. */
function loadProgress(): Record<number, number> {
  try {
    const current = `malath:progress:${today()}`;
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("malath:progress:") && key !== current) stale.push(key);
    }
    stale.forEach(key => localStorage.removeItem(key));
    return readJson<Record<number, number>>(current, {});
  } catch {
    return {};
  }
}

/** Shared list of all azkar (cached by react-query across pages). */
export function useAzkar() {
  const query = trpc.azkar.list.useQuery(undefined, {
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
  return { azkar: query.data ?? [], isLoading: query.isLoading, isError: query.isError };
}

/** Daily counter progress, persisted per day in localStorage. */
export function useAzkarProgress() {
  const [completed, setCompleted] = useState<Record<number, number>>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(`malath:progress:${today()}`, JSON.stringify(completed));
    } catch {
      /* storage unavailable: ignore */
    }
  }, [completed]);

  const mark = useCallback(
    (id: number, repetitions: number) =>
      setCompleted(current => ({ ...current, [id]: Math.min((current[id] ?? 0) + 1, repetitions) })),
    []
  );
  const reset = useCallback((ids?: number[]) => {
    setCompleted(current => {
      if (!ids) return {};
      const next = { ...current };
      ids.forEach(id => delete next[id]);
      return next;
    });
  }, []);

  return { completed, mark, reset };
}

export function useFontStep() {
  const [step, setStep] = useState(() => {
    const stored = Number(localStorage.getItem("malath:font"));
    return stored >= 0 && stored < FONT_STEPS.length ? stored : 1;
  });
  useEffect(() => {
    try {
      localStorage.setItem("malath:font", String(step));
    } catch {
      /* ignore */
    }
  }, [step]);
  return { step, next: () => setStep(value => (value + 1) % FONT_STEPS.length) };
}

export function shareText(item: Pick<AzkarItem, "title" | "content" | "source">) {
  return `${item.title}\n\n${item.content}${item.source ? `\n\n${item.source}` : ""}\n\nمَلاذ`;
}

export function groupByCategory(azkar: AzkarItem[]) {
  const map = new Map<string, AzkarItem[]>();
  for (const item of azkar) {
    const list = map.get(item.category);
    if (list) list.push(item);
    else map.set(item.category, [item]);
  }
  return map;
}

export function doneCount(items: AzkarItem[], completed: Record<number, number>) {
  return items.filter(item => (completed[item.id] ?? 0) >= (item.repetitions ?? 1)).length;
}

export function matchesSearch(item: AzkarItem, query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  return `${item.title} ${item.content} ${item.arabicCategory}`.toLowerCase().includes(term);
}
