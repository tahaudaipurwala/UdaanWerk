"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { CheckCircle2, ChevronUp, FileText, Github, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ONBOARDING_GUIDED_COPY } from "@/lib/copy/onboarding";
import {
  inferRoleFamilyFromHeadline,
  REGION_LABELS,
  SAMPLE_JD_TEXT,
} from "@/lib/onboarding/defaults";
import {
  ONBOARDING_TEMPLATE_OPTIONS,
  renderOnboardingPreviewHtml,
} from "@/lib/onboarding/preview";
import type { DraftResume, RegionMode } from "@/lib/pipeline/schemas";
import {
  completeGuidedOnboarding,
  saveQuickStartProfile,
  skipGuidedOnboarding,
} from "@/app/onboarding/actions";

type QuickPath = "pdf" | "github" | "scratch" | null;

export function GuidedOnboarding({
  defaultRegion,
  initialName,
  initialRole,
}: {
  defaultRegion: RegionMode;
  initialName: string;
  initialRole: string;
}) {
  const copy = ONBOARDING_GUIDED_COPY;
  const startedAtRef = useRef<number>(Date.now());

  const [stepIdx, setStepIdx] = useState(0); // 0: Connect, 1: Confirm, 2: Target, 3: Export
  const [regionMode, setRegionMode] = useState<RegionMode>(defaultRegion);
  const [editingRegion, setEditingRegion] = useState(false);
  const [selectedPath, setSelectedPath] = useState<QuickPath>(null);

  // Inline editable profile fields
  const [name, setName] = useState(initialName);
  const [role, setRole] = useState(initialRole);
  const [workSummary, setWorkSummary] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [jdText, setJdText] = useState("");

  // Live preview + template side sheet
  const [templateId, setTemplateId] = useState("plain-ats");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const hasMinProfile = Boolean(
    name.trim() && workSummary.trim() && projectName.trim()
  );

  const liveDraft: DraftResume | null = useMemo(() => {
    if (!name.trim() && !workSummary.trim() && !projectName.trim()) return null;
    return {
      basics: {
        name: name.trim() || "Candidate",
        label: role.trim() || "Software Engineer",
        email: "",
        summary: workSummary.trim() || "Verified proof of work in progress.",
      },
      work: workSummary.trim()
        ? [
            {
              company: "Recent Role",
              position: role.trim() || "Engineer",
              startDate: "2023",
              endDate: "Present",
              bullets: [
                {
                  bulletId: "onb-w1",
                  text: workSummary.trim(),
                  evidence: {
                    sourceId: "onboarding",
                    kind: "manual",
                    locator: "work:0",
                  },
                },
              ],
            },
          ]
        : [],
      projects: projectName.trim()
        ? [
            {
              name: projectName.trim(),
              keywords: [],
              bullets: [
                {
                  bulletId: "onb-p1",
                  text: projectDesc.trim() || projectName.trim(),
                  evidence: {
                    sourceId: "onboarding",
                    kind: "manual",
                    locator: "project:0",
                  },
                },
              ],
            },
          ]
        : [],
      education: [],
      certificates: [],
      skills: [],
      provenance: [],
    };
  }, [name, role, workSummary, projectName, projectDesc]);

  const liveHtml = useMemo(() => {
    if (!liveDraft) return "";
    return renderOnboardingPreviewHtml(liveDraft, templateId, regionMode);
  }, [liveDraft, templateId, regionMode]);

  const handleSaveInlineConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const durationMs = Date.now() - startedAtRef.current;
    startTransition(async () => {
      await saveQuickStartProfile({
        name: name.trim() || "Candidate",
        role: role.trim() || "Software Engineer",
        workSummary: workSummary.trim() || "Delivered production software systems.",
        projectName: projectName.trim() || "core-project",
        projectDesc: projectDesc.trim() || "Built verified open-source project.",
        regionMode,
        durationMs,
      });
      setStepIdx(2);
    });
  };

  const handleLaunchGenerate = () => {
    const durationMs = Date.now() - startedAtRef.current;
    startTransition(async () => {
      await completeGuidedOnboarding({
        regionMode,
        jdText,
        durationMs,
      });
    });
  };

  const inferredFamily = inferRoleFamilyFromHeadline(jdText || role);

  const sidebarContent = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wide text-muted">
          {copy.sidebar.title}
        </h2>
        {liveDraft && (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="text-xs font-semibold text-brand hover:underline"
          >
            {copy.sidebar.tryAnotherTemplate}
          </button>
        )}
      </div>

      {!liveDraft ? (
        <p className="rounded-[12px] border border-dashed border-border p-4 text-xs text-muted">
          {copy.sidebar.emptyHint}
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-muted">
            {copy.sidebar.livePreviewTitle}
          </p>
          <div className="overflow-hidden rounded-[12px] border border-border bg-white">
            <iframe
              title="Live onboarding resume preview"
              srcDoc={liveHtml}
              className="h-[360px] w-full"
            />
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* 4-step keyboard-accessible stepper */}
      <nav aria-label="Onboarding progress" className="flex flex-wrap items-center justify-between gap-4">
        <ol role="tablist" className="flex flex-wrap items-center gap-2">
          {copy.steps.map((s, idx) => {
            const active = idx === stepIdx;
            const done = idx < stepIdx;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-current={active ? "step" : undefined}
                  onClick={() => setStepIdx(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-brand text-surface"
                      : done
                        ? "bg-emerald-50 text-emerald-800"
                        : "border border-border bg-surface text-muted"
                  }`}
                >
                  <span>{idx + 1}.</span>
                  <span>{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="flex items-center gap-3">
          {!editingRegion ? (
            <button
              type="button"
              onClick={() => setEditingRegion(true)}
              className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-ink hover:border-brand"
            >
              {copy.regionChip(REGION_LABELS[regionMode])}
            </button>
          ) : (
            <select
              aria-label="Select region mode"
              value={regionMode}
              onChange={(e) => {
                setRegionMode(e.target.value as RegionMode);
                setEditingRegion(false);
              }}
              className="h-8 rounded-full border border-border bg-surface px-3 text-xs text-ink"
            >
              {(Object.keys(REGION_LABELS) as RegionMode[]).map((r) => (
                <option key={r} value={r}>
                  {REGION_LABELS[r]}
                </option>
              ))}
            </select>
          )}

          <form action={skipGuidedOnboarding}>
            <button type="submit" className="text-xs font-medium text-muted hover:text-ink underline">
              {copy.skipGuidedLink}
            </button>
          </form>
        </div>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Flow */}
        <div className="space-y-6 lg:col-span-7">
          {stepIdx === 0 && (
            <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-5">
              <div>
                <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
                  {copy.quickStart.heading}
                </h1>
                <p className="mt-1 text-sm text-muted">{copy.quickStart.subheading}</p>
              </div>

              <div className="grid gap-3">
                {copy.quickStart.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedPath(opt.id as QuickPath);
                      setStepIdx(1);
                    }}
                    className="flex items-start gap-3.5 rounded-[14px] border border-border bg-surface p-4 text-left transition-colors hover:border-brand hover:bg-brand/5"
                  >
                    {opt.id === "pdf" ? (
                      <FileText className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                    ) : opt.id === "github" ? (
                      <Github className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                    ) : (
                      <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-ink">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-muted">{opt.description}</p>
                    </div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStepIdx(2)}
                className="text-xs font-medium text-muted hover:text-ink underline"
              >
                {copy.skipStepButton}
              </button>
            </div>
          )}

          {stepIdx === 1 && (
            <form
              onSubmit={handleSaveInlineConfirm}
              className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h1 className="text-[22px] font-bold text-ink">{copy.confirmStep.heading}</h1>
                {selectedPath && (
                  <span className="rounded-full bg-surface-alt px-2.5 py-0.5 text-xs font-semibold text-brand">
                    {selectedPath}
                  </span>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-name" className="mb-1 block text-xs font-medium text-muted">
                    {copy.confirmStep.nameLabel}
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-10 w-full rounded-[12px] border border-border bg-surface px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="onb-role" className="mb-1 block text-xs font-medium text-muted">
                    {copy.confirmStep.roleLabel}
                  </label>
                  <input
                    id="onb-role"
                    type="text"
                    required
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-10 w-full rounded-[12px] border border-border bg-surface px-3 text-sm text-ink"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="onb-work" className="mb-1 block text-xs font-medium text-muted">
                  {copy.confirmStep.workSummaryLabel}
                </label>
                <input
                  id="onb-work"
                  type="text"
                  required
                  value={workSummary}
                  onChange={(e) => setWorkSummary(e.target.value)}
                  className="h-10 w-full rounded-[12px] border border-border bg-surface px-3 text-sm text-ink"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="onb-proj" className="mb-1 block text-xs font-medium text-muted">
                    {copy.confirmStep.projectNameLabel}
                  </label>
                  <input
                    id="onb-proj"
                    type="text"
                    required
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="h-10 w-full rounded-[12px] border border-border bg-surface px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="onb-proj-desc" className="mb-1 block text-xs font-medium text-muted">
                    {copy.confirmStep.projectDescLabel}
                  </label>
                  <input
                    id="onb-proj-desc"
                    type="text"
                    required
                    value={projectDesc}
                    onChange={(e) => setProjectDesc(e.target.value)}
                    className="h-10 w-full rounded-[12px] border border-border bg-surface px-3 text-sm text-ink"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button type="submit" variant="primary" size="md" disabled={isPending}>
                  {copy.confirmStep.saveContinueButton}
                </Button>
                <button
                  type="button"
                  onClick={() => setStepIdx(2)}
                  className="text-xs font-medium text-muted hover:text-ink underline"
                >
                  {copy.skipStepButton}
                </button>
              </div>
            </form>
          )}

          {stepIdx >= 2 && (
            <div className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
              {hasMinProfile && (
                <div className="flex items-center gap-2 rounded-[12px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>{copy.addMoreLaterBanner}</span>
                </div>
              )}

              <h1 className="text-[22px] font-bold text-ink">{copy.targetStep.heading}</h1>
              <p className="text-xs text-muted">
                Inferred target role family: <strong className="text-ink">{inferredFamily}</strong>
              </p>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setJdText(SAMPLE_JD_TEXT)}
                >
                  {copy.targetStep.sampleJdButton}
                </Button>
              </div>

              <div>
                <label htmlFor="onb-jd" className="mb-1 block text-xs font-medium text-muted">
                  {copy.targetStep.jdLabel}
                </label>
                <textarea
                  id="onb-jd"
                  rows={5}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  className="w-full rounded-[12px] border border-border bg-surface p-3 text-sm text-ink"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={isPending}
                  onClick={handleLaunchGenerate}
                >
                  {copy.targetStep.continueExportButton}
                </Button>
                <form action={skipGuidedOnboarding}>
                  <button type="submit" className="text-xs font-medium text-muted hover:text-ink underline">
                    {copy.skipStepButton}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Sidebar */}
        <aside className="hidden rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] lg:col-span-5 lg:block">
          {sidebarContent}
        </aside>
      </div>

      {/* Mobile collapsible bottom sheet */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface p-3 shadow-lg lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-bold text-ink"
        >
          <span>{copy.sidebar.mobileToggle}</span>
          <ChevronUp className={`h-4 w-4 transition-transform ${mobileSheetOpen ? "rotate-180" : ""}`} />
        </button>
        {mobileSheetOpen && <div className="mt-3 max-h-[60vh] overflow-y-auto">{sidebarContent}</div>}
      </div>

      {/* Try Another Template Side Sheet */}
      {sheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.sidebar.tryAnotherTemplate}
          className="fixed inset-0 z-50 flex justify-end bg-ink/40"
        >
          <div className="h-full w-full max-w-[380px] overflow-y-auto bg-surface p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">{copy.sidebar.tryAnotherTemplate}</h2>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label={copy.sidebar.closeSheet}>
                <X className="h-5 w-5 text-muted" />
              </button>
            </div>
            <div className="space-y-2.5">
              {ONBOARDING_TEMPLATE_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTemplateId(t.id);
                    setSheetOpen(false);
                  }}
                  className={`w-full rounded-[12px] border p-3 text-left text-xs ${
                    templateId === t.id ? "border-brand bg-brand/5" : "border-border"
                  }`}
                >
                  <p className="font-bold text-ink">{t.name}</p>
                  <p className="mt-0.5 text-muted">{t.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
