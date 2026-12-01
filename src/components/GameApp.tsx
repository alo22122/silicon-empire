"use client";

import { useCallback, useEffect, useState } from "react";
import type { FullGameState } from "@/types/game";
import { AuthScreen } from "./AuthScreen";
import { SpecializationScreen } from "./SpecializationScreen";
import { LobbyTab } from "./LobbyTab";
import { CampusTab } from "./CampusTab";
import { RetailTab, ResearchTab } from "./RetailAndResearchTab";
import { MarketTab, ContractsTab } from "./MarketAndContractsTab";
import { InventoryTab, FinanceAndBotsTab } from "./InventoryAndBotsTab";
import { CommunityTab } from "./CommunityTab";
import { AdminTab } from "./AdminTab";
import {
  Cpu,
  LayoutDashboard,
  Factory,
  Package,
  Store,
  ArrowLeftRight,
  FileCheck2,
  FlaskConical,
  Bot,
  Users,
  ShieldCheck,
  LogOut,
  TrendingUp,
} from "lucide-react";

type TabId = "lobby" | "campus" | "research" | "inventory" | "retail" | "market" | "contracts" | "finance" | "community" | "admin";

export function GameApp() {
  const [state, setState] = useState<FullGameState | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState<TabId>("lobby");
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [liveNow, setLiveNow] = useState<number>(Math.floor(Date.now() / 1000));

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3800);
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const data = await res.json();
      if (data.authenticated) {
        setState(data);
        setLiveNow(data.gameState.gameNow);
      } else {
        setState(null);
      }
    } catch {
      // ignore transient errors
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  useEffect(() => {
    const id = setInterval(() => {
      setLiveNow((prev) => {
        const next = prev + 1;
        if (next % 60 === 0) fetchState();
        return next;
      });
    }, 1000);
    const syncId = setInterval(() => {
      fetchState();
    }, 30000);
    return () => {
      clearInterval(id);
      clearInterval(syncId);
    };
  }, [fetchState]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setState(null);
    setTab("lobby");
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0b0d] text-zinc-400 text-sm">
        Loading Oligarchia...
      </div>
    );
  }

  if (!state) {
    return <AuthScreen onSuccess={fetchState} />;
  }

  if (state.user.specialization === "pending") {
    return <SpecializationScreen state={state} onComplete={fetchState} notify={notify} />;
  }

  const readyJobsCount = state.productionJobs.filter((j) => j.end_time <= liveNow).length;
  const ev = state.gameState.activeEvent;

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "lobby", label: "HQ Lobby", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "campus", label: "Campus", icon: <Factory className="w-4 h-4" />, badge: readyJobsCount || undefined },
    { id: "research", label: "Research Tree", icon: <FlaskConical className="w-4 h-4" /> },
    { id: "inventory", label: "Warehouse", icon: <Package className="w-4 h-4" /> },
    { id: "retail", label: "Storefront", icon: <Store className="w-4 h-4" /> },
    { id: "market", label: "B2B Exchange", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { id: "contracts", label: "NPC Contracts", icon: <FileCheck2 className="w-4 h-4" /> },
    { id: "finance", label: "Finance & Market", icon: <Bot className="w-4 h-4" /> },
    { id: "community", label: "Community", icon: <Users className="w-4 h-4" /> },
    ...(state.user.is_admin
      ? [{ id: "admin" as TabId, label: "Admin", icon: <ShieldCheck className="w-4 h-4 text-amber-400" /> }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#0b0b0d] text-zinc-100 flex flex-col">
      <header className="border-b border-zinc-800 bg-[#121215] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-100">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-zinc-100">{state.user.company_name}</span>
                <span className="text-[11px] font-mono text-zinc-400">@{state.user.username}</span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-amber-500/15 text-amber-300">
                  {state.claimedMilestones?.includes("m6_oligarch")
                    ? "Global Oligarch"
                    : state.claimedMilestones?.includes("m5_conglomerate")
                    ? "Conglomerate"
                    : state.claimedMilestones?.includes("m4_retail")
                    ? "Retail Tycoon"
                    : state.claimedMilestones?.includes("m3_supply")
                    ? "Trade Baron"
                    : state.claimedMilestones?.includes("m2_industrialist")
                    ? "Industrialist"
                    : state.claimedMilestones?.includes("m1_spark")
                    ? "Grid Operator"
                    : "Startup Founder"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-base font-mono font-semibold text-emerald-400 tabular-nums">
                  ${state.user.cash.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                {state.netWorthBreakdown && (
                  <span className="text-[11px] font-mono text-zinc-400">
                    NW: ${state.netWorthBreakdown.netWorth.toLocaleString("en-US")}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="px-3 py-1.5 rounded-lg bg-[#0b0b0d] border border-zinc-800 text-[11px] font-mono text-zinc-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Tick #{Math.floor(liveNow / 60)}</span>
              <span className="text-zinc-500">·</span>
              <span className="text-emerald-400">{60 - (liveNow % 60)}s</span>
            </div>
            <button
              onClick={logout}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="bg-[#0b0b0d] border-t border-zinc-800/80">
          <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center gap-2 text-xs">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-semibold text-zinc-200">Daily Event: {ev.title}</span>
            <span className="text-zinc-400">— {ev.description}</span>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-zinc-800/60">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? "border-zinc-100 text-zinc-100"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {t.icon}
              {t.label}
              {t.badge ? (
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-emerald-500 text-zinc-950 font-bold">
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {tab === "lobby" && <LobbyTab state={state} liveNow={liveNow} onNavigate={setTab} onRefresh={fetchState} notify={notify} />}
        {tab === "campus" && <CampusTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "research" && <ResearchTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "inventory" && <InventoryTab state={state} />}
        {tab === "retail" && <RetailTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "market" && <MarketTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "contracts" && <ContractsTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "finance" && <FinanceAndBotsTab state={state} onRefresh={fetchState} notify={notify} />}
        {tab === "community" && <CommunityTab state={state} onRefresh={fetchState} notify={notify} />}
        {tab === "admin" && state.user.is_admin && <AdminTab state={state} onRefresh={fetchState} notify={notify} />}
      </main>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-xl text-xs font-medium ${
            toast.isError
              ? "bg-rose-950/95 border-rose-500/50 text-rose-200"
              : "bg-zinc-900/95 border-emerald-500/50 text-emerald-200"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
