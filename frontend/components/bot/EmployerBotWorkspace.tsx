"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Pencil,
  Send,
  Sparkles,
  Trash2,
  Unlink,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/frontend/components/ui/button";
import { Textarea } from "@/frontend/components/ui/textarea";
import { EmployerJobEditDialog } from "@/frontend/components/bot/EmployerJobEditDialog";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";
import type {
  EmployerBotJobDto,
  EmployerBotTelegramDto,
} from "@/shared/validations/employer-bot";

interface EmployerBotWorkspaceProps {
  companyName: string;
  initialTelegram: EmployerBotTelegramDto;
  initialJobs: EmployerBotJobDto[];
}

function JobStatusBadge({ status }: { status: EmployerBotJobDto["status"] }) {
  if (status === "OPEN") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
        OPEN
      </span>
    );
  }
  if (status === "DRAFT") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />
        DRAFT — Awaiting Your Confirmation
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-xs font-medium text-[#6b7280]">
      {status}
    </span>
  );
}

export function EmployerBotWorkspace({
  companyName,
  initialTelegram,
  initialJobs,
}: EmployerBotWorkspaceProps) {
  const [telegram, setTelegram] =
    useState<EmployerBotTelegramDto>(initialTelegram);
  const [jobs, setJobs] = useState<EmployerBotJobDto[]>(initialJobs);
  const [blastText, setBlastText] = useState("");
  const [copied, setCopied] = useState(false);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isUpdatingTelegram, setIsUpdatingTelegram] = useState(false);
  const [busyJobId, setBusyJobId] = useState<string | null>(null);
  const [editingJob, setEditingJob] = useState<EmployerBotJobDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleCopyCommand() {
    try {
      await navigator.clipboard.writeText(telegram.linkCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy command. Please copy it manually.");
    }
  }

  async function handleRefreshTelegram() {
    setIsUpdatingTelegram(true);
    try {
      const res = await apiClient<{
        telegram: EmployerBotTelegramDto;
        jobs: EmployerBotJobDto[];
      }>("/api/bot/employer");
      setTelegram(res.telegram);
      setJobs(res.jobs);
    } catch (error) {
      if (error instanceof ApiClientError) {
        toast.error(error.message);
      }
    } finally {
      setIsUpdatingTelegram(false);
    }
  }

  async function handleDisconnectTelegram() {
    setIsUpdatingTelegram(true);
    try {
      await apiClient("/api/bot/employer/telegram", { method: "DELETE" });
      setTelegram((prev) => ({ ...prev, connected: false }));
      toast.success("Employer Telegram disconnected.");
    } catch (error) {
      if (error instanceof ApiClientError) {
        toast.error(error.message);
      }
    } finally {
      setIsUpdatingTelegram(false);
    }
  }

  async function handleCreateDrafts() {
    setErrorMessage(null);
    if (blastText.trim().length < 3) {
      setErrorMessage("Please paste a job blast message first.");
      return;
    }

    setIsDrafting(true);
    try {
      const res = await apiClient<{
        jobs: EmployerBotJobDto[];
        defaultedDateTime: boolean;
      }>("/api/bot/employer", {
        method: "POST",
        body: JSON.stringify({ originalText: blastText.trim() }),
      });

      setJobs((prev) => [...res.jobs, ...prev]);
      setBlastText("");
      toast.success(
        `Created ${res.jobs.length} DRAFT shift(s). Review and publish when ready.`
      );
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to create draft shift right now.");
      }
    } finally {
      setIsDrafting(false);
    }
  }

  async function handlePublishJob(jobId: string) {
    setBusyJobId(jobId);
    try {
      const { job: updated } = await apiClient<{ job: EmployerBotJobDto }>(
        `/api/bot/employer/${jobId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ action: "publish" }),
        }
      );
      setJobs((prev) => prev.map((j) => (j.id === jobId ? updated : j)));
      toast.success(`"${updated.title}" is now OPEN on the Marketplace!`);
    } catch (error) {
      if (error instanceof ApiClientError) {
        toast.error(error.message);
      }
    } finally {
      setBusyJobId(null);
    }
  }

  async function handleDiscardDraft(jobId: string) {
    setBusyJobId(jobId);
    try {
      await apiClient(`/api/bot/employer/${jobId}`, { method: "DELETE" });
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      toast.success("Draft discarded.");
    } catch (error) {
      if (error instanceof ApiClientError) {
        toast.error(error.message);
      }
    } finally {
      setBusyJobId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] px-2.5 py-0.5 text-xs font-medium text-[#4338ca]">
          <Sparkles className="h-3.5 w-3.5" />
          Employer / PIC Mode · ILMU AI
        </span>
        <h1 className="mt-2 break-words font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
          {companyName} — Bot Workspace
        </h1>
        <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
          Paste or Telegram a job blast to create <strong>DRAFT</strong> shifts,
          review and publish them, or check your upcoming crew roster.
        </p>
      </div>

      <div className="space-y-6">
        {/* Connect Employer Telegram Bot */}
        <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
                CONNECT EMPLOYER TELEGRAM BOT
              </p>
              <h2 className="mt-1 font-heading text-lg font-semibold text-[#09090b]">
                {telegram.botUsername
                  ? `@${telegram.botUsername} (PIC Mode)`
                  : "JomParttime Telegram Bot (PIC Mode)"}
              </h2>
              <p className="mt-1 text-sm text-[#6b7280]">
                Send any shift blast in Telegram to create a{" "}
                <strong>DRAFT</strong> job, or send{" "}
                <code className="rounded bg-[#f3f4f6] px-1.5 py-0.5 font-mono text-xs text-[#111827]">
                  /roster
                </code>{" "}
                to check assigned crew anytime.
              </p>
            </div>

            {telegram.connected ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-3 py-1 text-xs font-medium text-[#15803d]">
                <span className="h-2 w-2 rounded-full bg-[#22c55e] ring-4 ring-[#dcfce7]" />
                Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4f6] px-3 py-1 text-xs font-medium text-[#6b7280]">
                Not Connected
              </span>
            )}
          </div>

          {!telegram.connected ? (
            <div className="mt-4 space-y-3">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                {telegram.deepLink && (
                  <a
                    href={telegram.deepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
                  >
                    <Send className="h-4 w-4" />
                    Open Telegram Bot
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRefreshTelegram}
                  disabled={isUpdatingTelegram}
                  className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
                >
                  {isUpdatingTelegram && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Refresh Connection Status
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#6b7280]">
                    Or send this command in Telegram:
                  </p>
                  <code className="block truncate font-mono text-xs font-medium text-[#111827]">
                    {telegram.linkCommand}
                  </code>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyCommand}
                  className="h-8 shrink-0 rounded-full border-[#e5e7eb] bg-white px-3 text-xs"
                >
                  {copied ? (
                    <>
                      <Check className="mr-1 h-3.5 w-3.5 text-[#16a34a]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1 h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {telegram.deepLink && (
                <a
                  href={telegram.deepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-4 text-xs font-semibold text-white hover:bg-[#1e40af]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Open Telegram Bot
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={handleRefreshTelegram}
                disabled={isUpdatingTelegram}
                className="h-10 rounded-full border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#111827] hover:bg-[#f3f4f6]"
              >
                Refresh Roster
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleDisconnectTelegram}
                disabled={isUpdatingTelegram}
                className="h-10 rounded-full border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#374151] hover:bg-[#f3f4f6]"
              >
                <Unlink className="mr-1.5 h-3.5 w-3.5" />
                Disconnect
              </Button>
            </div>
          )}
        </section>

        {/* Paste Job Blast */}
        <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
            PASTE JOB BLAST
          </p>
          <h2 className="mt-1 font-heading text-lg font-semibold text-[#09090b]">
            Draft Shifts with ILMU AI
          </h2>
          <p className="mt-1 text-sm text-[#6b7280]">
            AI-drafted shifts always start as <strong>DRAFT</strong> — nothing
            is published until you review and click Publish.
          </p>

          <div className="mt-4 space-y-3">
            <Textarea
              rows={4}
              value={blastText}
              onChange={(e) => setBlastText(e.target.value)}
              placeholder='e.g., "Need 5 event crew 15-17 Dec 10am-8pm @Sunway Pyramid RM15/hr black tee"'
              className="rounded-xl border-[#e5e7eb] text-sm placeholder:text-[#9ca3af]"
            />

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-3 text-sm text-[#b91c1c]"
              >
                {errorMessage}
              </div>
            )}

            <Button
              type="button"
              onClick={handleCreateDrafts}
              disabled={isDrafting}
              className="h-11 rounded-full bg-[#6d6ce8] px-5 text-sm font-semibold text-white hover:bg-[#5b5ad6]"
            >
              {isDrafting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Drafting with ILMU AI...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Draft Shift with ILMU AI
                </>
              )}
            </Button>
          </div>
        </section>

        {/* Pending Drafts & Active Roster */}
        <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
          <div className="mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
              PENDING DRAFTS &amp; ACTIVE ROSTER
            </p>
            <h2 className="mt-1 font-heading text-lg font-semibold text-[#09090b]">
              Your Shifts ({jobs.length})
            </h2>
          </div>

          {jobs.length === 0 ? (
            <div className="rounded-xl border border-[#f0f1f4] bg-[#fafafa] p-6 text-center text-sm text-[#6b7280]">
              <Users className="mx-auto h-6 w-6 text-[#9ca3af]" />
              <p className="mt-2">
                No shifts yet. Paste a job blast above or message your linked
                Telegram bot.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => {
                const payLabel =
                  job.hourlyRate !== null
                    ? `MYR ${job.hourlyRate}/hr`
                    : job.totalPayment !== null
                      ? `MYR ${job.totalPayment}`
                      : "Pay TBD";

                return (
                  <article
                    key={job.id}
                    className="rounded-2xl border border-[#e5e7eb] p-4 sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-heading text-base font-semibold text-[#09090b]">
                            {job.title}
                          </h3>
                          <JobStatusBadge status={job.status} />
                        </div>

                        <p className="text-sm text-[#374151]">
                          {job.venue} ·{" "}
                          <span className="font-mono text-xs text-[#1d4ed8] tabular-nums">
                            {payLabel}
                          </span>{" "}
                          ·{" "}
                          <span className="font-mono text-xs text-[#6b7280] tabular-nums">
                            {job.requiredWorkers} pax
                          </span>
                        </p>

                        <p className="font-mono text-xs text-[#6b7280] tabular-nums">
                          {new Date(job.startAt).toLocaleString("en-MY", {
                            timeZone: "Asia/Kuala_Lumpur",
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}{" "}
                          –{" "}
                          {new Date(job.endAt).toLocaleTimeString("en-MY", {
                            timeZone: "Asia/Kuala_Lumpur",
                            timeStyle: "short",
                          })}{" "}
                          MYT
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {job.status === "DRAFT" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busyJobId === job.id}
                            onClick={() => handlePublishJob(job.id)}
                            className="h-9 rounded-full bg-[#09090b] px-4 text-xs font-semibold text-white hover:bg-[#18181b]"
                          >
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                            Publish Job
                          </Button>
                        )}

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyJobId === job.id}
                          onClick={() => setEditingJob(job)}
                          className="h-9 rounded-full border-[#e5e7eb] px-3.5 text-xs font-medium text-[#111827] hover:bg-[#f3f4f6]"
                        >
                          <Pencil className="mr-1.5 h-3.5 w-3.5" />
                          Edit
                        </Button>

                        {job.status === "DRAFT" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busyJobId === job.id}
                            onClick={() => handleDiscardDraft(job.id)}
                            className="h-9 rounded-full border-[#e5e7eb] px-3.5 text-xs text-[#6b7280] hover:bg-[#f3f4f6]"
                          >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                            Discard
                          </Button>
                        )}

                        {job.status === "OPEN" && (
                          <Link
                            href={`/employer/jobs/${job.id}/attendance`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-xs font-semibold text-white hover:bg-[#1e40af]"
                          >
                            <Camera className="h-3.5 w-3.5" />
                            PIC Attendance
                          </Link>
                        )}
                      </div>
                    </div>

                    {job.status === "OPEN" && (
                      <div className="mt-3 border-t border-[#f0f1f4] pt-3 text-xs">
                        <p className="font-semibold text-[#111827]">
                          Confirmed Crew ({job.confirmedWorkers.length}/
                          {job.requiredWorkers})
                        </p>
                        {job.confirmedWorkers.length === 0 ? (
                          <p className="mt-1 text-[#6b7280]">
                            No confirmed workers yet.
                          </p>
                        ) : (
                          <ul className="mt-1.5 flex flex-wrap gap-2">
                            {job.confirmedWorkers.map((w) => (
                              <li
                                key={w.applicationId}
                                className="rounded-full border border-[#e5e7eb] bg-[#fafafa] px-3 py-1 text-[#111827]"
                              >
                                {w.workerName}{" "}
                                <span className="font-mono text-[11px] text-[#15803d]">
                                  ({w.attendanceStatus})
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <EmployerJobEditDialog
        job={editingJob}
        open={Boolean(editingJob)}
        onOpenChange={(open) => {
          if (!open) setEditingJob(null);
        }}
        onUpdated={(updated) => {
          setJobs((prev) =>
            prev.map((j) => (j.id === updated.id ? updated : j))
          );
        }}
      />
    </div>
  );
}
