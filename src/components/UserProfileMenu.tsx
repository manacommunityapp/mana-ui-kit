import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";

export interface UserProfileMenuProps {
  name: string;
  email?: string | null;
  roleLabel?: string | null;
  avatarUrl?: string | null;
  contextLabel?: ReactNode;
  profileHref?: string;
  onProfileClick?: () => void;
  theme?: "light" | "dark";
  onToggleTheme?: () => void;
  onLogout: () => void;
  busy?: boolean;
  className?: string;
}

function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => Array.from(word)[0]?.toUpperCase())
      .join("") || "ME"
  );
}

function ChevronDownIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("hidden shrink-0 text-[var(--muted-foreground)] transition-transform duration-150 sm:block", open && "rotate-180 text-[var(--primary)]")}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function ThemeIcon({ dark }: { dark: boolean }) {
  if (dark) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function LogOutIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

/**
 * Shared portal header profile & account dropdown menu.
 * Matches mana-community-app's merged UserProfileMenu with avatar/initials fallback,
 * role/context info, Escape & click-outside dismissal, optional theme toggle, and Sign out.
 */
export function UserProfileMenu({
  name,
  email,
  roleLabel,
  avatarUrl,
  contextLabel,
  profileHref,
  onProfileClick,
  theme,
  onToggleTheme,
  onLogout,
  busy = false,
  className,
}: UserProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const displayName = name.trim() || email?.trim() || "Mana User";
  const firstName = displayName.split(/\s+/)[0] || "Account";
  const initials = initialsOf(displayName);
  const showAvatar = Boolean(avatarUrl) && !imgError;

  return (
    <div ref={menuRef} className={cn("relative shrink-0", className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex h-9 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1 pr-1 shadow-xs transition-colors",
          "hover:border-[var(--mana-border-hover)] hover:bg-[var(--muted)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
          "sm:pr-2.5",
        )}
      >
        {showAvatar ? (
          <img
            src={avatarUrl!}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-7 w-7 shrink-0 rounded-lg object-cover ring-1 ring-[var(--border)]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-[11px] font-bold text-white shadow-xs"
          >
            {initials}
          </span>
        )}
        <span className="hidden max-w-[110px] truncate text-xs font-semibold text-[var(--foreground)] sm:block">
          {firstName}
        </span>
        <span className="sr-only">{showAvatar ? `${firstName} ` : " "}profile and account menu</span>
        <ChevronDownIcon open={open} />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-xl"
        >
          <div className="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--muted)]/40 p-3.5">
            {showAvatar ? (
              <img
                src={avatarUrl!}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-[var(--border)]"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-bold text-white shadow-xs"
              >
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--foreground)]">{displayName}</p>
              {email ? <p className="truncate text-xs text-[var(--muted-foreground)]">{email}</p> : null}
              {roleLabel ? (
                <span className="mt-1 inline-block rounded-full bg-[var(--mana-accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--primary)]">
                  {roleLabel}
                </span>
              ) : null}
            </div>
          </div>

          {contextLabel ? (
            <div className="border-b border-[var(--border)] px-3.5 py-2 text-xs text-[var(--muted-foreground)]">
              {contextLabel}
            </div>
          ) : null}

          <div className="p-1.5">
            {profileHref ? (
              <a
                role="menuitem"
                href={profileHref}
                onClick={(event) => {
                  if (onProfileClick) {
                    event.preventDefault();
                    onProfileClick();
                  }
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
              >
                <UserIcon />
                <span>My Profile &amp; Account</span>
              </a>
            ) : onProfileClick ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onProfileClick();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
              >
                <UserIcon />
                <span>My Profile &amp; Account</span>
              </button>
            ) : null}

            {onToggleTheme ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleTheme();
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)]"
              >
                <ThemeIcon dark={theme === "dark"} />
                <span>{theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}</span>
              </button>
            ) : null}

            <button
              type="button"
              role="menuitem"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <LogOutIcon />
              <span>{busy ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
