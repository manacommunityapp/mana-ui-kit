import type { ReactNode } from "react";

type IconKey =
  | "home"
  | "analytics"
  | "users"
  | "shield"
  | "store"
  | "bag"
  | "calendar"
  | "wallet"
  | "message"
  | "bell"
  | "heart"
  | "school"
  | "building"
  | "truck"
  | "wrench"
  | "settings"
  | "search"
  | "layers"
  | "video"
  | "check"
  | "compass"
  | "sparkles"
  | "file"
  | "trophy"
  | "briefcase"
  | "dot";

function resolveIconKey(id: string): IconKey {
  const k = id.toLowerCase();
  if (k === "overview" || k === "home" || k.includes("interior")) return "home";
  if (k.includes("analytics") || k.includes("forecast") || k.includes("report") || k.includes("database") || k.includes("capacity") || k.includes("performance")) return "analytics";
  if (k.includes("audit") || k.includes("log") || k.includes("invoice") || k.includes("gst") || k.includes("khata") || k.includes("material-pass") || k.includes("credential")) return "file";
  if (k.includes("settings") || k.includes("config") || k.includes("flag")) return "settings";
  if (k.includes("search") || k.includes("discover") || k.includes("map")) return "search";
  if (k.includes("live-scor") || k.includes("tournament") || k.includes("trophy") || k.includes("fan-pick") || k.includes("challenge") || k.includes("ranking") || k.includes("auction")) return "trophy";
  if (k.includes("live") || k.includes("stream")) return "video";
  if (k.includes("health") || k.includes("clinical") || k.includes("diagnostic") || k.includes("wellness") || k.includes("followup") || k.includes("welfare") || k.includes("no-show")) return "heart";
  if (k.includes("ai-chat") || k.includes("sparkle") || k.includes("mkit") || k.includes("tool") || k.includes("promotion") || k.includes("coupon") || k.includes("flash-sale") || k.includes("loyalty")) return "sparkles";
  if (k.includes("social") || k.includes("chat") || k.includes("feed") || k.includes("community-hub") || k.includes("comms") || k.includes("communication") || k.includes("helpdesk") || k.includes("complaint") || k.includes("feedback") || k.includes("email")) return "message";
  if (k.includes("notice") || k.includes("announcement") || k.includes("alert")) return "bell";
  if (k.includes("wallet") || k.includes("finance") || k.includes("upi") || k.includes("payment") || k.includes("money") || k.includes("subscription") || k.includes("settlement") || k.includes("insurance") || k.includes("finops") || k.includes("commission") || k === "brs") return "wallet";
  if (k.includes("shield") || k.includes("access") || k.includes("role") || k.includes("permission") || k.includes("rbac") || k.includes("kyc") || k.includes("governance") || k.includes("security") || k.includes("turnstile") || k.includes("guard") || k.includes("qa") || k.includes("quality") || k.includes("recovery") || k.includes("dispute")) return "shield";
  if (k.includes("gate") || k.includes("visitor") || k.includes("arrival") || k.includes("bus") || k.includes("deliver") || k.includes("parcel") || k.includes("vehicle") || k.includes("parking") || k.includes("travel")) return "truck";
  if (k.includes("education") || k.includes("academy") || k.includes("academic") || k.includes("lms") || k.includes("school") || k.includes("teacher") || k.includes("parent") || k.includes("student") || k.includes("exam") || k.includes("skill") || k.includes("learning")) return "school";
  if (k.includes("cart") || k.includes("order") || k.includes("wishlist") || k.includes("bag") || k.includes("procure") || k.includes("fresh") || k.includes("product")) return "bag";
  if (k.includes("market") || k.includes("store") || k.includes("vendor") || k.includes("vertical") || k.includes("bazaar") || k.includes("inventory")) return "store";
  if (k.includes("event") || k.includes("booking") || k.includes("session") || k.includes("attendance") || k.includes("handover") || k.includes("activit") || k.includes("admission") || k.includes("facility") || k.includes("facilit")) return "calendar";
  if (k.includes("work-order") || k.includes("workorder") || k.includes("service") || k.includes("maintenance") || k.includes("housekeep") || k.includes("request") || k.includes("repair") || k.includes("insta-help")) return "wrench";
  if (k.includes("job") || k.includes("career") || k.includes("workforce") || k.includes("hr") || k.includes("staff") || k.includes("technician") || k.includes("crew") || k.includes("asset")) return "briefcase";
  if (k.includes("communit") || k.includes("organis") || k.includes("organiz") || k.includes("institution") || k.includes("property") || k.includes("household") || k.includes("cpos") || k.includes("campus") || k.includes("tenant") || k.includes("venue")) return "building";
  if (k.includes("member") || k.includes("user") || k.includes("customer") || k.includes("player") || k.includes("coach") || k.includes("trainer") || k.includes("my-mana") || k.includes("kitty") || k.includes("team") || k.includes("directory") || k.includes("org-chart") || k.includes("recruit")) return "users";
  if (k.includes("arch") || k.includes("module") || k.includes("integration") || k.includes("api") || k.includes("enterprise") || k.includes("platform") || k.includes("ops") || k.includes("terminal") || k.includes("field") || k.includes("cpn")) return "layers";
  if (k.includes("ecosystem") || k.includes("explore") || k.includes("sports")) return "compass";
  if (k.includes("approv") || k.includes("check") || k.includes("pickup")) return "check";
  return "dot";
}

function renderPaths(key: IconKey): ReactNode {
  switch (key) {
    case "home":
      return (
        <>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        </>
      );
    case "analytics":
      return (
        <>
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </>
      );
    case "users":
      return (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      );
    case "shield":
      return (
        <>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </>
      );
    case "store":
      return (
        <>
          <path d="M3 9l1.5-5h15L21 9" />
          <path d="M4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9" />
          <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        </>
      );
    case "bag":
      return (
        <>
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </>
      );
    case "calendar":
      return (
        <>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </>
      );
    case "wallet":
      return (
        <>
          <path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-1" />
          <path d="M16 12h5v4h-5a2 2 0 0 1 0-4z" />
        </>
      );
    case "message":
      return <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />;
    case "bell":
      return (
        <>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </>
      );
    case "heart":
      return <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />;
    case "school":
      return (
        <>
          <path d="M22 10L12 5 2 10l10 5 10-5z" />
          <path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5" />
        </>
      );
    case "building":
      return (
        <>
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01" />
        </>
      );
    case "truck":
      return (
        <>
          <rect x="1" y="3" width="15" height="13" rx="1" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </>
      );
    case "wrench":
      return <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />;
    case "settings":
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </>
      );
    case "search":
      return (
        <>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </>
      );
    case "layers":
      return (
        <>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </>
      );
    case "video":
      return (
        <>
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" />
        </>
      );
    case "check":
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 12l2 2 4-4" />
        </>
      );
    case "compass":
      return (
        <>
          <circle cx="12" cy="12" r="10" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </>
      );
    case "sparkles":
      return (
        <>
          <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
        </>
      );
    case "file":
      return (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </>
      );
    case "trophy":
      return (
        <>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2z" />
        </>
      );
    case "briefcase":
      return (
        <>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        </>
      );
    case "dot":
    default:
      return <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />;
  }
}

/**
 * Lightweight zero-dependency navigation icon matched by nav item id.
 * Used automatically by AppShell when a nav item does not supply a custom icon.
 */
export function NavIcon({ itemId, className }: { itemId: string; className?: string }) {
  const key = resolveIconKey(itemId);
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-nav-icon={key}
      className={className}
    >
      {renderPaths(key)}
    </svg>
  );
}
