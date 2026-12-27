import { useEffect, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";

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
}

export interface AppShellProps {
  brand: ReactNode;
  portalName?: ReactNode;
  navGroups: readonly AppShellNavGroup[];
  activeItemId?: string;
  onNavigate?: (item: AppShellNavItem) => void;
  headerActions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Sidebar surface theme: "surface" (default card) or "brand" (Mana indigo gradient). */
  sidebarVariant?: "surface" | "brand";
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

/**
 * Responsive portal shell: sidebar navigation + sticky blurred top bar + content area.
 * Router-agnostic: provides real anchors by default; pass `onNavigate` to
 * integrate with react-router (call `navigate(item.href)` and preventDefault).
 */
export function AppShell({
  brand,
  portalName,
  navGroups,
  activeItemId,
  onNavigate,
  headerActions,
  footer,
  children,
  className,
  sidebarVariant = "surface",
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isBrandSidebar = sidebarVariant === "brand";

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const sidebarSurface = isBrandSidebar
    ? "bg-sidebar text-[var(--sidebar-foreground)] border-r border-[var(--sidebar-border)]"
    : "border-r border-[var(--border)] bg-[var(--card)]";

  const renderNav = () => (
    <nav aria-label={typeof portalName === "string" ? `${portalName} navigation` : "Portal navigation"} className="hide-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {navGroups.map((group) => (
        <div key={group.id} className="space-y-1">
          {group.title ? (
            <div
              className={cn(
                "px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider",
                isBrandSidebar ? "text-[var(--sidebar-foreground)]/65" : "text-[var(--muted-foreground)]",
              )}
            >
              {group.title}
            </div>
          ) : null}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const active = item.id === activeItemId;
              const classes = cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
                isBrandSidebar
                  ? active
                    ? "bg-white/15 text-white shadow-sm"
                    : "text-[var(--sidebar-foreground)]/90 hover:bg-white/10 hover:text-white"
                  : active
                    ? "bg-[var(--mana-accent-soft)] text-[var(--primary)] shadow-xs"
                    : "text-[var(--foreground)] hover:bg-[var(--muted)]",
                item.disabled && "pointer-events-none opacity-50",
              );
              return (
                <li key={item.id}>
                  {item.href ? (
                    <a
                      href={item.href}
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
                      {item.icon ? <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">{item.icon}</span> : null}
                      <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                      {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
                    </a>
                  ) : (
                    <button type="button" disabled={item.disabled} className={classes} onClick={() => onNavigate?.(item)}>
                      {item.icon ? <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">{item.icon}</span> : null}
                      <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                      {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className={cn("flex min-h-screen bg-[var(--background)] text-[var(--foreground)]", className)}>
      <aside className={cn("hidden w-64 shrink-0 flex-col lg:flex", sidebarSurface)}>
        <div className={cn("flex items-center gap-2 border-b px-5 py-4", isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]")}>
          <div className="min-w-0">
            <div className="font-heading text-base font-bold leading-tight">{brand}</div>
            {portalName ? (
              <div className={cn("text-xs", isBrandSidebar ? "text-[var(--sidebar-foreground)]/75" : "text-[var(--muted-foreground)]")}>
                {portalName}
              </div>
            ) : null}
          </div>
        </div>
        {renderNav()}
        {footer ? <div className={cn("border-t px-4 py-3 text-sm", isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]")}>{footer}</div> : null}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Portal navigation menu">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <aside className={cn("relative flex h-full w-72 max-w-[85vw] flex-col shadow-xl", sidebarSurface)}>
            <div className={cn("flex items-center justify-between border-b px-5 py-4", isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]")}>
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
            {renderNav()}
            {footer ? <div className={cn("border-t px-4 py-3 text-sm", isBrandSidebar ? "border-[var(--sidebar-border)]" : "border-[var(--border)]")}>{footer}</div> : null}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--card)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              className="rounded-lg p-2 text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] lg:hidden"
            >
              <MenuIcon />
            </button>
            <span className="font-heading text-sm font-semibold text-[var(--muted-foreground)] lg:hidden">{portalName}</span>
          </div>
          <div className="flex items-center gap-2">{headerActions}</div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 safe-area-bottom">{children}</main>
      </div>
    </div>
  );
}
