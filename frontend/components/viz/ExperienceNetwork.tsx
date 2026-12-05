"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Briefcase, Building2, UserRound, X } from "lucide-react";
import { cn } from "@/frontend/lib/utils";

export interface NetworkShift {
  jobTitle: string;
  companyName: string;
  category: string | null;
  hours: number | null;
}

type NodeKind = "worker" | "category" | "company";

interface NetNode {
  id: string;
  kind: NodeKind;
  label: string;
  x: number;
  y: number;
  shifts: NetworkShift[];
}

interface NetEdge {
  from: string;
  to: string;
  weight: number;
}

const W = 640;
const H = 440;
const MAX_CATEGORIES = 5;
const MAX_COMPANIES = 7;

function topWithOther(keys: string[], limit: number): (key: string) => string {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  const kept = new Set([...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k]) => k));
  return (key) => (kept.has(key) ? key : "Other");
}

/** Worker → experience categories → employers, laid out in two concentric rings. */
function buildGraph(name: string, shifts: NetworkShift[]) {
  const catOf = topWithOther(shifts.map((s) => s.category?.trim() || "General"), MAX_CATEGORIES);
  const coOf = topWithOther(shifts.map((s) => s.companyName), MAX_COMPANIES);

  const categories = new Map<string, NetworkShift[]>();
  const companies = new Map<string, NetworkShift[]>();
  const pairs = new Map<string, number>();
  for (const shift of shifts) {
    const cat = catOf(shift.category?.trim() || "General");
    const co = coOf(shift.companyName);
    categories.set(cat, [...(categories.get(cat) ?? []), shift]);
    companies.set(co, [...(companies.get(co) ?? []), shift]);
    pairs.set(`${cat}\u0000${co}`, (pairs.get(`${cat}\u0000${co}`) ?? 0) + 1);
  }

  const cx = W / 2;
  const cy = H / 2;
  const ring = (count: number, rx: number, ry: number, offset: number) =>
    Array.from({ length: count }, (_, i) => {
      const angle = offset + (i / count) * Math.PI * 2;
      // Rounded so server and browser produce identical markup (no hydration mismatch from float noise).
      return { x: Math.round((cx + Math.cos(angle) * rx) * 10) / 10, y: Math.round((cy + Math.sin(angle) * ry) * 10) / 10 };
    });

  const catPos = ring(categories.size, 135, 92, -Math.PI / 2);
  const coPos = ring(companies.size, 236, 152, -Math.PI / 2 + Math.PI / Math.max(companies.size, 1));

  const nodes: NetNode[] = [{ id: "worker", kind: "worker", label: name, x: cx, y: cy, shifts }];
  [...categories.entries()].forEach(([label, list], i) =>
    nodes.push({ id: `cat:${label}`, kind: "category", label, ...catPos[i], shifts: list })
  );
  [...companies.entries()].forEach(([label, list], i) =>
    nodes.push({ id: `co:${label}`, kind: "company", label, ...coPos[i], shifts: list })
  );

  const edges: NetEdge[] = [
    ...[...categories.entries()].map(([label, list]) => ({ from: "worker", to: `cat:${label}`, weight: list.length })),
    ...[...pairs.entries()].map(([key, weight]) => {
      const [cat, co] = key.split("\u0000");
      return { from: `cat:${cat}`, to: `co:${co}`, weight };
    }),
  ];
  return { nodes, edges };
}

function connected(edges: NetEdge[], id: string): Set<string> {
  const ids = new Set([id]);
  for (const edge of edges) {
    if (edge.from === id) ids.add(edge.to);
    if (edge.to === id) ids.add(edge.from);
  }
  // Selecting an employer should light the path back to the worker.
  if (id.startsWith("co:")) for (const edge of edges) if (ids.has(edge.to) && edge.from === "worker") ids.add("worker");
  return ids;
}

const KIND_ICON = { worker: UserRound, category: Briefcase, company: Building2 } as const;
const KIND_LABEL = { worker: "Worker", category: "Experience category", company: "Employer" } as const;

/**
 * Service-map style network (MouManTAI dependency graph pattern) of a worker's
 * verified experience: who they worked for, in which kinds of roles.
 */
export function ExperienceNetwork({ name, shifts }: { name: string; shifts: NetworkShift[] }) {
  const graph = useMemo(() => buildGraph(name, shifts), [name, shifts]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  // On narrow screens the canvas scrolls sideways; start centred on the worker node.
  useEffect(() => {
    const el = scrollerRef.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);
  const focusId = hoverId ?? selectedId;
  const lit = focusId ? connected(graph.edges, focusId) : null;
  const selected = graph.nodes.find((node) => node.id === selectedId) ?? null;
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  const maxWeight = Math.max(1, ...graph.edges.map((edge) => edge.weight));

  if (!shifts.length) {
    return (
      <div className="grid h-48 place-items-center rounded-xl border border-dashed border-[#e5e7eb] bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:18px_18px] text-sm text-[#9ca3af]">
        The experience map grows with every verified shift.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_280px]">
      <style>{`
        @keyframes jp-flow { to { stroke-dashoffset: -20; } }
        .jp-edge-active { stroke-dasharray: 6 4; animation: jp-flow 1s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .jp-edge-active { animation: none; } }
      `}</style>
      <div className="min-w-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:18px_18px]">
      <div ref={scrollerRef} className="overflow-x-auto">
        <div className="relative mx-auto min-w-[600px]" style={{ aspectRatio: `${W} / ${H}` }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
            {graph.edges.map((edge) => {
              const a = byId.get(edge.from)!;
              const b = byId.get(edge.to)!;
              const active = lit ? lit.has(edge.from) && lit.has(edge.to) : false;
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2 - 18;
              return (
                <path
                  key={`${edge.from}-${edge.to}`}
                  d={`M ${a.x} ${a.y} Q ${Math.round(mx * 10) / 10} ${Math.round(my * 10) / 10} ${b.x} ${b.y}`}
                  fill="none"
                  stroke={active ? "#1d4ed8" : "#d1d5db"}
                  strokeWidth={active ? 2.4 : Math.round((1 + (edge.weight / maxWeight) * 2) * 100) / 100}
                  opacity={lit && !active ? 0.18 : 1}
                  className={cn("transition-[stroke,opacity] duration-150", active && "jp-edge-active")}
                />
              );
            })}
          </svg>

          {graph.nodes.map((node) => {
            const Icon = KIND_ICON[node.kind];
            const dim = lit ? !lit.has(node.id) : false;
            const size = node.kind === "worker" ? 60 : node.kind === "category" ? 48 : 42;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedId((current) => (current === node.id ? null : node.id))}
                onMouseEnter={() => setHoverId(node.id)}
                onMouseLeave={() => setHoverId(null)}
                onFocus={() => setHoverId(node.id)}
                onBlur={() => setHoverId(null)}
                aria-pressed={selectedId === node.id}
                title={`${node.label} · ${node.shifts.length} verified shift${node.shifts.length === 1 ? "" : "s"}`}
                aria-label={`${KIND_LABEL[node.kind]}: ${node.label}, ${node.shifts.length} verified shift${node.shifts.length === 1 ? "" : "s"}`}
                className={cn(
                  "group absolute flex w-[112px] -translate-x-1/2 cursor-pointer flex-col items-center gap-1 text-center outline-none transition-opacity duration-150",
                  dim && "opacity-30"
                )}
                style={{ left: `${(node.x / W) * 100}%`, top: `calc(${(node.y / H) * 100}% - ${size / 2}px)` }}
              >
                <span
                  className={cn(
                    "relative grid place-items-center rounded-full border-2 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-transform duration-150 group-hover:scale-110 group-focus-visible:ring-2 group-focus-visible:ring-[#1d4ed8] group-focus-visible:ring-offset-2",
                    node.kind === "worker" && "border-[#09090b] bg-[#09090b] text-white",
                    node.kind === "category" && "border-[#1d4ed8] text-[#1d4ed8]",
                    node.kind === "company" && "border-[#d1d5db] text-[#374151]",
                    selectedId === node.id && "shadow-[0_0_0_5px_#dbeafe,0_0_0_7px_#1d4ed8]"
                  )}
                  style={{ width: size, height: size }}
                >
                  <Icon className={node.kind === "worker" ? "h-6 w-6" : "h-5 w-5"} />
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-[#16a34a] px-1 text-[10px] font-bold tabular-nums text-white">
                    {node.shifts.length}
                  </span>
                </span>
                <span className="line-clamp-2 text-[11.5px] font-semibold leading-tight text-[#111827]">{node.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#e5e7eb] bg-white px-3 py-2 text-[11.5px] text-[#374151]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#09090b]" />Worker</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-[#1d4ed8]" />Category</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-[#9ca3af]" />Employer</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />Verified shifts</span>
        <span className="ml-auto text-[#9ca3af] sm:hidden">Swipe sideways to see the whole map</span>
      </div>
      </div>

      <section
        aria-live="polite"
        className="border-t border-[#e5e7eb] bg-white p-4 lg:border-t-0 lg:border-l"
      >
        {selected ? (
          <>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#9ca3af]">{KIND_LABEL[selected.kind]}</p>
                <h3 className="font-heading text-base font-bold leading-snug text-[#09090b]">{selected.label}</h3>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} aria-label="Close details" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-[#f3f4f6]">
                <X className="h-4 w-4 text-[#6b7280]" />
              </button>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#e5e7eb] p-2.5">
                <dt className="text-[11px] text-[#6b7280]">Verified shifts</dt>
                <dd className="font-heading text-lg font-bold tabular-nums">{selected.shifts.length}</dd>
              </div>
              <div className="rounded-lg border border-[#e5e7eb] p-2.5">
                <dt className="text-[11px] text-[#6b7280]">Verified hours</dt>
                <dd className="font-heading text-lg font-bold tabular-nums">
                  {selected.shifts.reduce((sum, s) => sum + (s.hours ?? 0), 0).toFixed(1)}
                </dd>
              </div>
            </dl>
            <ul className="mt-3 space-y-1.5 text-[12.5px]">
              {selected.shifts.slice(0, 8).map((shift, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-[#374151]" title={shift.jobTitle}>{shift.jobTitle}</span>
                    {selected.kind !== "company" ? (
                      <span className="block truncate text-[11px] text-[#9ca3af]" title={shift.companyName}>{shift.companyName}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 tabular-nums text-[#9ca3af]">{shift.hours !== null ? `${shift.hours.toFixed(1)}h` : "—"}</span>
                </li>
              ))}
              {selected.shifts.length > 8 ? <li className="text-[11.5px] text-[#9ca3af]">+{selected.shifts.length - 8} more</li> : null}
            </ul>
            <p className="mt-3 text-[11px] text-[#9ca3af]">Press Esc or click the node again to close.</p>
          </>
        ) : (
          <div className="text-[13px] text-[#6b7280]">
            <p className="font-semibold text-[#111827]">Explore the map</p>
            <p className="mt-1">Click any circle to see its verified shifts and hours, and to highlight how it connects back to the worker.</p>
            <p className="mt-2 text-[#9ca3af]">Bigger lines mean more shifts together.</p>
          </div>
        )}
      </section>
    </div>
  );
}
