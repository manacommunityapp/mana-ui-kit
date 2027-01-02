import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AppShell, Badge, Button, Card, CardTitle, DataTable, DateField, EmptyState, NavIcon, Modal, NotificationBanner, ProfileSummary, UserProfileMenu, cn, isNavGroupOpen } from "./index";

describe("@manacommunityapp/ui-kit", () => {
  it("joins class names and skips falsy values", () => {
    expect(cn("a", false, ["b", null, "c"], undefined)).toBe("a b c");
  });

  it("renders a loading button as disabled and busy", () => {
    const html = renderToStaticMarkup(<Button loading>Save</Button>);
    expect(html).toContain("disabled");
    expect(html).toContain('aria-busy="true"');
  });

  it("renders a dialog that can take the focus, between two stops that keep it inside", () => {
    const html = renderToStaticMarkup(<Modal open onClose={() => {}} title="New role">Name</Modal>);
    expect(html).toMatch(/<div tabindex="0"><\/div><div tabindex="-1" role="dialog" aria-modal="true".*<div tabindex="0"><\/div><\/div>$/s);
    expect(renderToStaticMarkup(<Modal open={false} onClose={() => {}} title="New role">Name</Modal>)).toBe("");
  });

  it("renders card, badge and table markup", () => {
    const html = renderToStaticMarkup(
      <Card>
        <CardTitle>Orders</CardTitle>
        <Badge variant="primary">New</Badge>
        <DataTable
          columns={[
            { key: "id", header: "Order" },
            { key: "total", header: "Total", cell: (row) => row.total.toFixed(2) },
          ]}
          rows={[{ id: "ORD-1", total: 250 }]}
        />
      </Card>,
    );
    expect(html).toContain("Orders");
    expect(html).toContain("ORD-1");
    expect(html).toContain("250.00");
  });

  it("renders table empty state when there are no rows", () => {
    const html = renderToStaticMarkup(
      <DataTable columns={[{ key: "id", header: "ID" }]} rows={[]} emptyState="Nothing here" />,
    );
    expect(html).toContain("Nothing here");
  });

  it("renders empty state title and description", () => {
    const html = renderToStaticMarkup(<EmptyState title="No orders yet" description="Orders will appear here." />);
    expect(html).toContain("No orders yet");
    expect(html).toContain("Orders will appear here.");
  });
  it("associates native date controls with their label and validation", () => {
    const html = renderToStaticMarkup(
      <DateField id="booking-date" label="Booking date" required min="2026-01-01" error="Select a date" />,
    );
    expect(html).toContain('for="booking-date"');
    expect(html).toContain('id="booking-date"');
    expect(html).toContain('type="date"');
    expect(html).toContain('min="2026-01-01"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="booking-date-message"');
    expect(html).toContain('id="booking-date-message"');
  });

  it("announces errors and success notifications with appropriate roles", () => {
    expect(renderToStaticMarkup(<NotificationBanner variant="error">Try again</NotificationBanner>)).toContain('role="alert"');
    const success = renderToStaticMarkup(<NotificationBanner variant="success" onDismiss={() => {}}>Saved</NotificationBanner>);
    expect(success).toContain('role="status"');
    expect(success).toContain('aria-label="Dismiss notification"');
  });

  it("renders profile initials and text without an external avatar", () => {
    const html = renderToStaticMarkup(<ProfileSummary name="Mana Resident" secondary="Community member" />);
    expect(html).toContain("MR");
    expect(html).toContain("Mana Resident");
    expect(html).toContain("Community member");
    expect(html).not.toContain("<img");
  });

  it("renders AppShell with sticky header, SVG menu button, active state, collapse rail, and brand sidebar variant", () => {
    const html = renderToStaticMarkup(
      <AppShell
        brand="Mana"
        portalName="Test Portal"
        sidebarVariant="brand"
        activeItemId="overview"
        userMenu={
          <UserProfileMenu
            name="Asha Rao"
            email="asha@example.com"
            roleLabel="Admin"
            onLogout={() => {}}
          />
        }
        navGroups={[
          {
            id: "main",
            title: "Main",
            items: [
              { id: "overview", label: "Overview", href: "/" },
              { id: "i2", label: "Two", href: "/2" },
              { id: "i3", label: "Three", href: "/3" },
              { id: "i4", label: "Four", href: "/4" },
              { id: "i5", label: "Five", href: "/5" },
              { id: "i6", label: "Six", href: "/6" },
              { id: "i7", label: "Seven", href: "/7" },
            ],
          },
        ]}
      >
        <div>Body</div>
      </AppShell>,
    );
    expect(html).toContain("bg-sidebar");
    expect(html).toContain("lg:sticky lg:top-0 lg:flex lg:h-screen");
    expect(html).toContain("sticky top-0");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-label="Filter navigation menu"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-label="Collapse sidebar"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain("profile and account menu");
    expect(html).toContain('data-nav-icon="home"');
    expect(html).toContain("AR");
    expect(html).toContain("Asha");
    expect(html).toContain("<svg");
  });

  it("allows collapsing active groups and expanding defaultOpen=false groups", () => {
    expect(isNavGroupOpen({ compact: false, hasQuery: false, hasActive: true, defaultOpen: true })).toBe(true);
    expect(isNavGroupOpen({ compact: false, hasQuery: false, hasActive: true, defaultOpen: true, override: false })).toBe(false);
    expect(isNavGroupOpen({ compact: false, hasQuery: false, hasActive: false, defaultOpen: false })).toBe(false);
    expect(isNavGroupOpen({ compact: false, hasQuery: false, hasActive: false, defaultOpen: false, override: true })).toBe(true);
    expect(isNavGroupOpen({ compact: false, hasQuery: true, hasActive: false, defaultOpen: false, override: false })).toBe(true);
  });

  it("renders UserProfileMenu trigger with initials and accessible menu attributes", () => {
    const html = renderToStaticMarkup(
      <UserProfileMenu
        name="Mana Admin"
        email="admin@manacommunityhub.com"
        roleLabel="Community Admin"
        onLogout={() => {}}
      />,
    );
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("MA");
    expect(html).toContain("Mana");
    expect(html).not.toContain('role="menu"');
  });

  it("maps portal nav item ids to specific SVG icons instead of dot fallback", () => {
    const ids = [
      "pickup-scanner",
      "bulk-orders",
      "commission-rules",
      "capacity",
      "gst-khata",
      "fan-picks",
      "challenges",
      "rankings",
      "feed",
      "my-teams",
      "my-auctions",
      "venues",
      "interiors",
      "insta-help",
      "directory",
      "assets",
      "learning",
      "performance",
      "recruitment",
      "org-chart",
      "brs",
      "email-gallery",
      "promotions",
      "disputes",
    ];
    for (const id of ids) {
      const html = renderToStaticMarkup(<NavIcon itemId={id} />);
      expect(html, `expected specific icon for ${id}`).not.toContain('data-nav-icon="dot"');
    }
  });
});
