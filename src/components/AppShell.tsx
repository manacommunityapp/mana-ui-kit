import { useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { NavIcon } from "./NavIcon";

export interface AppShellNavItem {
  id: string;
  label: ReactNode;
  href?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}

export interface AppShellNavGroup {
  id: string;
  title?: ReactNode;
  items: readonly AppShellNavItem[];
  defaultOpen?: boolean;
}

export interface AppShellProps {
  brand: ReactNode;
  portalName?: ReactNode;
  navGroups: readonly AppShellNavGroup[];
  activeItemId?: string;
  onNavigate?: (item: AppShellNavItem) => void;
  headerActions?: ReactNode;
  /** Optional profile/account menu rendered on the far right of the header. */
  userMenu?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Sidebar surface theme: "surface" (default card) or "brand" (Mana indigo gradient). */
  sidebarVariant?: "surface" | "brand";
  /** Show live menu search input in sidebar (defaults to true when total items > 6). */
  showMenuFilter?: boolean;
  /** Allow collapsing the desktop sidebar into a compact rail. */
  collapsibleSidebar?: boolean;
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0 transition-transform duration-150", open ? "rotate-0" : "-rotate-90")}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function CollapseRailIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
      {collapsed ? <polyline points="13 9 16 12 13 15" /> : <polyline points="16 9 13 12 16 15" />}
    </svg>
  );
}

function itemLabelText(label: ReactNode): string {
  if (typeof label === "string" || typeof label === "number") return String(label);
  return "";
}

export interface NavGroupOpenState {
  compact: boolean;
  hasQuery: boolean;
  hasActive: boolean;
  defaultOpen?: boolean;
  override?: boolean;
}

/** Resolves whether a sidebar group is expanded, letting explicit clicks override defaults and active state. */
export function isNavGroupOpen({ compact, hasQuery, hasActive, defaultOpen, override }: NavGroupOpenState): boolean {
  if (compact || hasQuery) return true;
  return override ?? (hasActive || defaultOpen !== false);
}

/**
 * Responsive portal shell: collapsible/filterable sidebar + sticky blurred top bar + profile slot.
 * Router-agnostic: provides real anchors by default; pass `onNavigate` to integrate with any router.
 */
export function AppShell({
  brand,
  portalName,
  navGroups,
  activeItemId,
  onNavigate,
  headerActions,
  userMenu,
  footer,
  children,
  className,
  sidebarVariant = "surface",
  showMenuFilter,
  collapsibleSidebar = true,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [groupOverrides, setGroupOverrides] = useState<Record<string, boolean>>({});
  const isBrandSidebar = sidebarVariant === "brand";

  const totalItems = useMemo(
    () => navGroups.reduce((sum, group) => sum + group.items.length, 0),
    [navGroups],
  );
  const filterEnabled = showMenuFilter ?? totalItems > 6;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const query = filterText.trim().toLowerCase();
  const visibleGroups = useMemo(() => {
    if (!query) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const text = itemLabelText(item.label).toLowerCase();
          return !text || text.includes(query);
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [navGroups, query]);

  const toggleGroup = (groupId: string, currentlyOpen: boolean) => {
    setGroupOverrides((prev) => ({ ...prev, [groupId]: !currentlyOpen }));
  };

  const sidebarSurface = isBrandSidebar
    ? "bg-sidebar text-[var(--sidebar-foreground)] border-r border-[var(--sidebar-border)]"
    : "border-r border-[var(--border)] bg-[var(--card)]";

  const renderFilter = (isMobileDrawer: boolean) => {
    if (!filterEnabled || (!isMobileDrawer && collapsed)) return null;
    return (
      <div className="px-3 pt-3">
        <div className="relative">
          <span
            className={cn(
              "pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2",
              isBrandSidebar ? "text-[var(--sidebar-foreground)]/60" : "text-[var(--muted-foreground)]",
            )}
          >
            <SearchIcon />
          </span>
          <input
            type="search"
            value={filterText}
            onChange={(event) => setFilterText(event.target.value)}
            placeholder="Filter menu…"
            aria-label="Filter navigation menu"
            className={cn(
              "h-8 w-full rounded-lg border pl-8 pr-7 text-xs outline-none transition-colors",
              isBrandSidebar
                ? "border-white/15 bg-white/10 text-white placeholder:text-indigo-200/70 focus:border-white/35 focus:bg-white/15"
                : "border-[var(--border)] bg-[var(--muted)]/50 text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:border-[var(--ring)] focus:bg-[var(--card)]",
            )}
          />
          {filterText ? (
            <button
              type="button"
              onClick={() => setFilterText("")}
              aria-label="Clear menu filter"
              className={cn(
                "absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5",
                isBrandSidebar ? "text-indigo-200 hover:text-white" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
              )}
            >
              <CloseIcon />
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  const renderNav = (isMobileDrawer: boolean) => {
    const compact = !isMobileDrawer && collapsed;
    return (
      <nav
        aria-label={typeof portalName === "string" ? `${portalName} navigation` : "Portal navigation"}
        className={cn("hide-scrollbar flex flex-1 flex-col gap-4 overflow-y-auto py-3", compact ? "px-2" : "px-3")}
      >
        {visibleGroups.length === 0 ? (
          <div className="px-2 py-6 text-center text-xs">
            <p className={isBrandSidebar ? "text-indigo-100/80" : "text-[var(--muted-foreground)]"}>
              No menu items match &ldquo;{filterText}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setFilterText("")}
              className={cn("mt-2 font-semibold underline", isBrandSidebar ? "text-amber-200" : "text-[var(--primary)]")}
            >
              Clear filter
            </button>
          </div>
        ) : (
          visibleGroups.map((group) => {
            const hasActive = group.items.some((item) => item.id === activeItemId);
            const isOpen = isNavGroupOpen({
              compact,
              hasQuery: Boolean(query),
              hasActive,
              defaultOpen: group.defaultOpen,
              override: groupOverrides[group.id],
            });

            return (
              <div key={group.id} className="space-y-1">
                {group.title && !compact ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleGroup(group.id, isOpen)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-3 py-1 text-left text-[11px] font-semibold uppercase tracking-wider transition-colors",
                      isBrandSidebar
                        ? "text-[var(--sidebar-foreground)]/70 hover:bg-white/5 hover:text-white"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]/60 hover:text-[var(--foreground)]",
                    )}
                  >
                    <span className="truncate">{group.title}</span>
                    <ChevronIcon open={isOpen} />
                  </button>
                ) : null}

                {isOpen ? (
                  <ul className="space-y-1">
                    {group.items.map((item) => {
                      const active = item.id === activeItemId;
                      const labelText = itemLabelText(item.label);
                      const classes = cn(
                        "flex w-full items-center rounded-lg text-sm font-medium transition-colors",
                        compact ? "h-10 justify-center px-0" : "gap-2.5 px-3 py-2",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                        isBrandSidebar
                          ? active
                            ? "bg-white/15 text-white shadow-sm ring-1 ring-white/15"
                            : "text-[var(--sidebar-foreground)]/90 hover:bg-white/10 hover:text-white"
                          : active
                            ? "bg-[var(--mana-accent-soft)] text-[var(--primary)] shadow-xs"
                            : "text-[var(--foreground)] hover:bg-[var(--muted)]",
                        item.disabled && "pointer-events-none opacity-50",
                      );
                      const resolvedIcon = item.icon ?? <NavIcon itemId={item.id} />;
                      const content = compact ? (
                        <span className="flex h-4 w-4 items-center justify-center" aria-hidden="true">
                          {item.icon ? item.icon : <NavIcon itemId={item.id} />}
                        </span>
                      ) : (
                        <>
                          <span
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center transition-colors",
                              isBrandSidebar
                                ? active
                                  ? "text-white"
                                  : "text-[var(--sidebar-foreground)]/70"
                                : active
                                  ? "text-[var(--primary)]"
                                  : "text-[var(--muted-foreground)]",
                            )}
                            aria-hidden="true"
                          >
                            {resolvedIcon}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                          {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
                        </>
                      );
                      return (
                        <li key={item.id}>
                          {item.href ? (
                            <a
                              href={item.href}
                              title={compact && labelText ? labelText : undefined}
                              aria-label={compact && labelText ? labelText : undefined}
                              aria-disabled={item.disabled ? "true" : undefined}
                              aria-current={active ? "page" : undefined}
                              className={classes}
                              onClick={(event) => {
                                if (onNavigate) {
                                  event.preventDefault();
                                  onNavigate(item);
                                  setMobileOpen(false);
                                }
                              }}
                            >
                              {content}
                            </a>
                          ) : (
                            <button
                              type="button"
                              title={compact && labelText ? labelText : undefined}
                              aria-label={compact && labelText ? labelText : undefined}
                              disabled={item.disabled}
                              className={classes}
                              onClick={() => {
                                onNavigate?.(item);
                                setMobileOpen(false);
                              }}
                            >
                              {content}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })
        )}
      </nav>
    );
  };

  return (
    <div className={cn("flex min-h-screen bg-[var(--background)] text-[var(--foreground)]", className)}>
      <aside className={cn("hidden shrink-0 flex-col transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-hidden", collapsed ? "w-[72px]" : "w-64", sidebarSurface)}>
        <div
          className={cn(
            "flex h-16 items-center border-b",
            collapsed ? "justify-center px-2" : "justify-between gap-2 px-5",
            isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]",
          )}
        >
          {!collapsed ? (
            <div className="min-w-0">
              <div className="font-heading text-base font-bold leading-tight">{brand}</div>
              {portalName ? (
                <div className={cn("truncate text-xs", isBrandSidebar ? "text-[var(--sidebar-foreground)]/75" : "text-[var(--muted-foreground)]")}>
                  {portalName}
                </div>
              ) : null}
            </div>
          ) : null}
          {collapsibleSidebar ? (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "rounded-lg p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                isBrandSidebar ? "text-[var(--sidebar-foreground)]/80 hover:bg-white/10 hover:text-white" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]",
              )}
            >
              <CollapseRailIcon collapsed={collapsed} />
            </button>
          ) : null}
        </div>
        {renderFilter(false)}
        {renderNav(false)}
        {footer && !collapsed ? (
          <div className={cn("border-t px-4 py-3 text-sm", isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]")}>
            {footer}
          </div>
        ) : null}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Portal navigation menu">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className={cn("relative flex h-full w-72 max-w-[85vw] flex-col shadow-xl", sidebarSurface)}>
            <div className={cn("flex h-16 items-center justify-between border-b px-5", isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]")}>
              <div className="font-heading text-base font-bold">{brand}</div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className={cn(
                  "rounded-lg p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                  isBrandSidebar ? "text-[var(--sidebar-foreground)] hover:bg-white/10" : "text-[var(--muted-foreground)] hover:bg-[var(--muted)]",
                )}
              >
                <CloseIcon />
              </button>
            </div>
            {renderFilter(true)}
            {renderNav(true)}
            {footer ? (
              <div className={cn("border-t px-4 py-3 text-sm", isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]")}>
                {footer}
              </div>
            ) : null}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--card)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              className="rounded-lg p-2 text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] lg:hidden"
            >
              <MenuIcon />
            </button>
            <span className="truncate font-heading text-sm font-semibold text-[var(--muted-foreground)] lg:hidden">{portalName}</span>
          </div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {headerActions}
            {userMenu}
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 safe-area-bottom">{children}</main>
      </div>
    </div>
  );
}
