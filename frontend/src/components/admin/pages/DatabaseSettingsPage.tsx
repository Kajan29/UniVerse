import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Database, Loader2, RefreshCw, XCircle } from "lucide-react";
import { Skeleton } from "../../ui/skeleton";
import { adminDatabaseService, type AdminDatabaseSettings } from "@/services/adminDatabaseService";

const speedClassName = (speed: number | null) => {
  if (speed === null) return "text-slate-600";
  if (speed <= 50) return "text-emerald-600";
  if (speed <= 150) return "text-amber-600";
  return "text-rose-600";
};

export const DatabaseSettingsPage = () => {
  const [settings, setSettings] = useState<AdminDatabaseSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadSettings = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");
      const data = await adminDatabaseService.getDatabaseSettings();
      setSettings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load database settings.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  if (loading) {
    return (
      <div className="space-y-5">
        {/* Hero banner skeleton */}
        <Skeleton className="h-36 w-full rounded-2xl" />
        {/* 3 stat cards skeleton */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-3 w-36" />
            </div>
          ))}
        </div>
        {/* Connection string skeleton */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="gradient-hero rounded-2xl p-5 text-white shadow-card md:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-medium text-white/70">Admin Configuration</p>
            <h1 className="mt-1 text-2xl font-bold md:text-3xl">Database Settings</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/80 md:text-base">
              View the active database provider and run a live retrieve speed check.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadSettings(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Run Check
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {settings && (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Database className="h-4 w-4 text-violet-600" />
                Active Provider
              </div>
              <p className="mt-2 text-xl font-bold text-foreground">{settings.provider}</p>
              <p className="mt-1 text-xs text-muted-foreground">{settings.providerName}</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Activity className="h-4 w-4 text-indigo-600" />
                Retrieve Speed
              </div>
              <p className={`mt-2 text-xl font-bold ${speedClassName(settings.retrieveSpeedMs)}`}>
                {settings.retrieveSpeedMs === null ? "N/A" : `${settings.retrieveSpeedMs} ms`}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Measured with SELECT 1</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">Connection Status</div>
              <div className="mt-2 flex items-center gap-2">
                {settings.canConnect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <span className="text-base font-semibold text-emerald-700">Connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-rose-600" />
                    <span className="text-base font-semibold text-rose-700">Not Connected</span>
                  </>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Checked at {new Date(settings.checkedAtUtc).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-foreground">Connection String (Masked)</h2>
            <p className="mt-2 break-all rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              {settings.connectionStringMasked || "No connection string available"}
            </p>
          </div>

          {settings.checkError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              Last check error: {settings.checkError}
            </div>
          )}
        </>
      )}
    </div>
  );
};
