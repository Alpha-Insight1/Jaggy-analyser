import { ArrowDown, ArrowUp, Zap, Activity, Shield, Target } from "lucide-react";
import { cn } from "@/lib/utils";

/** Forming HTF zone — not a filled limit yet. Keep export name DevelopingSetup for imports. */
export interface DevelopingSetup {
  pair: string;
  direction: "BUY" | "SELL";
  htf_bias: "Bullish" | "Bearish";
  reason: string;
  proximity: number;
  currentPrice: number;
  newsMomentum: boolean;
  triggers: string[];
  plan: {
    entry: number;
    stopLoss: number;
    takeProfit: number;
    takeProfit2: number;
    riskPips: number;
    swingEntry?: number;
    swingStopLoss?: number;
    swingRiskPips?: number;
  } | null;
}

const Zone = ({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  tone?: "bull" | "bear" | "neutral";
}) => (
  <div className="flex flex-col gap-0.5">
    <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-muted-foreground">
      <Icon className="h-2.5 w-2.5" />
      {label}
    </div>
    <div
      className={cn(
        "font-mono text-xs font-semibold tabular-nums",
        tone === "bull" && "text-bull",
        tone === "bear" && "text-bear",
      )}
    >
      {value}
    </div>
  </div>
);

export const DevelopingSetupCard = ({
  setup,
  index,
}: {
  setup: DevelopingSetup;
  index: number;
}) => {
  const isBuy = setup.direction === "BUY";
  const plan = setup.plan;
  const limitEntry = plan?.swingEntry ?? plan?.entry;
  const limitSL = plan?.swingStopLoss ?? plan?.stopLoss;

  return (
    <div
      className={cn(
        "fade-in-up relative overflow-hidden rounded-xl border surface-1 p-4 transition-smooth hover:-translate-y-0.5",
        setup.newsMomentum ? "border-gold/40 shadow-gold/20" : "border-border/60",
      )}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {setup.newsMomentum && (
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-md bg-gold/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold">
          <Zap className="h-2.5 w-2.5" />
          News
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-mono text-base font-bold tracking-tight">{setup.pair}</h3>
        <span
          className={cn(
            "flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
            isBuy ? "bg-bull/10 text-bull" : "bg-bear/10 text-bear",
          )}
        >
          {isBuy ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
          {setup.direction}
        </span>
        <span className="rounded-md border border-border/60 bg-secondary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
          Forming zone
        </span>
      </div>

      <p className="mt-1.5 text-xs text-muted-foreground">{setup.reason}</p>

      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-gold/80 transition-all"
            style={{ width: `${Math.min(100, Math.max(0, setup.proximity))}%` }}
          />
        </div>
        <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
          {setup.proximity}% near limit
        </span>
      </div>

      {plan && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-gold/25 bg-gold/5 p-2.5">
            <Zone
              label="Swing limit"
              value={String(limitEntry ?? plan.entry)}
              icon={Target}
              tone={isBuy ? "bull" : "bear"}
            />
            <Zone label="Stop" value={String(limitSL ?? plan.stopLoss)} icon={Shield} tone="bear" />
            <Zone label="TP1" value={String(plan.takeProfit)} icon={Target} tone="bull" />
            <Zone label="TP2" value={String(plan.takeProfit2)} icon={Activity} tone="bull" />
          </div>
          <p className="text-[10px] text-muted-foreground">
            Not a live limit yet — zone is forming. When it qualifies, it becomes a swing limit
            signal.
          </p>
        </div>
      )}

      <ul className="mt-3 space-y-1">
        {setup.triggers.map((t, i) => (
          <li
            key={i}
            className={cn(
              "text-[11px] leading-tight",
              t.startsWith("✓") && "text-foreground/85",
              t.startsWith("◌") && "text-muted-foreground",
              t.startsWith("⚡") && "text-gold",
            )}
          >
            {t}
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-2 text-[10px] text-muted-foreground">
        <span>
          Bias: <span className="text-foreground/80">{setup.htf_bias}</span>
          {plan && (
            <>
              {" · "}Risk:{" "}
              <span className="font-mono text-foreground/80">{plan.riskPips}p</span>
            </>
          )}
        </span>
        <span className="font-mono">@ {setup.currentPrice}</span>
      </div>
    </div>
  );
};
