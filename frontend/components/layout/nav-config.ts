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
 * Employer navigation (REQUIREMENTS.md §15.3).
 * Applicants and per-shift attendance live under each job
 * (`/employer/jobs/[id]` and `/employer/jobs/[id]/attendance`) because the
 * routing table (AGENTS.md §5.3) has no standalone employer pages for them,
 * so "My Jobs" is their entry point.
 */
const EMPLOYER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Jobs", shortLabel: "Jobs", href: "/employer/jobs", icon: Briefcase },
  { label: "Bot", href: "/bot", icon: Bot },
  { label: "Reviews", href: "/reviews", icon: Star },
  {
    label: "Company Profile",
    shortLabel: "Company",
    href: "/employer/profile",
    icon: Building2,
  },
];

const EMPLOYER_TABS = EMPLOYER_NAV.map((item) => item.href);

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

export function isNavItemActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}
