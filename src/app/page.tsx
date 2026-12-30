"use client";

import React, { useState } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  Globe2,
  Store,
  Cpu,
  Search,
  Loader2,
  KeyRound,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Play,
  Code2,
} from "lucide-react";

type TabId = "recall" | "tariff" | "return" | "mcp";

interface McpTool {
  name: string;
  description?: string;
  inputSchema?: {
    properties?: Record<string, { type?: string; description?: string }>;
    required?: string[];
  };
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>("recall");
  const [customApiKey, setCustomApiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);

  // Recall Screener state
  const [recallTitle, setRecallTitle] = useState("SPACE HEATER 1500W MODEL HX-200");
  const [recallBrand, setRecallBrand] = useState("");
  const [recallModel, setRecallModel] = useState("HX-200");
  const [recallRetailer, setRecallRetailer] = useState("target");
  const [recallPurchaseDate, setRecallPurchaseDate] = useState("2026-12-01");
  const [recallLoading, setRecallLoading] = useState(false);
  const [recallResult, setRecallResult] = useState<Record<string, unknown> | null>(null);
  const [recallError, setRecallError] = useState("");

  // Tariff & Duty state
  const [htsQuery, setHtsQuery] = useState("wireless headphones");
  const [htsResults, setHtsResults] = useState<Array<{ code?: string; hts_code?: string; description?: string }>>([]);
  const [htsSearching, setHtsSearching] = useState(false);
  const [htsCode, setHtsCode] = useState("8518302000");
  const [origin, setOrigin] = useState("CN");
  const [destination, setDestination] = useState("US");
  const [customsValue, setCustomsValue] = useState("250");
  const [shipMode, setShipMode] = useState("air");
  const [tariffLoading, setTariffLoading] = useState(false);
  const [tariffResult, setTariffResult] = useState<Record<string, unknown> | null>(null);
  const [compareResult, setCompareResult] = useState<Record<string, unknown> | null>(null);
  const [tariffError, setTariffError] = useState("");

  // Return Guardrail state
  const [storeQuery, setStoreQuery] = useState("Best Buy");
  const [storeSuggestions, setStoreSuggestions] = useState<Array<{ id?: string; store?: string; name?: string; country?: string }>>([]);
  const [selectedStore, setSelectedStore] = useState("best_buy");
  const [purchaseDate, setPurchaseDate] = useState("2026-12-01");
  const [channel, setChannel] = useState<"online" | "in_store">("online");
  const [condition, setCondition] = useState<"opened" | "unopened">("opened");
  const [returnLoading, setReturnLoading] = useState(false);
  const [returnResult, setReturnResult] = useState<Record<string, unknown> | null>(null);
  const [returnError, setReturnError] = useState("");

  // Live MCP state
  const [mcpTools, setMcpTools] = useState<McpTool[]>([]);
  const [mcpLoadingTools, setMcpLoadingTools] = useState(false);
  const [selectedMcpTool, setSelectedMcpTool] = useState("find_store");
  const [mcpArgsText, setMcpArgsText] = useState('{\n  "query": "best buy"\n}');
  const [mcpRunning, setMcpRunning] = useState(false);
  const [mcpOutput, setMcpOutput] = useState<unknown>(null);
  const [mcpError, setMcpError] = useState("");

  async function callRest(action: string, payload: Record<string, unknown>) {
    const res = await fetch("/api/pricemend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        payload,
        apiKey: customApiKey.trim() || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.data?.detail || json?.error || `Request failed (${res.status})`);
    }
    return json.data;
  }

  async function handleRecallCheck(e?: React.FormEvent) {
    e?.preventDefault();
    setRecallLoading(true);
    setRecallError("");
    try {
      const payload: Record<string, unknown> = {};
      if (recallTitle.trim()) payload.title = recallTitle.trim();
      if (recallBrand.trim()) payload.brand = recallBrand.trim();
      if (recallModel.trim()) payload.model = recallModel.trim();
      if (recallRetailer.trim()) payload.retailer_id = recallRetailer.trim();
      if (recallPurchaseDate.trim()) payload.purchase_date = recallPurchaseDate.trim();
      const data = await callRest("recall_check", payload);
      setRecallResult(data);
    } catch (err) {
      setRecallError(err instanceof Error ? err.message : "Failed to check recall");
    } finally {
      setRecallLoading(false);
    }
  }

  async function handleHtsSearch() {
    if (!htsQuery.trim()) return;
    setHtsSearching(true);
    setTariffError("");
    try {
      const data = await callRest("hts_search", { q: htsQuery.trim() });
      const list = Array.isArray(data) ? data : data?.results || data?.items || [];
      setHtsResults(list.slice(0, 6));
    } catch (err) {
      setTariffError(err instanceof Error ? err.message : "HTS search failed");
    } finally {
      setHtsSearching(false);
    }
  }

  async function handleTariffRun(e?: React.FormEvent) {
    e?.preventDefault();
    setTariffLoading(true);
    setTariffError("");
    try {
      const val = Number(customsValue) || 100;
      const [single, compare] = await Promise.all([
        callRest("tariff_duty", {
          hts_code: htsCode.trim(),
          origin,
          destination,
          value: val,
          mode: shipMode,
        }),
        callRest("tariff_compare", {
          hts_code: htsCode.trim(),
          origin,
          destinations: ["US", "GB", "DE", "FR"],
          values: { US: val, GB: val, DE: val, FR: val },
          mode: shipMode,
        }).catch(() => null),
      ]);
      setTariffResult(single);
      setCompareResult(compare);
    } catch (err) {
      setTariffError(err instanceof Error ? err.message : "Duty calculation failed");
    } finally {
      setTariffLoading(false);
    }
  }

  async function handleStoreSearch() {
    if (!storeQuery.trim()) return;
    setReturnError("");
    try {
      const data = await callRest("store_search", { q: storeQuery.trim() });
      const list = Array.isArray(data) ? data : data?.matches || data?.results || data?.retailers || [];
      setStoreSuggestions(list.slice(0, 6));
    } catch (err) {
      setReturnError(err instanceof Error ? err.message : "Store search failed");
    }
  }

  async function handleReturnCheck(e?: React.FormEvent, overrideStore?: string) {
    e?.preventDefault();
    setReturnLoading(true);
    setReturnError("");
    try {
      const data = await callRest("eligibility", {
        store: overrideStore || selectedStore,
        purchase_date: purchaseDate,
        channel,
        condition,
      });
      setReturnResult(data);
    } catch (err) {
      setReturnError(err instanceof Error ? err.message : "Eligibility check failed");
    } finally {
      setReturnLoading(false);
    }
  }

  async function handleLoadMcpTools() {
    setMcpLoadingTools(true);
    setMcpError("");
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "tools/list",
          apiKey: customApiKey.trim() || undefined,
        }),
      });
      const json = await res.json();
      const tools = json?.data?.result?.tools || [];
      setMcpTools(tools);
      if (!tools.length && json?.error) {
        setMcpError(json.error);
      }
    } catch (err) {
      setMcpError(err instanceof Error ? err.message : "Failed to load MCP tools");
    } finally {
      setMcpLoadingTools(false);
    }
  }

  async function handleRunMcpTool(e?: React.FormEvent) {
    e?.preventDefault();
    setMcpRunning(true);
    setMcpError("");
    try {
      const parsedArgs = JSON.parse(mcpArgsText || "{}");
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "tools/call",
          params: { name: selectedMcpTool, arguments: parsedArgs },
          apiKey: customApiKey.trim() || undefined,
        }),
      });
      const json = await res.json();
      setMcpOutput(json?.data?.result || json?.data || json);
    } catch (err) {
      setMcpError(err instanceof Error ? err.message : "Invalid JSON or MCP call failed");
    } finally {
      setMcpRunning(false);
    }
  }

  const recallResale = recallResult?.resale as Record<string, unknown> | undefined;
  const recallVerdict = String(
    recallResale?.verdict ||
      (recallResult?.recalled ? "do_not_sell" : recallResult ? "no_recall_found" : "")
  ).toLowerCase();

  const recallMatches = Array.isArray(recallResult?.matches)
    ? (recallResult.matches as Record<string, unknown>[])
    : [];

  const recallStatusMeta = (() => {
    if (recallVerdict === "do_not_sell" || Boolean(recallResult?.recalled)) {
      return {
        tone: "danger" as const,
        badgeText: "RECALL MATCH FOUND",
        guidance:
          String(recallResale?.reason || recallResale?.guidance || "") ||
          "Active recall match detected. Do not list or resell this item.",
        containerClass: "border-rose-500/40 bg-rose-500/10",
        badgeClass: "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40",
        titleClass: "text-rose-200",
      };
    }
    if (
      recallVerdict === "verify" ||
      recallVerdict === "manual_review" ||
      recallVerdict === "caution" ||
      recallMatches.length > 0
    ) {
      return {
        tone: "warning" as const,
        badgeText: "MANUAL CHECK REQUIRED",
        guidance:
          String(recallResale?.reason || recallResale?.guidance || "") ||
          "Do not assume safe to list — verify exact model, lot, or recall history before listing.",
        containerClass: "border-amber-500/40 bg-amber-500/10",
        badgeClass: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40",
        titleClass: "text-amber-200",
      };
    }
    return {
      tone: "clear" as const,
      badgeText: "NO ACTIVE RECALL",
      guidance:
        String(recallResale?.reason || recallResale?.guidance || "") ||
        "No active CPSC, FDA, or NHTSA recall found for this query.",
      containerClass: "border-slate-800 bg-slate-950/80",
      badgeClass: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40",
      titleClass: "text-white",
    };
  })();

  const eligibility = returnResult?.eligibility as Record<string, unknown> | undefined;
  const merchantScore = returnResult?.merchantScore as Record<string, unknown> | undefined;

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0b1120]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-400/30">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  Pricemend Commerce Shield
                </h1>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/30">
                  Live API + MCP
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Customer Copilot for Marketplace Safety, Cross-Border Duties & Return Guardrails
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowKeyInput((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
              {customApiKey ? "Custom Key Active" : "Server Trial Key Active"}
            </button>
            <a
              href="https://github.com/vivs18-star/pricemend-commerce-shield"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
            >
              GitHub <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://pricemend.com/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-400 hover:text-white"
            >
              API Docs <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {showKeyInput && (
          <div className="border-t border-slate-800/70 bg-slate-950/70 px-5 py-3">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
              <span className="text-xs text-slate-400">
                Optional override key (leave blank to use Vivek&apos;s server-side Pricemend key):
              </span>
              <input
                type="password"
                value={customApiKey}
                onChange={(e) => setCustomApiKey(e.target.value)}
                placeholder="pm_live_..."
                className="w-72 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              {customApiKey && (
                <button
                  type="button"
                  onClick={() => setCustomApiKey("")}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-5 py-6">
        {/* Tabs */}
        <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { id: "recall" as TabId, label: "1. Recall Screener", icon: ShieldAlert, sub: "CPSC / FDA / NHTSA" },
            { id: "tariff" as TabId, label: "2. Import Duty & HTS", icon: Globe2, sub: "US / UK / EU Landed" },
            { id: "return" as TabId, label: "3. Return Guardrail", icon: Store, sub: "Eligibility & Score" },
            { id: "mcp" as TabId, label: "4. Remote MCP Server", icon: Cpu, sub: "pricemend.com/mcp" },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                  active
                    ? "border-emerald-500/50 bg-emerald-500/10 text-white shadow-sm shadow-emerald-950/50"
                    : "border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? "text-emerald-400" : "text-slate-500"}`} />
                <div>
                  <div className="text-sm font-semibold">{tab.label}</div>
                  <div className="text-[11px] text-slate-400">{tab.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* TAB 1: RECALL SCREENER */}
        {activeTab === "recall" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleRecallCheck}
              className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Pre-Listing Recall Check</h2>
                <span className="text-[11px] text-slate-400">POST /v1/recalls/check</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "Space Heater HX-200", title: "SPACE HEATER 1500W MODEL HX-200", model: "HX-200", brand: "" },
                  { label: "Infant Inclined Sleeper", title: "Fisher-Price Rock 'n Play Sleeper", model: "", brand: "Fisher-Price" },
                  { label: "Safe USB-C Hub", title: "Anker USB-C Hub 7-in-1", model: "A8346", brand: "Anker" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setRecallTitle(preset.title);
                      setRecallModel(preset.model);
                      setRecallBrand(preset.brand);
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] text-slate-300 hover:border-emerald-500/50 hover:text-white"
                  >
                    <Sparkles className="mr-1 inline h-3 w-3 text-emerald-400" />
                    {preset.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Product Title / Receipt Line</label>
                <input
                  value={recallTitle}
                  onChange={(e) => setRecallTitle(e.target.value)}
                  placeholder="e.g. SPACE HEATER 1500W MODEL HX-200"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Brand (optional)</label>
                  <input
                    value={recallBrand}
                    onChange={(e) => setRecallBrand(e.target.value)}
                    placeholder="e.g. Fisher-Price"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Model / UPC</label>
                  <input
                    value={recallModel}
                    onChange={(e) => setRecallModel(e.target.value)}
                    placeholder="e.g. HX-200"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Retailer ID (optional)</label>
                  <input
                    value={recallRetailer}
                    onChange={(e) => setRecallRetailer(e.target.value)}
                    placeholder="target / best_buy"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Purchase Date</label>
                  <input
                    type="date"
                    value={recallPurchaseDate}
                    onChange={(e) => setRecallPurchaseDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={recallLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {recallLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4" />}
                Screen Product Against CPSC / FDA / NHTSA
              </button>
            </form>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-7">
              <h3 className="mb-3 text-sm font-semibold text-slate-200">Screening Verdict</h3>
              {recallError && (
                <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {recallError}
                </div>
              )}
              {!recallResult ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                  Run a recall check to see live CPSC/FDA/NHTSA matches, resale verdict, and store return deadline.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className={`rounded-xl border p-4 ${recallStatusMeta.containerClass}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {recallStatusMeta.tone === "danger" ? (
                          <AlertTriangle className="h-7 w-7 text-rose-400" />
                        ) : recallStatusMeta.tone === "warning" ? (
                          <ShieldAlert className="h-7 w-7 text-amber-400" />
                        ) : (
                          <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                        )}
                        <div>
                          <div className="text-xs uppercase tracking-wider text-slate-400">Resale Verdict</div>
                          <div className={`text-lg font-bold ${recallStatusMeta.titleClass}`}>
                            {recallVerdict.replace(/_/g, " ").toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${recallStatusMeta.badgeClass}`}>
                        {recallStatusMeta.badgeText}
                      </span>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {recallStatusMeta.guidance}
                    </p>
                  </div>

                  {recallMatches.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-300">
                        Matched Recalls ({recallMatches.length})
                      </div>
                      {recallMatches.slice(0, 3).map((m, i) => (
                        <div key={i} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-rose-300">
                              {String(m.title || m.product_name || "Recall Notice")}
                            </span>
                            {(m.agency || m.recall_date) ? (
                              <span className="font-mono text-[11px] text-slate-400">
                                {[m.agency, m.recall_date].filter(Boolean).map(String).join(" · ")}
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-1 text-slate-400">{String(m.hazard || m.remedy || m.description || "")}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <details className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-white">
                      Inspect Raw Pricemend JSON
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto text-[11px] text-emerald-300">
                      {JSON.stringify(recallResult, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: TARIFF & DUTY */}
        {activeTab === "tariff" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Duty & Landed Cost</h2>
                <span className="text-[11px] text-slate-400">POST /v1/tariff/duty</span>
              </div>

              <div className="flex gap-2">
                <input
                  value={htsQuery}
                  onChange={(e) => setHtsQuery(e.target.value)}
                  placeholder="Search HTS code (e.g. headphones, laptop)..."
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleHtsSearch}
                  disabled={htsSearching}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:border-emerald-500/50"
                >
                  {htsSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                  HTS
                </button>
              </div>

              {htsResults.length > 0 && (
                <div className="max-h-36 space-y-1 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-2">
                  {htsResults.map((item, idx) => {
                    const code = item.hts_code || item.code || "";
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setHtsCode(code)}
                        className="block w-full rounded px-2 py-1 text-left text-[11px] text-slate-300 hover:bg-slate-800"
                      >
                        <span className="font-mono text-emerald-400">{code}</span> — {item.description}
                      </button>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleTariffRun} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">HTS Code</label>
                    <input
                      value={htsCode}
                      onChange={(e) => setHtsCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Customs Value</label>
                    <input
                      type="number"
                      value={customsValue}
                      onChange={(e) => setCustomsValue(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Origin</label>
                    <select
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
                    >
                      <option value="CN">China (CN)</option>
                      <option value="IN">India (IN)</option>
                      <option value="VN">Vietnam (VN)</option>
                      <option value="DE">Germany (DE)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Dest</label>
                    <select
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
                    >
                      <option value="US">USA (US)</option>
                      <option value="GB">UK (GB)</option>
                      <option value="DE">Germany (DE)</option>
                      <option value="FR">France (FR)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Mode</label>
                    <select
                      value={shipMode}
                      onChange={(e) => setShipMode(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white"
                    >
                      <option value="air">Air</option>
                      <option value="ocean">Ocean</option>
                      <option value="express">Express</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={tariffLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {tariffLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe2 className="h-4 w-4" />}
                  Calculate Duty & Compare US / UK / EU
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-7">
              <h3 className="mb-3 text-sm font-semibold text-slate-200">Duty Breakdown & Multi-Country Matrix</h3>
              {tariffError && (
                <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {tariffError}
                </div>
              )}
              {!tariffResult ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                  Run a duty calculation to inspect Section 301/232 surcharges, MPF/HMF fees, and US/UK/EU comparison.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                      <div className="text-[11px] text-slate-400">Total Duty</div>
                      <div className="mt-1 text-xl font-bold text-white">
                        ${String(tariffResult.total_duty ?? "—")}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                      <div className="text-[11px] text-slate-400">Effective Rate</div>
                      <div className="mt-1 text-xl font-bold text-amber-300">
                        {String(tariffResult.effective_rate_pct ?? "—")}%
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                      <div className="text-[11px] text-slate-400">Duty + Fees</div>
                      <div className="mt-1 text-xl font-bold text-emerald-400">
                        ${String(tariffResult.total_with_fees ?? tariffResult.total_duty ?? "—")}
                      </div>
                    </div>
                  </div>

                  {Array.isArray(tariffResult.additional) && tariffResult.additional.length > 0 && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
                      <div className="mb-1.5 font-semibold text-slate-300">Additional Tariffs Applied</div>
                      {tariffResult.additional.map((a: Record<string, unknown>, idx: number) => (
                        <div key={idx} className="flex justify-between py-0.5 text-slate-400">
                          <span>
                            {String(a.program || a.heading)} ({String(a.heading || "")})
                          </span>
                          <span className="font-mono text-amber-300">
                            {String(a.rate_pct)}% (${String(a.amount)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <details className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-white">
                      Inspect Raw Duty & Compare JSON
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto text-[11px] text-emerald-300">
                      {JSON.stringify({ single: tariffResult, compare: compareResult }, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: RETURN GUARDRAIL */}
        {activeTab === "return" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Return Eligibility & Trust</h2>
                <span className="text-[11px] text-slate-400">GET /v1/eligibility + score</span>
              </div>

              <div className="flex gap-2">
                <input
                  value={storeQuery}
                  onChange={(e) => setStoreQuery(e.target.value)}
                  placeholder="Search retailer (e.g. Best Buy, Target, Amazon)"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleStoreSearch}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:border-emerald-500/50"
                >
                  Find
                </button>
              </div>

              {storeSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {storeSuggestions.map((s, i) => {
                    const id = s.id || s.store || "";
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setSelectedStore(id);
                          handleReturnCheck(undefined, id);
                        }}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-emerald-300 hover:border-emerald-500"
                      >
                        {s.name || id} ({s.country || "US"})
                      </button>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleReturnCheck} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">Store ID</label>
                  <input
                    value={selectedStore}
                    onChange={(e) => setSelectedStore(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Purchased</label>
                    <input
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Channel</label>
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value as "online" | "in_store")}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                    >
                      <option value="online">Online</option>
                      <option value="in_store">In-store</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">Condition</label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value as "opened" | "unopened")}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white"
                    >
                      <option value="opened">Opened</option>
                      <option value="unopened">Unopened</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={returnLoading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {returnLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Store className="h-4 w-4" />}
                  Check Return Window & Merchant Score
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-7">
              <h3 className="mb-3 text-sm font-semibold text-slate-200">Policy & Trust Provenance</h3>
              {returnError && (
                <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {returnError}
                </div>
              )}
              {!eligibility ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                  Check a retailer to inspect return deadlines, restocking fees, holiday extensions, and merchant score.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                      <div className="text-[11px] text-slate-400">Eligible</div>
                      <div className={`mt-1 text-lg font-bold ${eligibility.eligible ? "text-emerald-400" : "text-rose-400"}`}>
                        {eligibility.eligible ? "YES" : "EXPIRED"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                      <div className="text-[11px] text-slate-400">Deadline ({String(eligibility.days_left ?? "—")}d left)</div>
                      <div className="mt-1 text-lg font-bold text-white">{String(eligibility.deadline || "—")}</div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                      <div className="text-[11px] text-slate-400">Merchant Score</div>
                      <div className="mt-1 text-lg font-bold text-emerald-300">
                        {merchantScore ? `${String(merchantScore.score ?? "—")} (${String(merchantScore.grade ?? "")})` : "—"}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs text-slate-300">
                    <div>
                      <span className="font-semibold text-white">Action:</span> {String(eligibility.action || "—")}
                    </div>
                    <div>
                      <span className="font-semibold text-white">Restocking / Fees:</span>{" "}
                      {String((eligibility.fees as Record<string, unknown> | undefined)?.fee_notes || "None")}
                    </div>
                    <div>
                      <span className="font-semibold text-white">Opened Condition:</span>{" "}
                      {String(eligibility.opened_condition || "—")}
                    </div>
                  </div>

                  <details className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-white">
                      Inspect Raw Policy & Merchant Score JSON
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto text-[11px] text-emerald-300">
                      {JSON.stringify(returnResult, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: LIVE REMOTE MCP SERVER */}
        {activeTab === "mcp" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Remote MCP Explorer</h2>
                <span className="font-mono text-[11px] text-emerald-400">pricemend.com/mcp</span>
              </div>

              <button
                type="button"
                onClick={handleLoadMcpTools}
                disabled={mcpLoadingTools}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                {mcpLoadingTools ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Code2 className="h-3.5 w-3.5" />}
                {mcpTools.length ? `Loaded ${mcpTools.length} Live MCP Tools (Refresh)` : "Fetch Live Tools via MCP tools/list"}
              </button>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { tool: "find_store", args: '{\n  "query": "best buy"\n}' },
                  { tool: "check_recall", args: '{\n  "title": "SPACE HEATER 1500W MODEL HX-200"\n}' },
                  { tool: "import_duty", args: '{\n  "hts_code": "8518302000",\n  "origin": "CN",\n  "destination": "US",\n  "value": 100\n}' },
                  { tool: "statutory_rights", args: '{\n  "country": "GB"\n}' },
                ].map((p) => (
                  <button
                    key={p.tool}
                    type="button"
                    onClick={() => {
                      setSelectedMcpTool(p.tool);
                      setMcpArgsText(p.args);
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-mono text-slate-300 hover:border-emerald-500"
                  >
                    {p.tool}
                  </button>
                ))}
              </div>

              <form onSubmit={handleRunMcpTool} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">MCP Tool Name</label>
                  {mcpTools.length > 0 ? (
                    <select
                      value={selectedMcpTool}
                      onChange={(e) => setSelectedMcpTool(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                    >
                      {mcpTools.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={selectedMcpTool}
                      onChange={(e) => setSelectedMcpTool(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white"
                    />
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">JSON Arguments</label>
                  <textarea
                    rows={5}
                    value={mcpArgsText}
                    onChange={(e) => setMcpArgsText(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={mcpRunning}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {mcpRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Execute MCP tools/call
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-7">
              <h3 className="mb-3 text-sm font-semibold text-slate-200">Live MCP JSON-RPC Response</h3>
              {mcpError && (
                <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {mcpError}
                </div>
              )}
              {!mcpOutput ? (
                <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                  Click &ldquo;Fetch Live Tools&rdquo; or &ldquo;Execute MCP tools/call&rdquo; to invoke Pricemend&apos;s Streamable HTTP MCP server live.
                </div>
              ) : (
                <pre className="max-h-[420px] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-[11px] text-emerald-300">
                  {JSON.stringify(mcpOutput, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
