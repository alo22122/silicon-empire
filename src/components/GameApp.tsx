"use client";

import { useCallback, useEffect, useState } from "react";
import type { FullGameState } from "@/types/game";
import { AuthScreen } from "./AuthScreen";
import { CampusTab } from "./CampusTab";
import { RetailTab, ResearchTab } from "./RetailAndResearchTab";
import { MarketTab, ContractsTab } from "./MarketAndContractsTab";
import { InventoryTab, FinanceAndBotsTab } from "./InventoryAndBotsTab";
import {
  Cpu,
  Factory,
  Package,
  Store,
  ArrowLeftRight,
  FileCheck2,
  FlaskConical,
  Bot,
  FastForward,
  Zap,
  LogOut,
  TrendingUp,
} from "lucide-react";

type TabId = "campus" | "inventory" | "retail" | "market" | "contracts" | "research" | "finance";

export function GameApp() {
  const [state, setState] = useState<FullGameState | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState<TabId>("campus");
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

  // 1-second local countdown tick
  useEffect(() => {
    const id = setInterval(() => {
      setLiveNow((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  async function adminAction(body: Record<string, unknown>, msg: string) {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      notify(msg);
      fetchState();
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setState(null);
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0c1117] text-slate-400 text-sm">
        Lade Silicon Empire...
      </div>
    );
  }

  if (!state) {
    return <AuthScreen onSuccess={fetchState} />;
  }

  const readyJobsCount = state.productionJobs.filter((j) => j.end_time <= liveNow).length;
  const ev = state.gameState.activeEvent;

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: "campus", label: "Firmengelände", icon: <Factory className="w-4 h-4" />, badge: readyJobsCount || undefined },
    { id: "inventory", label: "Lager & Kette", icon: <Package className="w-4 h-4" /> },
    { id: "retail", label: "Tech-Store", icon: <Store className="w-4 h-4" /> },
    { id: "market", label: "B2B-Börse", icon: <ArrowLeftRight className="w-4 h-4" /> },
    { id: "contracts", label: "NPC-Aufträge", icon: <FileCheck2 className="w-4 h-4" /> },
    { id: "research", label: "Forschung", icon: <FlaskConical className="w-4 h-4" /> },
    { id: "finance", label: "Finanzen & Bots", icon: <Bot className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0c1117] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-[#111720] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-slate-100">{state.user.company_name}</span>
                <span className="text-[11px] font-mono text-slate-400">@{state.user.username}</span>
              </div>
              <div className="text-base font-mono font-semibold text-emerald-400 tabular-nums">
                ${state.user.cash.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          {/* Time & Speed Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                adminAction(
                  { action: "toggle_speed" },
                  `Zeit-Modus: ${state.gameState.speedMode === "fast" ? "Echtzeit" : "Schnelltest (10–30s)"}`
                )
              }
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer transition ${
                state.gameState.speedMode === "fast"
                  ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                  : "bg-slate-800 border-slate-700 text-slate-300"
              }`}
              title="Zwischen Schnelltest und Echtzeit umschalten"
            >
              <Zap className="w-3.5 h-3.5" />
              {state.gameState.speedMode === "fast" ? "Schnelltest-Modus" : "Echtzeit-Modus"}
            </button>

            <button
              onClick={() => adminAction({ action: "advance_time", seconds: 3600 }, "Spielzeit +1 Stunde vorgespult!")}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5 text-sky-400" /> +1h
            </button>

            <button
              onClick={() => adminAction({ action: "advance_time", seconds: 86400 }, "Spielzeit +24 Stunden vorgespult!")}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5 text-sky-400" /> +24h
            </button>

            <button
              onClick={logout}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 cursor-pointer"
              title="Abmelden"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Daily Event Banner */}
        <div className="bg-[#0c1117] border-t border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="font-semibold text-sky-300">Tages-Event: {ev.title}</span>
              <span className="text-slate-400">— {ev.description}</span>
            </div>
            <button
              onClick={() => adminAction({ action: "rotate_event" }, "Nächstes Tages-Event aktiviert!")}
              className="text-[11px] font-mono text-slate-400 hover:text-slate-200 underline cursor-pointer"
            >
              Event wechseln
            </button>
          </div>
        </div>

        {/* Nav Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-slate-800/60">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? "border-sky-500 text-sky-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.icon}
              {t.label}
              {t.badge ? (
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-emerald-500 text-slate-950 font-bold">
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {tab === "campus" && <CampusTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "inventory" && <InventoryTab state={state} />}
        {tab === "retail" && <RetailTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "market" && <MarketTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "contracts" && <ContractsTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "research" && <ResearchTab state={state} liveNow={liveNow} onRefresh={fetchState} notify={notify} />}
        {tab === "finance" && <FinanceAndBotsTab state={state} onRefresh={fetchState} notify={notify} />}
      </main>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-xl text-xs font-medium ${
            toast.isError
              ? "bg-rose-950/95 border-rose-500/50 text-rose-200"
              : "bg-slate-900/95 border-emerald-500/50 text-emerald-200"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
