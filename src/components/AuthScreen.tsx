"use client";

import { useState } from "react";
import { SPECIALIZATIONS, type SpecializationId } from "@/lib/catalog";
import { Cpu, Building2, Lock, User } from "lucide-react";

interface AuthScreenProps {
  onSuccess: () => void;
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [specialization, setSpecialization] = useState<SpecializationId>("agri_food");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, company_name: companyName, specialization }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
      } else {
        onSuccess();
      }
    } catch {
      setError("Network error while connecting.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0b0b0d]">
      <div className="w-full max-w-lg bg-[#141417] border border-zinc-800 rounded-xl p-7 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-100">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">Oligarchia</h1>
            <p className="text-xs text-zinc-400">Global Economy Tycoon · Economic Simulator</p>
          </div>
        </div>

        <div className="flex rounded-lg bg-[#0b0b0d] p-1 border border-zinc-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition cursor-pointer ${
              mode === "login" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition cursor-pointer ${
              mode === "register" ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Found Company
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className={mode === "register" ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Username</label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. ceo_alex"
                  className="w-full pl-9 pr-3 py-2 bg-[#0b0b0d] border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-zinc-400"
                />
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Company Name</label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Meridian Corp"
                    className="w-full pl-9 pr-3 py-2 bg-[#0b0b0d] border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-zinc-400"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-9 pr-3 py-2 bg-[#0b0b0d] border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-zinc-400"
              />
            </div>
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">
                Choose Starting Specialization (unlocks branch tech & permanent bonus)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(Object.keys(SPECIALIZATIONS) as SpecializationId[]).map((sid) => {
                  const sp = SPECIALIZATIONS[sid];
                  const active = specialization === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setSpecialization(sid)}
                      className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                        active
                          ? "bg-zinc-800 border-zinc-200 text-zinc-100"
                          : "bg-[#0b0b0d] border-zinc-800 text-zinc-400 hover:border-zinc-600"
                      }`}
                    >
                      <div className="text-xs font-semibold text-zinc-100">{sp.name}</div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">{sp.tagline}</div>
                      <div className="text-[10px] font-mono text-emerald-400 mt-1">{sp.bonusText}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-50 text-zinc-950 font-semibold text-sm transition cursor-pointer"
          >
            {loading
              ? "Loading..."
              : mode === "login"
              ? "Sign In"
              : `Found Company ($${SPECIALIZATIONS[specialization].startingCash.toLocaleString("en-US")})`}
          </button>
        </form>
      </div>
    </div>
  );
}
