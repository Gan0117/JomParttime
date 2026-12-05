import type {
  CalendarEventSource,
  CalendarEventStatus,
} from "@/shared/validations/calendar";

export function EventStatusBadge({ status }: { status: CalendarEventStatus }) {
  if (status === "CONFIRMED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
        CONFIRMED
      </span>
    );
  }

  if (status === "PENDING_CONFIRMATION") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />
        PENDING_CONFIRMATION
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-xs font-medium text-[#b91c1c]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
      CONFLICTED
    </span>
  );
}

export function EventSourceBadge({ source }: { source: CalendarEventSource }) {
  if (source === "MARKETPLACE") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#c7d2fe] bg-[#eff6ff] px-2.5 py-0.5 text-xs font-medium text-[#1d4ed8]">
        Marketplace
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-[#c7d2fe] bg-[#eef2ff] px-2.5 py-0.5 text-xs font-medium text-[#4338ca]">
      External Chat
    </span>
  );
}
