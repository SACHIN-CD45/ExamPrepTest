import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderTree,
  MapPin,
  GraduationCap,
  BookOpen,
  Award,
  HelpCircle,
  FileSpreadsheet,
  FileCheck2,
  Radio,
  FileText,
  Users,
  Trophy,
  Bell,
  Settings,
  LogOut,
  ShieldCheck,
  Search,
  ChevronRight,
  Database,
  Menu,
  X,
  FileCode,
  Globe2,
  Sparkles,
  CreditCard,
  Tag,
  ShieldAlert,
  MessageSquareQuote,
  Compass,
  RotateCcw,
  Star,
  Palette
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { Badge } from '../components/ui';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navSections: NavSection[] = [
    {
      title: "Core Overview",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
        { label: "Step-by-Step Guide", path: "/guide", icon: Compass, badge: "START" }
      ]
    },
    {
      title: "Hierarchy & Structure",
      items: [
        { label: "Categories Tree", path: "/categories", icon: FolderTree },
        { label: "States Master", path: "/states", icon: MapPin },
        { label: "Qualifications", path: "/qualifications", icon: GraduationCap },
        { label: "Subjects Master", path: "/subjects", icon: BookOpen },
      ]
    },
    {
      title: "Exams & Content",
      items: [
        { label: "Exams Master", path: "/exams", icon: Award },
        { label: "AI Paper Studio", path: "/ai-paper-studio", icon: Sparkles, badge: "AI 2.0" },
        { label: "Question Bank", path: "/questions", icon: HelpCircle },
        { label: "Bulk CSV Import", path: "/questions/import", icon: FileSpreadsheet, badge: "CSV" },
        { label: "Mock Tests", path: "/mock-tests", icon: FileCheck2 },
        { label: "Paper Upload Studio", path: "/mock-tests/upload-studio", icon: FileCode, badge: "PRO" },
        { label: "Live Test Control", path: "/live-tests", icon: Radio, badge: "Live" },
        { label: "Current Affairs CMS", path: "/current-affairs", icon: Globe2, badge: "Daily" },
        { label: "Daily Quiz Auto-Pilot", path: "/daily-quiz-autopilot", icon: RotateCcw, badge: "Auto" },
        { label: "SEO Blogs & Guides", path: "/blogs", icon: FileText, badge: "SEO" },
        { label: "Hero Banners & Ads", path: "/banners", icon: Sparkles, badge: "Hero" },
        { label: "Landing Page Studio", path: "/landing-settings", icon: Palette, badge: "New" },
        { label: "Study Material & Notes", path: "/notes", icon: BookOpen, badge: "CMS" },
      ]
    },
    {
      title: "Monetization & Growth",
      items: [
        { label: "Subscription Passes", path: "/plans", icon: CreditCard, badge: "₹49-₹99" },
        { label: "Discount Coupons", path: "/coupons", icon: Tag, badge: "Promo" },
      ]
    },
    {
      title: "Security & Support",
      items: [
        { label: "Anti-Cheat Proctoring", path: "/proctoring", icon: ShieldAlert, badge: "Audit" },
        { label: "Candidate Doubts Desk", path: "/support-tickets", icon: MessageSquareQuote },
        { label: "Candidate Reviews", path: "/feedbacks", icon: Star, badge: "Reviews" },
      ]
    },
    {
      title: "Users & Governance",
      items: [
        { label: "User Directory", path: "/users", icon: Users },
        { label: "Results & Rank", path: "/results", icon: Trophy },
        { label: "Push Notifications", path: "/notifications", icon: Bell },
        { label: "Audit Logs & Config", path: "/settings", icon: Settings },
      ]
    }
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    for (const sec of navSections) {
      for (const item of sec.items) {
        if (location.pathname === item.path) return item.label;
      }
    }
    return "Super Admin Panel";
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* ── 1. PERSISTENT SAAS SIDEBAR ── */}
      <aside
        className={cn(
          "bg-slate-900 border-r border-slate-800/80 flex flex-col justify-between transition-all duration-300 z-30 shrink-0 select-none",
          isSidebarOpen ? "w-64" : "w-20",
          mobileMenuOpen ? "fixed inset-y-0 left-0 w-64 z-50 flex shadow-2xl" : "hidden md:flex"
        )}
      >
        {/* Brand Top Header */}
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <img 
              src="/weblogoexamlyn.webp" 
              alt="Examlyn SuperAdmin" 
              className="h-10 sm:h-11 w-auto max-w-[190px] object-contain" 
            />
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Item Tree */}
        <div className="overflow-y-auto px-3 py-4 space-y-6 grow custom-scrollbar">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {isSidebarOpen && (
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 pb-1">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group relative",
                        isActive
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                      )
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                    {isSidebarOpen && <span className="truncate grow">{item.label}</span>}
                    {isSidebarOpen && item.badge && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* Database Status & Admin Footer */}
        <div className="p-3 border-t border-slate-800/80 space-y-2">
          {isSidebarOpen && (
            <div className="px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-2 text-slate-400">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                <span>MongoDB Live</span>
              </div>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </div>
          )}

          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-800/40 border border-slate-800/60">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
                {user?.name ? user.name[0].toUpperCase() : 'A'}
              </div>
              {isSidebarOpen && (
                <div className="truncate">
                  <div className="text-xs font-bold text-slate-200 truncate">{user?.name || 'Administrator'}</div>
                  <div className="text-[10px] text-indigo-400 font-mono">SUPER_ADMIN</div>
                </div>
              )}
            </div>
            {isSidebarOpen && (
              <button
                onClick={handleLogout}
                title="Logout"
                className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ── 2. MAIN VIEWPORT & HEADER ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-950">
        {/* Top App Header */}
        <header className="h-16 bg-slate-900/80 backdrop-blur-md border-b border-slate-800/80 px-4 md:px-6 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden text-slate-400 hover:text-white p-2 rounded-xl bg-slate-800/60"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <span>Admin Control</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
              <span className="text-slate-200 font-bold">{getPageTitle()}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="primary" className="hidden sm:inline-flex gap-1.5 py-1">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>Full Control Mode</span>
            </Badge>

            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="hidden md:flex text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors"
              title="Toggle Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
