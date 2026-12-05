"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/frontend/components/ui/input";

export const JOB_CATEGORIES = [
  "Event Crew",
  "Brand Promoter",
  "Usher",
  "F&B",
  "Retail",
  "Logistics",
  "Admin",
] as const;

export interface JobFilterValues {
  q?: string;
  location?: string;
  category?: string;
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  minRate?: string;
  maxRate?: string;
  sort?: string;
}

const pillInput =
  "h-11 min-w-0 rounded-full border-[#e5e7eb] bg-white px-4 text-sm shadow-none focus-visible:ring-[#1d4ed8]/20";

export function JobFilters({ initial }: { initial: JobFilterValues }) {
  const router = useRouter();
  const [values, setValues] = useState<JobFilterValues>(initial);
  const hasFilters = Object.values(initial).some(Boolean);

  function update(key: keyof JobFilterValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function apply(next: JobFilterValues) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
    }
    const query = params.toString();
    router.push(query ? `/marketplace?${query}` : "/marketplace");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    apply(values);
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-[#e5e7eb] bg-[#fafafa] p-3 sm:p-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9ca3af]" />
        <Input
          aria-label="Search jobs"
          placeholder="Search role, company or keyword"
          value={values.q ?? ""}
          onChange={(event) => update("q", event.target.value)}
          className={`${pillInput} pl-10`}
        />
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <Input
          aria-label="Location"
          placeholder="Location (e.g. KLCC)"
          value={values.location ?? ""}
          onChange={(event) => update("location", event.target.value)}
          className={pillInput}
        />
        <select
          aria-label="Category"
          value={values.category ?? ""}
          onChange={(event) => update("category", event.target.value)}
          className="h-11 min-w-0 rounded-full border border-[#e5e7eb] bg-white px-4 text-sm text-[#111827]"
        >
          <option value="">All categories</option>
          {JOB_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        <Input
          aria-label="Date"
          type="date"
          value={values.date ?? ""}
          onChange={(event) => update("date", event.target.value)}
          className={pillInput}
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            aria-label="Minimum hourly rate (RM)"
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Min RM/hr"
            value={values.minRate ?? ""}
            onChange={(event) => update("minRate", event.target.value)}
            className={pillInput}
          />
          <Input
            aria-label="Maximum hourly rate (RM)"
            type="number"
            inputMode="decimal"
            min={0}
            placeholder="Max RM/hr"
            value={values.maxRate ?? ""}
            onChange={(event) => update("maxRate", event.target.value)}
            className={pillInput}
          />
        </div>
        <select
          aria-label="Sort shifts"
          value={values.sort ?? "soonest"}
          onChange={(event) => {
            const next = { ...values, sort: event.target.value };
            setValues(next);
            apply(next);
          }}
          className="h-11 min-w-0 rounded-full border border-[#e5e7eb] bg-white px-4 text-sm text-[#111827]"
        >
          <option value="soonest">Sort: Soonest Shift</option>
          <option value="highest_pay">Sort: Highest Pay</option>
        </select>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          <button
            type="submit"
            className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
          >
            Search
          </button>
          {hasFilters ? (
            <button
              type="button"
              aria-label="Clear filters"
              onClick={() => {
                setValues({});
                apply({});
              }}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#6b7280] hover:bg-[#f3f4f6]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}
