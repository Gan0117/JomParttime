import {
  Bot,
  Briefcase,
  Building2,
  Camera,
  CalendarDays,
  House,
  IdCard,
  LayoutDashboard,
  Star,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

export type ShellRole = "WORKER" | "EMPLOYER";

export interface NavItem {
  label: string;
  /** Shorter label for the 64px mobile tab bar. */
  shortLabel?: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Worker navigation (REQUIREMENTS.md §15.2 / IMPLEMENTATION.md P2-T1).
 * Routes follow AGENTS.md §5.3 exactly.
 */
const WORKER_NAV: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: House },
  { label: "Jobs", href: "/marketplace", icon: Briefcase },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Bot", href: "/bot", icon: Bot },
  { label: "Attendance", href: "/attendance", icon: Camera },
  { label: "Passport", href: "/passport", icon: IdCard },
  { label: "Profile", href: "/profile", icon: UserRound },
];

/** DESIGN.md §Navigation: 5 core worker tabs on mobile. */
const WORKER_TABS = ["/marketplace", "/calendar", "/bot", "/attendance", "/passport"];

/**
 * Employer navigation (REQUIREMENTS.md §15.3 / IMPLEMENTATION.md P2-T1).
 * The routing table (AGENTS.md §5.3) has no standalone employer pages for
 * applications or attendance, so both are views of `/employer/jobs`
 * (`?view=applications` / `?view=attendance`) that list every shift with its
 * applicant or attendance progress and link into `/employer/jobs/[id]` and
 * `/employer/jobs/[id]/attendance`.
 */
const EMPLOYER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Jobs", shortLabel: "Jobs", href: "/employer/jobs", icon: Briefcase },
  { label: "Applications", shortLabel: "Applicants", href: "/employer/jobs?view=applications", icon: Users },
  { label: "Attendance", href: "/employer/jobs?view=attendance", icon: Camera },
  { label: "Reviews", href: "/reviews", icon: Star },
  { label: "Bot", href: "/bot", icon: Bot },
  {
    label: "Company Profile",
    shortLabel: "Company",
    href: "/employer/profile",
    icon: Building2,
  },
];

const EMPLOYER_TABS = ["/employer/jobs", "/employer/jobs?view=applications", "/employer/jobs?view=attendance", "/reviews", "/bot"];

export function getNavItems(role: ShellRole): NavItem[] {
  return role === "EMPLOYER" ? EMPLOYER_NAV : WORKER_NAV;
}

export function getTabItems(role: ShellRole): NavItem[] {
  const tabs = role === "EMPLOYER" ? EMPLOYER_TABS : WORKER_TABS;
  return getNavItems(role).filter((item) => tabs.includes(item.href));
}

export function getProfileHref(role: ShellRole): string {
  return role === "EMPLOYER" ? "/employer/profile" : "/profile";
}

export type EmployerJobsView = "applications" | "attendance" | null;

/** Which `/employer/jobs` view a path + `?view=` belongs to; the attendance page of a job counts as Attendance. */
export function employerJobsView(pathname: string, view: string | null): EmployerJobsView {
  if (/^\/employer\/jobs\/[^/]+\/attendance/.test(pathname)) return "attendance";
  if (pathname === "/employer/jobs" && (view === "applications" || view === "attendance")) return view;
  return null;
}

export function isNavItemActive(pathname: string | null, href: string, view: string | null = null): boolean {
  if (!pathname) return false;
  const [path, query] = href.split("?");
  if (path === "/employer/jobs" && pathname.startsWith("/employer/jobs")) {
    const target = new URLSearchParams(query ?? "").get("view");
    return employerJobsView(pathname, view) === (target as EmployerJobsView);
  }
  return pathname === path || pathname.startsWith(`${path}/`);
}
