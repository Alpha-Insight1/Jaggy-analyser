import { ArrowDown, ArrowUp, Target, Shield, TrendingUp, Activity, Check, X, ChevronDown, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { formatNigeriaTime } from "@/lib/nigeriaTime";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RiskCalculator } from "./RiskCalculator";

export interface ConfidenceFactor {
  label: string;
  points: number;
  hit: boolean;
}

export interface Signal {
  pair: string;
  direction: "BUY" | "SELL";
  entry: number;
  stopLoss: number;
  takeProfit: number;        // TP1 (3R)
  takeProfit2?: number;      // TP2 (8R)
  riskReward: number;
  confidence: number;
  structure: "BOS" | "CHoCH";
  confluences: string[];
  confidenceBreakdown?: ConfidenceFactor[];
  currentPrice: number;
  timestamp: string;
  htf_bias: "Bullish" | "Bearish" | "Neutral";
  swingEntry?: number;
  swingStopLoss?: number;
  swingRiskPips?: number;
  splitEntry?: {
    tier1: number;
    tier2: number;
    allocation: number;
    blendedEntry: number;
    blendedRiskPips: number;
  };
  ltfConfirmed?: boolean;
  awaitingLtfConfirmation?: boolean;
  autoTrigger?: boolean;
  entryModel?: "OTE" | "FVG" | "Breaker" | "Judas" | "OB";
  entryTrigger?: "MARKET_ON_CONFIRMATION" | "LIMIT";
  entryZone?: { top: number; bottom: number };
  signalStyle?: "swing" | "scalp";
  structureTimeframe?: string;
  entryTimeframe?: string;
  setupGrade?: "A+" | "B";
}


const ConfidenceBar = ({ value }: { value: number }) => {
  const color =
    value >= 75 ? "gradient-bull" : value >= 55 ? "gradient-gold" : "gradient-bear";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full surface-3">
        <div
          className={cn("h-full rounded-full transition-all", color)}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-xs font-mono tabular-nums text-muted-foreground w-9 text-right">
        {value}%
      </span>
    </div>
  );
};

const Stat = ({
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
  <div className="flex flex-col gap-1">
    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
      <Icon className="h-3 w-3" />
      {label}
    </div>
    <div
      className={cn(
        "font-mono text-sm font-semibold tabular-nums",
        tone === "bull" && "text-bull",
        tone === "bear" && "text-bear"
      )}
    >
      {value}
    </div>
  </div>
);

export const SignalCard = ({ signal, index }: { signal: Signal; index: number }) => {
  const isBuy = signal.direction === "BUY";
  const [showBreakdown, setShowBreakdown] = useState(false);
  const breakdown = signal.confidenceBreakdown ?? [];
  const totalPossible = breakdown.reduce((s, f) => s + f.points, 0);
  const earned = breakdown.filter((f) => f.hit).reduce((s, f) => s + f.points, 0);
  const isScalp = signal.signalStyle === "scalp";
  return (
    <div
      className={cn(
        "fade-in-up group relative overflow-hidden rounded-xl border surface-1 p-5 shadow-card-elev transition-smooth hover:-translate-y-0.5",
        isScalp
          ? "border-gold/50 ring-1 ring-gold/20"
          : isBuy
            ? "border-bull/30 hover:shadow-bull"
            : "border-bear/30 hover:shadow-bear"
      )}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-0.5",
          isScalp ? "bg-[hsl(var(--gold))]" : isBuy ? "gradient-bull" : "gradient-bear"
        )}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-mono text-lg font-bold tracking-tight">{signal.pair}</h3>
            <Badge
              variant="outline"
              className="h-5 border-border/60 bg-secondary text-[10px] font-medium"
            >
              {signal.structure}
            </Badge>
            <Badge className="h-5 border-gold/40 bg-gold/15 text-[10px] font-bold uppercase text-gold">
              Swing limit
            </Badge>
            {signal.setupGrade === "A+" && (
              <Badge className="h-5 border-bull/40 bg-bull/15 text-[10px] font-bold uppercase text-bull">
                A+
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            HTF bias: <span className="text-foreground/80">{signal.htf_bias}</span>
            {" · "}
            <span className="text-foreground/80">
              {(signal.structureTimeframe ?? "4H") + " structure"} · limit at swing zone
            </span>
          </p>
        </div>

        <div
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold tracking-wide",
            isBuy ? "bg-bull/10 text-bull" : "bg-bear/10 text-bear"
          )}
        >
          {isBuy ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />}
          {signal.direction}
      </div>

      {signal.entryModel && (
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-gold/40 bg-gold/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold">
          <Activity className="h-3 w-3" />
          {signal.entryModel === "OTE" && "OTE · 61.8–79% fib"}
          {signal.entryModel === "FVG" && "FVG mitigation"}
          {signal.entryModel === "Breaker" && "Breaker block flip"}
          {signal.entryModel === "Judas" && "Judas sweep + CHoCH"}
          {signal.entryModel === "OB" && "Order block · 50% mean threshold"}
          <span className="text-muted-foreground">
            · SWING LIMIT — waits for price
          </span>
        </div>
      )}

      </div>

      <div className="mt-4">
        <ConfidenceBar value={signal.confidence} />
        {breakdown.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => setShowBreakdown((s) => !s)}
              className="mt-2 flex w-full items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition-smooth"
            >
              <span>
                Confidence breakdown · {earned}/{totalPossible} pts
              </span>
              <ChevronDown
                className={cn(
                  "h-3 w-3 transition-transform",
                  showBreakdown && "rotate-180"
                )}
              />
            </button>
            {showBreakdown && (
              <ul className="mt-2 space-y-1 rounded-lg surface-2 p-2.5">
                {breakdown.map((f, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5">
                      {f.hit ? (
                        <Check className="h-3 w-3 text-bull" />
                      ) : (
                        <X className="h-3 w-3 text-muted-foreground/40" />
                      )}
                      <span
                        className={cn(
                          f.hit ? "text-foreground/85" : "text-muted-foreground/60"
                        )}
                      >
                        {f.label}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "font-mono tabular-nums",
                        f.hit ? "text-bull" : "text-muted-foreground/40"
                      )}
                    >
                      {f.hit ? "+" : ""}
                      {f.points}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg surface-2 p-3">
        <Stat label="Entry" value={String(signal.entry)} icon={Activity} />
        <Stat label="Stop" value={String(signal.stopLoss)} icon={Shield} tone="bear" />
        <Stat
          label={`TP1 (${(Math.abs(signal.takeProfit - signal.entry) / Math.abs(signal.entry - signal.stopLoss)).toFixed(1)}R)`}
          value={String(signal.takeProfit)}
          icon={Target}
          tone="bull"
        />
        {signal.takeProfit2 != null ? (
          <Stat
            label={`TP2 (${(Math.abs(signal.takeProfit2 - signal.entry) / Math.abs(signal.entry - signal.stopLoss)).toFixed(1)}R)`}
            value={String(signal.takeProfit2)}
            icon={Target}
            tone="bull"
          />
        ) : (
          <Stat label="Target" value={String(signal.takeProfit)} icon={Target} tone="bull" />
        )}
      </div>

      {/* Dual path: LTF (fast) vs Swing (patient) */}
      <div className="mt-3 space-y-2">
        <div className="rounded-lg border border-border/60 surface-2 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Limit entry (swing)
            </span>
            <span className="text-[9px] text-muted-foreground">
              {signal.entryTimeframe ?? "15M/5M"} trigger
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div>
              <p className="text-[9px] uppercase text-muted-foreground">Entry</p>
              <p className="font-mono font-semibold">{signal.entry}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-muted-foreground">Stop</p>
              <p className="font-mono font-semibold text-bear">{signal.stopLoss}</p>
            </div>
            <div>
              <p className="text-[9px] uppercase text-muted-foreground">TP1</p>
              <p className="font-mono font-semibold text-bull">{signal.takeProfit}</p>
            </div>
          </div>
        </div>

        {signal.swingEntry != null ? (
          <div className="rounded-lg border border-gold/50 bg-gold/5 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
                Swing zone (same as limit)
              </span>
              <span className="rounded-md bg-gold/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-gold">
                Limit style
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Stat
                label="Swing entry"
                value={String(signal.swingEntry)}
                icon={Target}
                tone={isBuy ? "bull" : "bear"}
              />
              <Stat
                label="Swing stop"
                value={String(signal.swingStopLoss)}
                icon={Shield}
                tone="bear"
              />
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Deeper HTF zone (like a 4H/Daily blue line). Skip Path A if you only want this fill.
              Risk{" "}
              <span className="font-mono text-foreground/80">{signal.swingRiskPips}p</span>
              {" · "}Same TP1/TP2. Invalidation beyond swing stop.
            </p>
          </div>
        ) : (
          signal.signalStyle !== "scalp" && (
            <p className="rounded-md border border-border/40 px-2.5 py-2 text-[10px] text-muted-foreground">
              No separate swing level — HTF zone is not deep enough vs LTF entry. Use Path A only.
            </p>
          )
        )}
      </div>

      {/* Split-entry smoothing block — scale in 50/50 across LTF + swing tiers */}
      {signal.splitEntry && (
        <div className="mt-3 rounded-lg border border-bull/30 bg-bull/5 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">
              Split entry · 50/50 scale-in
            </span>
            {signal.autoTrigger ? (
              <span className="rounded-md bg-bull/25 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-bull animate-pulse">
                ⚡ Auto-fire · 95%+
              </span>
            ) : signal.awaitingLtfConfirmation ? (
              <span className="rounded-md bg-gold/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold">
                Awaiting 1H CHoCH
              </span>
            ) : (
              <span className="rounded-md bg-bull/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-bull">
                LTF confirmed
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div className="flex flex-col">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                Tier 1 · 50%
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {signal.splitEntry.tier1}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                Tier 2 · 50%
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {signal.splitEntry.tier2}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                Blended
              </span>
              <span className="font-mono font-semibold tabular-nums text-gold">
                {signal.splitEntry.blendedEntry}
              </span>
            </div>
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground">
            If both fill, effective risk{" "}
            <span className="font-mono text-foreground/80">
              {signal.splitEntry.blendedRiskPips}p
            </span>
            {signal.autoTrigger
              ? " · 95%+ conviction — fire both limits immediately"
              : signal.awaitingLtfConfirmation
              ? " · Arm limits only after 1H structure shift in trade direction"
              : " · LTF structure shift in place — limits armed"}
          </div>
        </div>
      )}




      <RiskCalculator
        pair={signal.pair}
        direction={signal.direction}
        entry={signal.entry}
        stopLoss={signal.stopLoss}
        takeProfit={signal.takeProfit}
        takeProfit2={signal.takeProfit2}
      />

      <div className="mt-3 rounded-lg border border-gold/30 bg-gold/5 p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gold">Limit order ticket</p>
        <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-xs tabular-nums sm:grid-cols-4">
          <div>
            <p className="text-[10px] text-muted-foreground">Limit entry</p>
            <p className="text-sm font-bold text-foreground">{signal.entry}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Stop loss</p>
            <p className="text-sm font-bold text-bear">{signal.stopLoss}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Take profit</p>
            <p className="text-sm font-bold text-bull">{signal.takeProfit}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">Reward</p>
            <p className="text-sm font-bold text-gold">{Number(signal.riskReward).toFixed(1)}R</p>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          Place {signal.direction === "BUY" ? "BUY LIMIT" : "SELL LIMIT"} at entry. Fills when price reaches the level — then moves to Trade Book.
        </p>
      </div>

      <CopyMtBlock signal={signal} />

      <DemoLogPanel signal={signal} />

      <div className="mt-3 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          Target{" "}
          <span className="font-mono font-semibold text-gold">
            {Number(signal.riskReward).toFixed(1)}R
          </span>
          <span className="text-muted-foreground"> win if TP1 hits</span>
        </span>
        <span className="text-muted-foreground">
          Price{" "}
          <span className="font-mono font-semibold text-foreground">
            {signal.currentPrice}
          </span>
        </span>
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">
        Bar time{" "}
        <span className="font-mono text-foreground/80">{formatNigeriaTime(signal.timestamp)}</span>
        {" · "}WAT
      </p>

      <div className="mt-4 border-t border-border/50 pt-3">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
          <TrendingUp className="h-3 w-3" />
          Confluences
        </div>
        <ul className="mt-2 space-y-1">
          {signal.confluences.map((c, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-foreground/80">
              <span
                className={cn(
                  "mt-1.5 h-1 w-1 flex-shrink-0 rounded-full",
                  c.startsWith("⚠") ? "bg-bear" : "bg-gold"
                )}
              />
              <span>{c.replace(/^⚠\s*/, "")}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

/**
 * MetaTrader-friendly order ticket. Renders the order parameters in a
 * monospaced block and offers one-tap copy buttons for the full ticket and
 * for individual numeric fields (handy on mobile where MT4/5 inputs accept
 * paste but not drag-select).
 */
const CopyMtBlock = ({ signal }: { signal: Signal }) => {
  const symbol = signal.pair.replace("/", "");
  const orderType = signal.direction === "BUY" ? "BUY LIMIT" : "SELL LIMIT";
  const isBuy = signal.direction === "BUY";

  const hasSplit = !!signal.splitEntry;
  const tier1Price = hasSplit ? signal.splitEntry!.tier1 : signal.entry;
  const tier2Price = hasSplit ? signal.splitEntry!.tier2 : null;
  const ticket = hasSplit
    ? [
        `Symbol: ${symbol}`,
        `Type: ${orderType}`,
        `-- 50% @ Tier 1 (LTF) --`,
        `Entry: ${tier1Price}`,
        `SL: ${signal.stopLoss}`,
        `TP1: ${signal.takeProfit}`,
        signal.takeProfit2 != null ? `TP2: ${signal.takeProfit2}` : null,
        `-- 50% @ Tier 2 (Swing) --`,
        `Entry: ${tier2Price}`,
        `SL: ${signal.swingStopLoss}`,
        `TP1: ${signal.takeProfit}`,
        signal.takeProfit2 != null ? `TP2: ${signal.takeProfit2}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    : [
        `Symbol: ${symbol}`,
        `Type: ${orderType}`,
        `Entry: ${signal.entry}`,
        `SL: ${signal.stopLoss}`,
        `TP1: ${signal.takeProfit}`,
        signal.takeProfit2 != null ? `TP2: ${signal.takeProfit2}` : null,
      ]
        .filter(Boolean)
        .join("\n");

  const copy = async (value: string | number, label: string) => {
    try {
      await navigator.clipboard.writeText(String(value));
      toast.success(`${label} copied`, { duration: 1500 });
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div
      className={cn(
        "mt-4 rounded-lg border-l-4 p-3 sm:p-4",
        isBuy
          ? "border-l-bull bg-bull/5"
          : "border-l-bear bg-bear/5"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Copy className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            MetaTrader Order
          </span>
        </div>
        <Button
          size="sm"
          className="h-8 gap-1.5 px-4 text-xs font-bold gradient-gold text-primary-foreground shadow-gold hover:opacity-90"
          onClick={() => copy(ticket, "Order ticket")}
        >
          <Copy className="h-3.5 w-3.5" /> Copy all
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2 text-[11px] sm:text-xs">
        <CopyField label="Symbol" value={symbol} onCopy={copy} />
        <CopyField label="Type" value={orderType} onCopy={copy} />
        {hasSplit ? (
          <>
            <CopyField label="T1 Entry (50%)" value={tier1Price} onCopy={copy} />
            <CopyField label="T1 SL" value={signal.stopLoss} onCopy={copy} />
            <CopyField label="T2 Entry (50%)" value={tier2Price!} onCopy={copy} />
            <CopyField label="T2 SL" value={signal.swingStopLoss!} onCopy={copy} />
          </>
        ) : (
          <>
            <CopyField label="Entry" value={signal.entry} onCopy={copy} />
            <CopyField label="SL" value={signal.stopLoss} onCopy={copy} />
          </>
        )}
        <CopyField label="TP1" value={signal.takeProfit} onCopy={copy} />
        {signal.takeProfit2 != null && (
          <CopyField label="TP2" value={signal.takeProfit2} onCopy={copy} />
        )}
      </div>
    </div>
  );
};

const CopyField = ({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string | number;
  onCopy: (v: string | number, label: string) => void;
}) => (
  <button
    type="button"
    onClick={() => onCopy(value, label)}
    className="flex items-center justify-between gap-2 rounded-md surface-3 px-2 py-1.5 text-left transition-smooth hover:bg-foreground/5"
  >
    <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
      {label}
    </span>
    <span className="flex items-center gap-1 font-mono tabular-nums text-foreground">
      {value}
      <Copy className="h-2.5 w-2.5 text-muted-foreground" />
    </span>
  </button>
);


/** One-tap demo book logging — Path A (LTF) or Path B (swing). Auto-resolve still closes on scan. */
function DemoLogPanel({ signal }: { signal: Signal }) {
  const [busy, setBusy] = useState<"a" | "b" | null>(null);
  const [done, setDone] = useState<"a" | "b" | null>(null);

  const logPath = async (path: "a" | "b") => {
    if (busy) return;
    setBusy(path);
    try {
      const useSwing = path === "b" && signal.swingEntry != null;
      if (path === "b" && signal.swingEntry == null) {
        toast.error("No swing entry on this signal", {
          description: "Use Path A (LTF) or wait for a deeper HTF zone.",
        });
        setBusy(null);
        return;
      }
      const entry = useSwing ? signal.swingEntry! : signal.entry;
      const stopLoss = useSwing ? (signal.swingStopLoss ?? signal.stopLoss) : signal.stopLoss;
      const risk = Math.abs(entry - stopLoss);
      const rr =
        risk > 0 ? Math.min(8, Math.abs(signal.takeProfit - entry) / risk) : signal.riskReward;

      const { data: openSame } = await supabase
        .from("trades")
        .select("id")
        .eq("pair", signal.pair)
        .eq("status", "open")
        .limit(1);
      if (openSame && openSame.length > 0) {
        toast.error("Already an open trade on this pair", {
          description: "Close or skip it in Trade Book first.",
        });
        setBusy(null);
        return;
      }

      const { error } = await supabase.from("trades").insert({
        pair: signal.pair,
        direction: signal.direction,
        entry,
        stop_loss: stopLoss,
        take_profit: signal.takeProfit,
        take_profit_2: signal.takeProfit2 ?? null,
        risk_reward: Number(rr.toFixed(2)),
        confidence: signal.confidence,
        structure: signal.structure,
        htf_bias: signal.htf_bias,
        confluences: [
          ...(signal.confluences ?? []),
          useSwing ? "Demo log · Path B (swing)" : "Demo log · Path A (LTF)",
        ],
        status: "open",
        signal_timestamp: signal.timestamp,
        initial_stop_loss: stopLoss,
      });

      if (error) {
        toast.error("Could not log demo trade", {
          description: error.message.includes("policy")
            ? "Check Supabase RLS INSERT policy on trades."
            : error.message,
        });
        setBusy(null);
        return;
      }
      setDone(path);
      toast.success(
        useSwing ? "Demo trade logged · Path B (swing)" : "Demo trade logged · Path A (LTF)",
        {
          description: `${signal.pair} ${signal.direction} @ ${entry} · SL ${stopLoss}. Close auto-updates on scan when SL/TP hits.`,
        },
      );
    } catch (e) {
      toast.error("Log failed", {
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
    setBusy(null);
  };

  return (
    <div className="mt-3 rounded-lg border border-border/60 surface-2 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Demo trade log
      </p>
      <p className="mt-1 text-[10px] text-muted-foreground">
        Place the BUY/SELL LIMIT on your broker at the swing entry, then log it here
        (SL/TP closes on the next scans).
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={!!busy || done === "a"}
          className="text-xs"
          onClick={() => void logPath("a")}
        >
          {busy === "a" ? "Logging…" : done === "a" ? "Path A logged" : "Log limit (swing)"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={!!busy || done === "b" || signal.swingEntry == null}
          className="text-xs border-gold/40"
          onClick={() => void logPath("b")}
        >
          {busy === "b"
            ? "Logging…"
            : done === "b"
              ? "Path B logged"
              : signal.swingEntry == null
                ? "No swing path"
                : "Log deeper swing"}
        </Button>
      </div>
    </div>
  );
}

