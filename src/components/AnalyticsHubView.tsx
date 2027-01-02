import { useMemo, useState, type ReactNode } from "react";
import {
  analyticsTableToCsv,
  describeAnalyticsChange,
  formatAnalyticsValue,
  isoLocalDate,
  lastAnalyticsDays,
  type AnalyticsUnitValue,
} from "../lib/analyticsFormat";
import { cn } from "../lib/cn";
import { AnalyticsChartView, type AnalyticsChartData } from "./AnalyticsChartView";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { EmptyState } from "./EmptyState";
import { NotificationBanner } from "./NotificationBanner";
import { PageHeader } from "./PageHeader";
import { Spinner } from "./Spinner";
import { StatCard } from "./StatCard";

export interface AnalyticsModulePageSummary {
  key: string;
  label: string;
  description: string;
}

export interface AnalyticsModuleSummary {
  key: string;
  label: string;
  group: string;
  description: string;
  scope: "COMMUNITY" | "PLATFORM" | "WORKSPACE" | "PERSONAL";
  pages: readonly AnalyticsModulePageSummary[];
}

export interface AnalyticsReportKpi {
  key: string;
  label: string;
  value: number | null;
  unit: AnalyticsUnitValue;
  previous: number | null;
  better: "UP" | "DOWN" | "NEITHER";
  link: string | null;
}

export interface AnalyticsReportAttention {
  key: string;
  label: string;
  count: number;
  severity: "INFO" | "WARNING" | "CRITICAL";
  link: string | null;
}

export interface AnalyticsReportTableColumn {
  key: string;
  label: string;
  unit: AnalyticsUnitValue | null;
}

export interface AnalyticsReportTable {
  key: string;
  title: string;
  columns: readonly AnalyticsReportTableColumn[];
  rows: readonly Record<string, string | number | null>[];
}

export interface AnalyticsReportData {
  module: string;
  page: string;
  from: string;
  to: string;
  generatedAt: string;
  kpis: readonly AnalyticsReportKpi[];
  attention: readonly AnalyticsReportAttention[];
  charts: readonly AnalyticsChartData[];
  tables: readonly AnalyticsReportTable[];
  notes: readonly string[];
}

export interface AnalyticsHubIndexViewProps {
  title?: string;
  description?: string;
  modules: readonly AnalyticsModuleSummary[] | null | undefined;
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
  onRetry?: () => void;
  onOpenModule: (moduleKey: string) => void;
  onOpenPage?: (moduleKey: string, pageKey: string) => void;
  searchPlaceholder?: string;
}

export interface AnalyticsReportViewProps {
  report: AnalyticsReportData;
  resolveLink?: (link: string | null) => string | null;
  renderLink?: (to: string, children: ReactNode, className?: string) => ReactNode;
}

export interface AnalyticsReportPageViewProps {
  module: AnalyticsModuleSummary;
  page: AnalyticsModulePageSummary;
  modules?: readonly AnalyticsModuleSummary[] | null;
  from: string;
  to: string;
  maxDate?: string;
  report: AnalyticsReportData | null | undefined;
  loading?: boolean;
  fetching?: boolean;
  error?: string;
  onBack?: () => void;
  onSelectModule?: (moduleKey: string) => void;
  onSelectPage: (pageKey: string) => void;
  onChangePeriod: (range: { from: string; to: string }) => void;
  onRefresh?: () => void;
  resolveLink?: (backendLink: string | null) => string | null;
  onNavigateLink?: (href: string) => void;
}

const PERIOD_PRESETS = [7, 30, 90, 365] as const;

const SCOPE_BADGE_VARIANT: Record<AnalyticsModuleSummary["scope"], "primary" | "info" | "success" | "warning"> = {
  PLATFORM: "primary",
  COMMUNITY: "info",
  WORKSPACE: "success",
  PERSONAL: "warning",
};

const defaultRenderLink = (to: string, children: ReactNode, className?: string) => (
  <a href={to} className={className}>
    {children}
  </a>
);

function BarChartIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-[var(--primary)]" aria-hidden="true">
      <path d="M3 16.5a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 1 1.5 0v4.5a.75.75 0 0 1-.75.75ZM10 16.5a.75.75 0 0 1-.75-.75V4.25a.75.75 0 0 1 1.5 0v11.5a.75.75 0 0 1-.75.75ZM17 16.5a.75.75 0 0 1-.75-.75v-7.5a.75.75 0 0 1 1.5 0v7.5a.75.75 0 0 1-.75.75Z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-[var(--muted-foreground)]" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M9 3.5a5.5 5.5 0 1 0 3.473 9.766l3.63 3.63a.75.75 0 1 0 1.06-1.06l-3.63-3.63A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/** Lists all Analytics Hub modules available to the signed-in user, grouped by section with search and quick page chips. */
export function AnalyticsHubIndexView({
  title = "Analytics",
  description = "Figures for each part of your community",
  modules,
  loading = false,
  error = "",
  emptyMessage = "There are no analytics for your role in this community.",
  onRetry,
  onOpenModule,
  onOpenPage,
  searchPlaceholder = "Search analytics modules, metrics, or report tabs…",
}: AnalyticsHubIndexViewProps) {
  const [query, setQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("ALL");

  const allGroups = useMemo(() => {
    const set = new Set<string>();
    for (const mod of modules ?? []) set.add(mod.group);
    return Array.from(set);
  }, [modules]);

  const totalViews = useMemo(
    () => (modules ?? []).reduce((sum, mod) => sum + mod.pages.length, 0),
    [modules],
  );

  const scopeCount = useMemo(() => {
    const scopes = new Set<string>();
    for (const mod of modules ?? []) scopes.add(mod.scope);
    return scopes.size;
  }, [modules]);

  const filteredModules = useMemo(() => {
    if (!modules) return [];
    const normalized = query.trim().toLowerCase();
    return modules.filter((mod) => {
      if (selectedGroup !== "ALL" && mod.group !== selectedGroup) return false;
      if (!normalized) return true;
      const haystack = [
        mod.label,
        mod.key,
        mod.group,
        mod.description,
        mod.scope,
        ...mod.pages.map((p) => `${p.label} ${p.description}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [modules, query, selectedGroup]);

  const groups = useMemo(() => {
    const map = new Map<string, AnalyticsModuleSummary[]>();
    for (const mod of filteredModules) {
      map.set(mod.group, [...(map.get(mod.group) ?? []), mod]);
    }
    return map;
  }, [filteredModules]);

  const showControls = !loading && !error && Boolean(modules && modules.length > 1);

  return (
    <div className="space-y-6 text-left">
      <PageHeader title={title} description={description} />
      {loading ? (
        <div className="grid min-h-48 place-items-center">
          <Spinner label="Loading analytics" />
        </div>
      ) : error ? (
        <NotificationBanner variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
          </div>
        </NotificationBanner>
      ) : !modules || modules.length === 0 ? (
        <EmptyState title="No analytics available" description={emptyMessage} />
      ) : (
        <>
          {showControls ? (
            <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="relative flex min-w-[240px] flex-1 items-center">
                  <span className="pointer-events-none absolute left-3">
                    <SearchIcon />
                  </span>
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={searchPlaceholder}
                    aria-label="Search analytics modules"
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--input-background,var(--card))] pl-9 pr-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums text-[var(--muted-foreground)]">
                  <span>
                    <strong className="font-semibold text-[var(--foreground)]">{modules.length}</strong> modules
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="font-semibold text-[var(--foreground)]">{totalViews}</strong> report views
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="font-semibold text-[var(--foreground)]">{scopeCount}</strong>{" "}
                    {scopeCount === 1 ? "scope" : "scopes"}
                  </span>
                </div>
              </div>
              {allGroups.length > 1 ? (
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter analytics by category">
                  <button
                    type="button"
                    aria-pressed={selectedGroup === "ALL"}
                    onClick={() => setSelectedGroup("ALL")}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      selectedGroup === "ALL"
                        ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
                    )}
                  >
                    All ({modules.length})
                  </button>
                  {allGroups.map((group) => {
                    const count = modules.filter((m) => m.group === group).length;
                    const active = selectedGroup === group;
                    return (
                      <button
                        key={group}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedGroup(group)}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                          active
                            ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                            : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
                        )}
                      >
                        {group} ({count})
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {filteredModules.length === 0 ? (
            <EmptyState
              title="No matching analytics modules"
              description="Try clearing your search or selecting a different category."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setQuery("");
                    setSelectedGroup("ALL");
                  }}
                >
                  Reset filters
                </Button>
              }
            />
          ) : (
            Array.from(groups.entries()).map(([group, groupModules]) => (
              <section key={group} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[var(--foreground)]">{group}</h2>
                  <span className="text-xs tabular-nums text-[var(--muted-foreground)]">
                    {groupModules.length} {groupModules.length === 1 ? "module" : "modules"}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {groupModules.map((module) => (
                    <div
                      key={module.key}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-left shadow-sm transition-colors hover:border-[var(--mana-border-hover,var(--primary))]"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenModule(module.key)}
                            className="flex min-w-0 items-center gap-2 text-left font-bold text-[var(--foreground)] hover:text-[var(--primary)]"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--mana-accent-soft,rgba(79,70,229,0.1))]">
                              <BarChartIcon />
                            </span>
                            <span className="truncate">{module.label}</span>
                          </button>
                          <Badge variant={SCOPE_BADGE_VARIANT[module.scope]} className="shrink-0 text-[10px]">
                            {module.scope}
                          </Badge>
                        </div>
                        <p className="text-sm text-[var(--muted-foreground)]">{module.description}</p>
                      </div>
                      <div className="space-y-2.5 border-t border-[var(--border)] pt-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {module.pages.slice(0, 4).map((page) => (
                            <button
                              key={page.key}
                              type="button"
                              onClick={() => (onOpenPage ? onOpenPage(module.key, page.key) : onOpenModule(module.key))}
                              className="rounded-md border border-[var(--border)] bg-[var(--muted)]/50 px-2 py-0.5 text-xs font-medium text-[var(--foreground)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
                            >
                              {page.label}
                            </button>
                          ))}
                          {module.pages.length > 4 ? (
                            <span className="px-1 py-0.5 text-xs text-[var(--muted-foreground)]">
                              +{module.pages.length - 4} more
                            </span>
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="tabular-nums text-[var(--muted-foreground)]">
                            {module.pages.length} {module.pages.length === 1 ? "view" : "views"}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenModule(module.key)}
                            className="font-semibold text-[var(--primary)] hover:underline"
                          >
                            Open →
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </>
      )}
    </div>
  );
}

/** Renders a single Analytics Hub module page with page tabs, date controls, KPIs, alerts, charts, and sortable CSV tables. */
export function AnalyticsReportPageView({
  module,
  page,
  modules,
  from,
  to,
  maxDate = isoLocalDate(new Date()),
  report,
  loading = false,
  fetching = false,
  error = "",
  onBack,
  onSelectModule,
  onSelectPage,
  onChangePeriod,
  onRefresh,
  resolveLink = (link) => link,
  onNavigateLink,
}: AnalyticsReportPageViewProps) {
  return (
    <div className="space-y-5 text-left">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="All analytics"
              className="mt-0.5 rounded-lg border border-[var(--border)] bg-[var(--card)] p-2 text-[var(--foreground)] hover:bg-[var(--muted)]"
            >
              <ChevronLeftIcon />
            </button>
          ) : null}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl font-bold text-[var(--foreground)]">{module.label} analytics</h1>
              <Badge variant={SCOPE_BADGE_VARIANT[module.scope]}>{module.scope}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">{page.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {modules && modules.length > 1 && onSelectModule ? (
            <select
              aria-label="Switch analytics module"
              value={module.key}
              onChange={(event) => onSelectModule(event.target.value)}
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-semibold text-[var(--foreground)]"
            >
              {modules.map((candidate) => (
                <option key={candidate.key} value={candidate.key}>
                  {candidate.label}
                </option>
              ))}
            </select>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={() => typeof window !== "undefined" && window.print()}
            className="print:hidden"
          >
            Print / PDF
          </Button>
          {onRefresh ? (
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={fetching} className="print:hidden">
              {fetching ? "Refreshing…" : "Refresh"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5 shadow-sm print:hidden">
        <nav aria-label={`${module.label} pages`} className="flex gap-1.5 overflow-x-auto pb-0.5">
          {module.pages.map((candidate) => {
            const active = candidate.key === page.key;
            return (
              <button
                key={candidate.key}
                type="button"
                onClick={() => onSelectPage(candidate.key)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm"
                    : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
                )}
              >
                {candidate.label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            {PERIOD_PRESETS.map((days) => {
              const period = lastAnalyticsDays(days);
              const chosen = period.from === from && period.to === to;
              return (
                <button
                  key={days}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => onChangePeriod(period)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
                    chosen
                      ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                      : "border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]",
                  )}
                >
                  {days === 365 ? "1 year" : `${days} days`}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 font-medium text-[var(--muted-foreground)]">
              <span>From</span>
              <input
                type="date"
                value={from}
                max={to}
                onChange={(event) => event.target.value && onChangePeriod({ from: event.target.value, to })}
                className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-xs tabular-nums text-[var(--foreground)]"
              />
            </label>
            <label className="flex items-center gap-1.5 font-medium text-[var(--muted-foreground)]">
              <span>To</span>
              <input
                type="date"
                value={to}
                min={from}
                max={maxDate}
                onChange={(event) => event.target.value && onChangePeriod({ from, to: event.target.value })}
                className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-xs tabular-nums text-[var(--foreground)]"
              />
            </label>
          </div>
        </div>
      </div>

      {from > to ? (
        <NotificationBanner variant="error">The first day is after the last day.</NotificationBanner>
      ) : loading ? (
        <div className="grid min-h-48 place-items-center">
          <Spinner label="Loading figures" />
        </div>
      ) : error ? (
        <NotificationBanner variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            {onRefresh ? (
              <Button variant="outline" size="sm" onClick={onRefresh}>
                Try again
              </Button>
            ) : null}
          </div>
        </NotificationBanner>
      ) : report ? (
        <AnalyticsReportView
          report={report}
          resolveLink={resolveLink}
          renderLink={(toHref, children, className) => (
            <a
              href={toHref}
              className={className}
              onClick={(event) => {
                if (onNavigateLink) {
                  event.preventDefault();
                  onNavigateLink(toHref);
                }
              }}
            >
              {children}
            </a>
          )}
        />
      ) : null}
    </div>
  );
}

function ReportTableCard({ report, table }: { report: AnalyticsReportData; table: AnalyticsReportTable }) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sortedRows = useMemo(() => {
    if (!sortKey) return table.rows;
    const copy = [...table.rows];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [table.rows, sortKey, sortDir]);

  const toggleSort = (columnKey: string) => {
    if (sortKey === columnKey) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(columnKey);
      setSortDir("desc");
    }
  };

  const download = () => {
    const csv = analyticsTableToCsv(table);
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${report.module}-${table.key}-${report.from}-to-${report.to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">{table.title}</h2>
            <span className="text-xs tabular-nums text-[var(--muted-foreground)]">({table.rows.length})</span>
          </div>
          {table.rows.length > 0 ? (
            <Button size="sm" variant="outline" onClick={download} className="print:hidden">
              Export CSV
            </Button>
          ) : null}
        </div>
        {table.rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--muted-foreground)]">Nothing recorded in this period</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  {table.columns.map((column) => {
                    const active = sortKey === column.key;
                    return (
                      <th
                        key={column.key}
                        scope="col"
                        className={`p-2 font-medium text-[var(--muted-foreground)] ${column.unit ? "text-right" : "text-left"}`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSort(column.key)}
                          className="inline-flex items-center gap-1 hover:text-[var(--foreground)]"
                        >
                          <span>{column.label}</span>
                          {active ? (
                            <span aria-hidden="true" className="text-[10px]">
                              {sortDir === "asc" ? "▲" : "▼"}
                            </span>
                          ) : null}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--muted)]/40">
                    {table.columns.map((column) => (
                      <td
                        key={column.key}
                        className={`p-2 ${column.unit ? "text-right tabular-nums" : "text-left"}`}
                      >
                        {formatAnalyticsValue(row[column.key], column.unit)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Shared Analytics Hub report renderer (KPIs, attention items, charts, CSV-exportable tables, and notes). */
export function AnalyticsReportView({
  report,
  resolveLink = (link) => link,
  renderLink = defaultRenderLink,
}: AnalyticsReportViewProps) {
  return (
    <div className="space-y-6">
      {report.kpis.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {report.kpis.map((kpi) => {
            const change = describeAnalyticsChange(kpi);
            const target = resolveLink(kpi.link);
            const trendDirection = change?.tone === "good" ? "up" : change?.tone === "bad" ? "down" : "flat";
            const card = (
              <StatCard
                key={kpi.key}
                label={kpi.label}
                value={<span className="tabular-nums">{formatAnalyticsValue(kpi.value, kpi.unit)}</span>}
                trend={change ? { direction: trendDirection, label: `${change.text} vs prior` } : undefined}
                helper={target ? <span className="ml-auto font-semibold text-[var(--primary)]">Open →</span> : undefined}
                className={target ? "transition-colors hover:border-[var(--mana-border-hover,var(--primary))]" : undefined}
              />
            );
            return target ? (
              <div key={kpi.key}>{renderLink(target, card, "block")}</div>
            ) : (
              card
            );
          })}
        </div>
      ) : null}

      {report.attention.length > 0 ? (
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--foreground)]">Needs attention</h2>
              <span className="text-xs tabular-nums text-[var(--muted-foreground)]">
                {report.attention.length} {report.attention.length === 1 ? "item" : "items"}
              </span>
            </div>
            <ul className="space-y-2">
              {report.attention.map((item) => {
                const target = resolveLink(item.link);
                const variant = item.severity === "CRITICAL" ? "danger" : item.severity === "WARNING" ? "warning" : "info";
                const rowTone =
                  item.severity === "CRITICAL"
                    ? "border-[var(--mana-danger,#dc2626)]/25 bg-[var(--mana-danger,#dc2626)]/5"
                    : item.severity === "WARNING"
                      ? "border-[var(--mana-warning,#f59e0b)]/30 bg-[var(--mana-warning,#f59e0b)]/5"
                      : "border-[var(--border)] bg-[var(--muted)]/40";
                return (
                  <li
                    key={item.key}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ${rowTone}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Badge variant={variant} className="tabular-nums">
                        {formatAnalyticsValue(item.count, "COUNT")}
                      </Badge>
                      <span className="font-medium text-[var(--foreground)]">{item.label}</span>
                    </div>
                    {target ? renderLink(target, "Open →", "text-xs font-semibold text-[var(--primary)] hover:underline") : null}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {report.charts.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {report.charts.map((chart) => (
            <Card key={chart.key}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[var(--foreground)]">{chart.title}</h2>
                  <span className="rounded-md bg-[var(--muted)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                    {chart.type}
                  </span>
                </div>
                <AnalyticsChartView chart={chart} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {report.tables.map((table) => <ReportTableCard key={table.key} report={report} table={table} />)}

      <div className="space-y-1 text-xs text-[var(--muted-foreground)]">
        {report.notes.map((note) => <p key={note}>{note}</p>)}
        <p>Updated {new Date(report.generatedAt).toLocaleString("en-IN")}</p>
      </div>
    </div>
  );
}
