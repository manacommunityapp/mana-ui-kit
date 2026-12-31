import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { Input } from "./Input";
import { NotificationBanner } from "./NotificationBanner";

export interface NodPanelStatus {
  bridgeOnline: boolean;
  nodPublicUrl: string;
  nodReachable: boolean;
  n8nReachable: boolean;
  workflowsCount: number;
  pendingApprovalsCount: number;
}

export interface NodPanelApproval {
  id: string;
  status: "pending" | "approved" | "rejected";
  actionKey: string;
  summary: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  reasons: string[];
  workflowSlug: string | null;
  createdAt: string;
}

export interface NodPanelClient {
  readonly nodPublicUrl: string;
  getStatus(): Promise<NodPanelStatus>;
  listApprovals(filter?: { status?: NodPanelApproval["status"]; appId?: string }): Promise<NodPanelApproval[]>;
  dispatchTask(req: { appId?: string; workflowSlug?: string; prompt?: string }): Promise<{
    status: "success" | "approval_required" | "unavailable" | "error";
    workflowId: string;
    message?: string;
    approval?: NodPanelApproval;
  }>;
  resolveApproval(approvalId: string, body: { approved: boolean; reviewer?: string; note?: string }): Promise<{
    resolved: boolean;
    message?: string;
  }>;
}

export interface NodControlPanelProps {
  client: NodPanelClient;
  appId: string;
  portalName: string;
  skillName: string;
  defaultWorkflow?: string;
  reviewerName?: string;
  guardrails?: readonly string[];
}

export function NodControlPanel({
  client,
  appId,
  portalName,
  skillName,
  defaultWorkflow,
  reviewerName,
  guardrails = [],
}: NodControlPanelProps) {
  const [status, setStatus] = useState<NodPanelStatus | null>(null);
  const [approvals, setApprovals] = useState<NodPanelApproval[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ variant: "info" | "success" | "warning" | "error"; text: string } | null>(null);

  const refresh = useCallback(async () => {
    const nextStatus = await client.getStatus();
    setStatus(nextStatus);
    if (nextStatus.bridgeOnline) {
      try {
        setApprovals(await client.listApprovals({ status: "pending", appId }));
      } catch {
        setApprovals([]);
      }
    } else {
      setApprovals([]);
    }
  }, [client, appId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function onDispatch(event: FormEvent) {
    event.preventDefault();
    if (!prompt.trim() || busy) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await client.dispatchTask({
        appId,
        workflowSlug: defaultWorkflow,
        prompt: prompt.trim(),
      });
      if (res.status === "approval_required") {
        setBanner({ variant: "warning", text: `Paused by Trust Check (${res.approval?.id ?? "pending"}). Approve below before execution.` });
        setPrompt("");
        await refresh();
      } else if (res.status === "success") {
        setBanner({ variant: "success", text: `Executed ${res.workflowId} via Nod MCP bridge.` });
        setPrompt("");
      } else {
        setBanner({ variant: "warning", text: res.message || "Nod MCP bridge or n8n is unavailable. No action was executed." });
      }
    } finally {
      setBusy(false);
    }
  }

  async function onResolve(approvalId: string, approved: boolean) {
    setBusy(true);
    setBanner(null);
    try {
      const res = await client.resolveApproval(approvalId, {
        approved,
        reviewer: reviewerName || `${appId}-admin`,
      });
      if (res.resolved) {
        setBanner({ variant: approved ? "success" : "info", text: `Approval ${approvalId} ${approved ? "approved" : "rejected"}.` });
      } else {
        setBanner({ variant: "error", text: res.message || "Could not update approval." });
      }
      await refresh();
    } catch (cause) {
      setBanner({ variant: "error", text: cause instanceof Error ? cause.message : "Could not resolve approval." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--foreground)]">Nod Agent &amp; Trust Checks</h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              {portalName} · Skill: <span className="font-mono">{skillName}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={status?.bridgeOnline ? "success" : "warning"}>
              {status?.bridgeOnline ? "MCP Bridge Online" : "MCP Bridge Offline"}
            </Badge>
            <Badge variant={status?.n8nReachable ? "info" : "default"}>
              {status?.n8nReachable ? `n8n Live (${status.workflowsCount})` : "n8n Offline"}
            </Badge>
            <Badge variant={status?.nodReachable ? "success" : "default"}>
              {status?.nodReachable ? "Nod UI Online" : "Nod UI Offline"}
            </Badge>
            <Button size="sm" variant="outline" onClick={() => void refresh()} disabled={busy}>
              Refresh
            </Button>
          </div>
        </div>

        {banner ? <NotificationBanner variant={banner.variant}>{banner.text}</NotificationBanner> : null}

        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => void onDispatch(event)}>
          <Input
            placeholder={`Ask Nod to run a ${portalName} task or draft a workflow…`}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            disabled={busy}
          />
          <Button type="submit" size="sm" disabled={busy || !prompt.trim()}>
            {busy ? "Running…" : "Send to Nod"}
          </Button>
        </form>

        {approvals.length > 0 ? (
          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Pending Trust Check Approvals ({approvals.length})
            </p>
            {approvals.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[var(--border)] p-3 text-sm">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <span>{item.summary}</span>
                    <Badge variant={item.riskLevel === "HIGH" ? "danger" : item.riskLevel === "MEDIUM" ? "warning" : "info"}>
                      {item.riskLevel}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)]">{item.reasons.join(" ")}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void onResolve(item.id, false)}>
                    Reject
                  </Button>
                  <Button size="sm" disabled={busy} onClick={() => void onResolve(item.id, true)}>
                    Approve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {guardrails.length > 0 ? (
          <ul className="list-disc space-y-0.5 pl-4 text-xs text-[var(--muted-foreground)]">
            {guardrails.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
