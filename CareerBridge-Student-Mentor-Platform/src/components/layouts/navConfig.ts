import {
  LayoutDashboard, User, Sparkles, UserCheck, Route as RouteIcon, CalendarDays, Video,
  MessageSquare, BookOpen, Star, Settings, Users, ClipboardCheck, BarChart3, Timer, Shield, Activity
} from "lucide-react";
import type { NavItem } from "./AppShell";

export const studentNav: NavItem[] = [
  { label: "Dashboard", to: "/student", icon: LayoutDashboard },
  { label: "My Profile", to: "/student/profile", icon: User },
  { label: "My Mentor", to: "/student/my-mentor", icon: UserCheck },
  { label: "Mentorship Journey", to: "/student/journey", icon: RouteIcon },
  { label: "Sessions", to: "/student/sessions", icon: CalendarDays },
  { label: "Live Mock Interview", to: "/student/interviews", icon: Video },
  { label: "Messages", to: "/student/messages", icon: MessageSquare },
  { label: "Response Tracker", to: "/student/response-time", icon: Timer },
  { label: "Resources", to: "/student/resources", icon: BookOpen },
  { label: "Feedback", to: "/student/feedback", icon: Star },
  { label: "Settings", to: "/student/settings", icon: Settings },
];

export const mentorNav: NavItem[] = [
  { label: "Dashboard", to: "/mentor", icon: LayoutDashboard },
  { label: "My Students", to: "/mentor/students", icon: Users },
  { label: "Sessions", to: "/mentor/sessions", icon: CalendarDays },
  { label: "Interview Reviews", to: "/mentor/interviews", icon: ClipboardCheck },
  { label: "Messages", to: "/mentor/messages", icon: MessageSquare },
];

export const adminNav: NavItem[] = [
  { label: "Overview", to: "/admin", icon: LayoutDashboard },
  { label: "Mentor Matching", to: "/admin/matching", icon: Activity },
  { label: "Students", to: "/admin/students", icon: Users },
  { label: "Mentor Management", to: "/admin/mentors", icon: Shield },
  { label: "Analytics", to: "/admin/analytics", icon: BarChart3 },
  { label: "Contacts", to: "/admin/contacts", icon: MessageSquare },
];
