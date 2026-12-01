"use client";

import { useState } from "react";
import type { FullGameState } from "@/types/game";
import { Trophy, MessageSquare, Users, Send, Bot, Plus, LogOut } from "lucide-react";

interface Props {
  state: FullGameState;
  onRefresh: () => void;
  notify: (msg: string, isError?: boolean) => void;
}

export function CommunityTab({ state, onRefresh, notify }: Props) {
  const [chatInput, setChatInput] = useState("");
  const [synName, setSynName] = useState("");
  const [synTag, setSynTag] = useState("");
  const [synDesc, setSynDesc] = useState("");
  const [busy, setBusy] = useState(false);

  async function apiSocial(body: Record<string, unknown>, msg?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || "Error", true);
      else {
        if (msg) notify(msg);
        onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatInput("");
    apiSocial({ action: "send_chat", channel: "global", message: msg });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-100">Community, Leaderboard & Syndicates</h2>
        <p className="text-xs text-zinc-400">
          Compete on the global net-worth leaderboard, chat with other CEOs, and form Trade Syndicates.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Global Wealth Leaderboard */}
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Global Wealth Leaderboard
          </h3>
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {state.leaderboard.map((row, idx) => {
              const netWorth = row.cash + row.inv_value;
              const isMe = row.id === state.user.id;
              return (
                <div
                  key={row.id}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                    isMe ? "bg-zinc-800/80 border-zinc-500" : "bg-[#0b0b0d] border-zinc-800"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-zinc-400 w-5 shrink-0">#{idx + 1}</span>
                    <div className="min-w-0">
                      <div className="font-medium text-zinc-100 truncate flex items-center gap-1.5">
                        {row.syndicate_tag && (
                          <span className="px-1 py-0.5 text-[9px] font-mono rounded bg-zinc-800 text-zinc-300">
                            [{row.syndicate_tag}]
                          </span>
                        )}
                        {row.company_name}
                        {row.is_bot === 1 && <Bot className="w-3 h-3 text-amber-400 shrink-0" />}
                      </div>
                      <div className="text-[10px] text-zinc-400 font-mono">
                        {row.specialization} · {row.building_count} facilities
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-semibold text-emerald-400 tabular-nums shrink-0">
                    ${netWorth.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Global Corporate Chat */}
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-zinc-300" /> Global Trade Chat
            </h3>
            <div className="space-y-2 h-[370px] overflow-y-auto pr-1">
              {state.chatMessages.map((m) => (
                <div key={m.id} className="p-2.5 rounded-lg bg-[#0b0b0d] border border-zinc-800 text-xs">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {m.syndicate_tag && (
                      <span className="px-1 py-0.5 text-[9px] font-mono rounded bg-zinc-800 text-zinc-300">
                        [{m.syndicate_tag}]
                      </span>
                    )}
                    <span className="font-semibold text-zinc-200">{m.company_name}</span>
                    {m.is_bot === 1 && <Bot className="w-3 h-3 text-amber-400" />}
                  </div>
                  <p className="text-zinc-300 break-words">{m.message}</p>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={sendChat} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Post trade offer or message..."
              className="flex-1 px-3 py-2 rounded-lg bg-[#0b0b0d] border border-zinc-700 text-xs text-zinc-100"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Trade Syndicates (Alliances / Guilds) */}
        <div className="rounded-xl border border-zinc-800 bg-[#141417] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" /> Trade Syndicates (Alliances)
          </h3>

          {!state.mySyndicateId ? (
            <div className="p-3.5 rounded-lg bg-[#0b0b0d] border border-zinc-800 space-y-2.5">
              <div className="text-xs font-medium text-zinc-200">Found a New Syndicate</div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={synTag}
                  onChange={(e) => setSynTag(e.target.value.toUpperCase().slice(0, 5))}
                  placeholder="TAG"
                  className="px-2.5 py-1.5 rounded bg-[#141417] border border-zinc-700 text-xs font-mono text-zinc-100"
                />
                <input
                  type="text"
                  value={synName}
                  onChange={(e) => setSynName(e.target.value)}
                  placeholder="Syndicate Name"
                  className="col-span-2 px-2.5 py-1.5 rounded bg-[#141417] border border-zinc-700 text-xs text-zinc-100"
                />
              </div>
              <input
                type="text"
                value={synDesc}
                onChange={(e) => setSynDesc(e.target.value)}
                placeholder="Focus / description (optional)"
                className="w-full px-2.5 py-1.5 rounded bg-[#141417] border border-zinc-700 text-xs text-zinc-100"
              />
              <button
                disabled={busy}
                onClick={() => {
                  apiSocial(
                    { action: "create_syndicate", name: synName, tag: synTag, description: synDesc },
                    `Syndicate [${synTag}] ${synName} founded!`
                  );
                  setSynName("");
                  setSynTag("");
                  setSynDesc("");
                }}
                className="w-full py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Create Syndicate
              </button>
            </div>
          ) : (
            <button
              disabled={busy}
              onClick={() => apiSocial({ action: "leave_syndicate" }, "Left your syndicate.")}
              className="w-full py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Current Syndicate
            </button>
          )}

          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {state.syndicates.length === 0 ? (
              <p className="text-xs text-zinc-400">No syndicates founded yet. Be the first!</p>
            ) : (
              state.syndicates.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-lg bg-[#0b0b0d] border border-zinc-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-zinc-100">
                      <span className="font-mono text-emerald-400">[{s.tag}]</span> {s.name}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      {s.member_count} member(s) {s.description ? `· ${s.description}` : ""}
                    </div>
                  </div>
                  {!state.mySyndicateId && (
                    <button
                      disabled={busy}
                      onClick={() => apiSocial({ action: "join_syndicate", syndicateId: s.id }, `Joined [${s.tag}]!`)}
                      className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs cursor-pointer"
                    >
                      Join
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
