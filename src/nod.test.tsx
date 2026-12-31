import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NodControlPanel, type NodPanelClient } from "./components/NodControlPanel";

describe("NodControlPanel", () => {
  it("renders portal skill, guardrails, and honest initial status badges", () => {
    const client: NodPanelClient = {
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

    const html = renderToStaticMarkup(
      <NodControlPanel
        client={client}
        appId="resident"
        portalName="Mana Resident App"
        skillName="mana-resident-lifestyle"
        guardrails={["Never expose another flat's private data."]}
      />,
    );

    expect(html).toContain("Nod Agent &amp; Trust Checks");
    expect(html).toContain("mana-resident-lifestyle");
    expect(html).toContain("MCP Bridge Offline");
    expect(html).toContain("Never expose another flat&#x27;s private data.");
  });
});
