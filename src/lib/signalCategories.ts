import type { Signal } from "@/components/SignalCard";
import type { DevelopingSetup } from "@/components/DevelopingSetupCard";

export type CategoryId = "gold" | "forex" | "indices" | "crypto" | "other";

export interface CategoryDef {
  id: CategoryId;
  title: string;
  subtitle: string;
  accent: "gold" | "bull" | "default" | "purple";
}

/** Pure swing desk — categories describe HTF structure + limit fill. */
export const CATEGORIES: CategoryDef[] = [
  {
    id: "gold",
    title: "Gold swing limits",
    subtitle: "Daily / 4H structure · limit at discount/premium",
    accent: "gold",
  },
  {
    id: "forex",
    title: "Forex swing limits",
    subtitle: "Daily / 4H structure · buy/sell limit at swing zone",
    accent: "bull",
  },
  {
    id: "indices",
    title: "Index swing limits",
    subtitle: "Daily / 4H structure · limit into HTF zone",
    accent: "default",
  },
  {
    id: "crypto",
    title: "Crypto swing limits",
    subtitle: "Higher-timeframe swing limits",
    accent: "purple",
  },
  {
    id: "other",
    title: "Other",
    subtitle: "Unclassified instruments",
    accent: "default",
  },
];

function isGold(pair: string) {
  const p = pair.toUpperCase();
  return p.includes("XAU") || p.includes("GOLD");
}
function isCrypto(pair: string) {
  const p = pair.toUpperCase();
  return (
    p.includes("BTC") ||
    p.includes("ETH") ||
    p.includes("XRP") ||
    p.includes("SOL") ||
    p.includes("USDT")
  );
}
function isIndex(pair: string) {
  const p = pair.toUpperCase();
  return (
    p.includes("US30") ||
    p.includes("NAS") ||
    p.includes("SPX") ||
    p.includes("GER") ||
    p.includes("UK100") ||
    p.includes("JPN") ||
    p.includes("NDX") ||
    p.includes("DJ") ||
    p.includes("DAX") ||
    p.includes("US500") ||
    p.includes("DE40")
  );
}

export function categoryOfSignal(s: Signal): CategoryId {
  if (isGold(s.pair)) return "gold";
  if (isIndex(s.pair)) return "indices";
  if (isCrypto(s.pair)) return "crypto";
  if (s.pair.includes("/")) return "forex";
  return "other";
}

export function categoryOfDeveloping(d: DevelopingSetup): CategoryId {
  if (isGold(d.pair)) return "gold";
  if (isIndex(d.pair)) return "indices";
  if (isCrypto(d.pair)) return "crypto";
  if (d.pair.includes("/")) return "forex";
  return "other";
}

export function groupSignals(
  items: Signal[],
): { cat: CategoryDef; items: Signal[] }[] {
  const map = new Map<CategoryId, Signal[]>();
  for (const s of items) {
    const id = categoryOfSignal(s);
    const list = map.get(id) ?? [];
    list.push(s);
    map.set(id, list);
  }
  return CATEGORIES.map((cat) => ({ cat, items: map.get(cat.id) ?? [] })).filter(
    (g) => g.items.length > 0,
  );
}

export function groupDeveloping(
  items: DevelopingSetup[],
): { cat: CategoryDef; items: DevelopingSetup[] }[] {
  const map = new Map<CategoryId, DevelopingSetup[]>();
  for (const d of items) {
    const id = categoryOfDeveloping(d);
    const list = map.get(id) ?? [];
    list.push(d);
    map.set(id, list);
  }
  return CATEGORIES.map((cat) => ({ cat, items: map.get(cat.id) ?? [] })).filter(
    (g) => g.items.length > 0,
  );
}
