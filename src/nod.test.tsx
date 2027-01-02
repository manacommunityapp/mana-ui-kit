import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NodControlPanel, NodModuleDrawerButton, type NodPanelClient, type NodPanelModuleOption } from "./index";

const stubClient: NodPanelClient = {
  nodPublicUrl: "http://localhost:4310",
  getStatus: async () => ({
    bridgeOnline: false,
    nodPublicUrl: "http://localhost:4310",
    nodReachable: false,
    n8nReachable: false,
    workflowsCount: 0,
    pendingApprovalsCount: 0,
  }),
  listApprovals: async () => [],
  dispatchTask: async () => ({ status: "unavailable", workflowId: "ticket-triage" }),
  resolveApproval: async () => ({ resolved: false }),
};

const sampleModules: NodPanelModuleOption[] = [
  { moduleKey: "overview", label: "Overview", workflowSlug: "cpos-property-portfolio-review" },
  {
    moduleKey: "brs",
    label: "Bank Reconciliation (BRS)",
    workflowSlug: "upi-wallet-transaction-review",
    defaultSummary: "Reconcile unmatched ledger entries",
    trustCheckDefaults: { financialImpactInr: 25000 },
  },
];

describe("NodControlPanel & NodModuleDrawerButton", () => {
  it("renders portal skill, active module, module selector, and honest offline status badges", () => {
    const html = renderToStaticMarkup(
      <NodControlPanel
        client={stubClient}
        appId="community-admin"
        portalName="Mana Community Admin"
        skillName="mana-community-admin"
        activeModule={sampleModules[1]}
        modules={sampleModules}
        guardrails={["Require Trust Check approval for financial impact >= INR 25,000."]}
      />,
    );

    expect(html).toContain("Nod Agent &amp; Trust Checks");
    expect(html).toContain("mana-community-admin");
    expect(html).toContain("Bank Reconciliation (BRS)");
    expect(html).toContain("upi-wallet-transaction-review");
    expect(html).toContain("MCP Bridge Offline");
    expect(html).toContain("Require Trust Check approval for financial impact &gt;= INR 25,000.");
  });

  it("renders compact drawer launcher button with active module label", () => {
    const html = renderToStaticMarkup(
      <NodModuleDrawerButton
        client={stubClient}
        appId="community-admin"
        portalName="Mana Community Admin"
        skillName="mana-community-admin"
        activeModule={sampleModules[1]}
        modules={sampleModules}
      />,
    );

    expect(html).toContain("Nod AI · Bank Reconciliation (BRS)");
  });
});
