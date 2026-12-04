"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Send,
  Unlink,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { ApiClientError, apiClient } from "@/frontend/lib/api-client";

export interface TelegramStatusDto {
  connected: boolean;
  botUsername: string | null;
  deepLink: string | null;
  linkCommand: string;
}

interface TelegramConnectCardProps {
  initialStatus: TelegramStatusDto;
}

export function TelegramConnectCard({
  initialStatus,
}: TelegramConnectCardProps) {
  const [status, setStatus] = useState<TelegramStatusDto>(initialStatus);
  const [copied, setCopied] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleCopyCommand() {
    try {
      await navigator.clipboard.writeText(status.linkCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage("Could not copy command. Please copy it manually.");
    }
  }

  async function handleRefreshStatus() {
    setIsUpdating(true);
    setErrorMessage(null);
    try {
      const fresh = await apiClient<TelegramStatusDto>(
        "/api/profile/worker/telegram"
      );
      setStatus(fresh);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDisconnect() {
    setIsUpdating(true);
    setErrorMessage(null);
    try {
      await apiClient<{ connected: false }>("/api/profile/worker/telegram", {
        method: "DELETE",
      });
      setStatus((prev) => ({ ...prev, connected: false }));
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Unable to disconnect Telegram right now.");
      }
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <section className="rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9ca3af]">
            AUTOMATED TELEGRAM CAPTURE
          </p>
          <h2 className="mt-1 font-heading text-lg font-semibold text-[#09090b]">
            {status.botUsername
              ? `@${status.botUsername}`
              : "JomParttime Telegram Bot"}
          </h2>
          <p className="mt-1 text-sm text-[#6b7280]">
            Forward WhatsApp or Telegram shift messages directly to our bot.
            ILMU AI extracts them into Pending Confirmation for your review.
          </p>
        </div>

        {status.connected ? (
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

      {errorMessage && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-[#fecaca] bg-[#fee2e2] px-4 py-2.5 text-xs text-[#b91c1c]"
        >
          {errorMessage}
        </div>
      )}

      {!status.connected ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            {status.deepLink && (
              <a
                href={status.deepLink}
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
              onClick={handleRefreshStatus}
              disabled={isUpdating}
              className="h-11 rounded-full border-[#e5e7eb] bg-white px-5 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
            >
              {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Refresh Connection Status
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e7eb] bg-[#fafafa] px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#6b7280]">
                Or send this command in Telegram:
              </p>
              <code className="block truncate font-mono text-xs font-medium text-[#111827]">
                {status.linkCommand}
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
          {status.deepLink && (
            <a
              href={status.deepLink}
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
            onClick={handleDisconnect}
            disabled={isUpdating}
            className="h-10 rounded-full border-[#e5e7eb] bg-white px-4 text-xs font-medium text-[#374151] hover:bg-[#f3f4f6]"
          >
            {isUpdating ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Unlink className="mr-1.5 h-3.5 w-3.5" />
            )}
            Disconnect
          </Button>
        </div>
      )}
    </section>
  );
}
