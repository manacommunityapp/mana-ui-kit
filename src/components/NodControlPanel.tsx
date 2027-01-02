import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { Input, Select } from "./Input";
import { Modal } from "./Modal";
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

export interface NodPanelModuleOption {
  moduleKey: string;
  label: string;
  workflowSlug: string;
  defaultSummary?: string;
  trustCheckDefaults?: {
    financialImpactInr?: number;
    broadcastsToCommunity?: boolean;
    mutatesLegalOrKyc?: boolean;
    isClinicalOrEmergency?: boolean;
    isDestructive?: boolean;
  };
}

export interface NodPanelClient {
  readonly nodPublicUrl: string;
  getStatus(): Promise<NodPanelStatus>;
  listApprovals(filter?: { status?: NodPanelApproval["status"]; appId?: string }): Promise<NodPanelApproval[]>;
  dispatchTask(req: {
    appId?: string;
    workflowSlug?: string;
    prompt?: string;
    payload?: Record<string, unknown>;
    trustCheck?: Record<string, unknown>;
  }): Promise<{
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
  activeModule?: NodPanelModuleOption | null;
  modules?: readonly NodPanelModuleOption[];
  reviewerName?: string;
  guardrails?: readonly string[];
}

export function NodControlPanel({
  client,
  appId,
  portalName,
  skillName,
  defaultWorkflow,
  activeModule = null,
  modules = [],
  reviewerName,
  guardrails = [],
}: NodControlPanelProps) {
  const [status, setStatus] = useState<NodPanelStatus | null>(null);
  const [approvals, setApprovals] = useState<NodPanelApproval[]>([]);
  const [selectedModuleKey, setSelectedModuleKey] = useState<string>(activeModule?.moduleKey ?? "");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ variant: "info" | "success" | "warning" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (activeModule?.moduleKey) {
      setSelectedModuleKey(activeModule.moduleKey);
    }
  }, [activeModule?.moduleKey]);

  const currentModule =
    modules.find((m) => m.moduleKey === selectedModuleKey) ??
    (selectedModuleKey && activeModule?.moduleKey === selectedModuleKey ? activeModule : activeModule) ??
    null;

  const resolvedWorkflow = currentModule?.workflowSlug || defaultWorkflow;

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
        workflowSlug: resolvedWorkflow,
        prompt: prompt.trim(),
        payload: currentModule ? { moduleKey: currentModule.moduleKey, moduleLabel: currentModule.label } : undefined,
        trustCheck: {
          actionKey: currentModule?.moduleKey || resolvedWorkflow || appId,
          summary: prompt.trim(),
          ...(currentModule?.trustCheckDefaults ?? {}),
        },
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
              {currentModule ? <> · Module: <span className="font-semibold">{currentModule.label}</span></> : null}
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

        {modules.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-medium text-[var(--muted-foreground)]" htmlFor={`nod-mod-${appId}`}>
              Module workflow
            </label>
            <Select
              id={`nod-mod-${appId}`}
              className="max-w-xs text-xs"
              value={currentModule?.moduleKey ?? ""}
              onChange={(event) => setSelectedModuleKey(event.target.value)}
              disabled={busy}
            >
              {modules.map((mod) => (
                <option key={mod.moduleKey} value={mod.moduleKey}>
                  {mod.label} ({mod.workflowSlug})
                </option>
              ))}
            </Select>
          </div>
        ) : null}

        {banner ? <NotificationBanner variant={banner.variant}>{banner.text}</NotificationBanner> : null}

        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(event) => void onDispatch(event)}>
          <Input
            placeholder={
              currentModule?.defaultSummary
                ? `${currentModule.label}: ${currentModule.defaultSummary}`
                : `Ask Nod to run a ${portalName} task or draft a workflow…`
            }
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

export interface NodModuleDrawerButtonProps extends NodControlPanelProps {
  variant?: "floating" | "inline";
  buttonLabel?: string;
}

/**
 * Compact header or floating button that opens a route-aware Nod Control Panel modal
 * so every module page in any portal has direct Nod AI & Trust Check access.
 */
export function NodModuleDrawerButton({
  variant = "floating",
  buttonLabel,
  ...panelProps
}: NodModuleDrawerButtonProps) {
  const [open, setOpen] = useState(false);
  const label = buttonLabel || (panelProps.activeModule ? `Nod AI · ${panelProps.activeModule.label}` : "Nod AI");

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={variant === "floating" ? "primary" : "outline"}
        className={
          variant === "floating"
            ? "fixed bottom-5 right-5 z-40 rounded-full shadow-lg"
            : undefined
        }
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Nod AI Assistant — ${panelProps.activeModule?.label ?? panelProps.portalName}`}
        className="max-w-3xl"
      >
        <NodControlPanel {...panelProps} />
      </Modal>
    </>
  );
}
