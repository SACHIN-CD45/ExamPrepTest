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
  Palette,
  Sun,
  Moon,
  UploadCloud,
  Video,
  ClipboardList,
  QrCode,
  Layers,
  IndianRupee,
  SlidersHorizontal,
  Webhook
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
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('superadmin_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    try {
      if (nextDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('superadmin_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('superadmin_theme', 'light');
      }
    } catch (e) {}
  };

  const navSections: NavSection[] = [
    {
      title: "Core Overview",
      items: [
        { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
        { label: "Step-by-Step Guide", path: "/guide", icon: Compass, badge: "START" }
      ]
    },
    {
      title: "1. Hierarchy (Add Anytime)",
      items: [
        { label: "Categories & Boards", path: "/categories", icon: FolderTree },
        { label: "Exams & Classes", path: "/exams", icon: Award },
        { label: "Subjects Master", path: "/subjects", icon: BookOpen },
        { label: "Chapters & Topics", path: "/subjects?tab=taxonomy", icon: Layers, badge: "NEW" },
        { label: "Target States", path: "/states", icon: MapPin },
        { label: "Qualifications", path: "/qualifications", icon: GraduationCap }
      ]
    },
    {
      title: "2. Upload & Content Studios",
      items: [
        { label: "Bulk Upload (JSON/XLSX/PDF)", path: "/questions/import", icon: UploadCloud, badge: "UPLOAD" },
        { label: "Question Bank & Verifier", path: "/questions", icon: HelpCircle, badge: "VERIFY" },
        { label: "Mock Tests & Test Series", path: "/mock-tests", icon: FileCheck2, badge: "TESTS" },
        { label: "Section & Q Arranger", path: "/paper-builder", icon: Layers },
        { label: "Model Paper Engine", path: "/model-paper-engine", icon: FileSpreadsheet, badge: "XLSX" },
        { label: "AI Paper Setter Studio", path: "/mock-tests/ai-studio", icon: Sparkles, badge: "AI" },
        { label: "Notes, Formulas & PYQ PDF", path: "/notes", icon: FileText, badge: "PDF" },
        { label: "Video Lectures & Batches", path: "/courses", icon: Video, badge: "VIDEO" }
      ]
    },
    {
      title: "3. Live Arena & Quizzes",
      items: [
        { label: "Live Test Arenas", path: "/live-tests", icon: Radio, badge: "Live" },
        { label: "Current Affairs & Quiz", path: "/current-affairs", icon: Globe2, badge: "Daily" },
        { label: "Daily Quiz Auto-Pilot", path: "/daily-quiz-autopilot", icon: RotateCcw, badge: "AUTO" },
        { label: "Publish Queue (Timer)", path: "/schedule-queue", icon: Sparkles, badge: "QUEUE" }
      ]
    },
    {
      title: "4. Advanced CMS Tools",
      items: [
        { label: "Unified Publish Wizard", path: "/publishing-wizard", icon: UploadCloud },
        { label: "Universal JSON Studio", path: "/universal-studio", icon: FileCode },
        { label: "Paper Upload Studio", path: "/mock-tests/upload-studio", icon: FileSpreadsheet },
        { label: "Review & Approval Queue", path: "/review-queue", icon: ShieldCheck }
      ]
    },
    {
      title: "Marketing & Portal CMS",
      items: [
        { label: "SEO Blogs & Guides", path: "/blogs", icon: FileText, badge: "SEO" },
        { label: "Hero Banners & Ads", path: "/banners", icon: Sparkles, badge: "Hero" },
        { label: "Landing Page Studio", path: "/landing-settings", icon: Palette, badge: "New" },
        { label: "App Layout & Control", path: "/app-control", icon: SlidersHorizontal, badge: "LIVE" }
      ]
    },
    {
      title: "Monetization & Plans",
      items: [
        { label: "Payments & Revenue", path: "/revenue", icon: IndianRupee, badge: "INR" },
        { label: "Subscription Passes", path: "/plans", icon: CreditCard, badge: "Passes" },
        { label: "Discount Coupons", path: "/coupons", icon: Tag, badge: "Promo" }
      ]
    },
    {
      title: "Operations & Governance",
      items: [
        { label: "Staff & Task Board", path: "/staff", icon: ClipboardList, badge: "TEAM" },
        { label: "Teacher & OMR Control", path: "/omr-settings", icon: QrCode, badge: "QR" },
        { label: "Student Directory", path: "/users", icon: Users },
        { label: "Results & Leaderboards", path: "/results", icon: Trophy },
        { label: "Candidate Doubts Desk", path: "/support-tickets", icon: MessageSquareQuote },
        { label: "Student Feedbacks", path: "/feedbacks", icon: Star },
        { label: "Anti-Cheat Proctoring", path: "/proctoring", icon: ShieldAlert, badge: "Audit" },
        { label: "Push Broadcasts", path: "/notifications", icon: Bell },
        { label: "Audit Logs & Settings", path: "/settings", icon: Settings },
        { label: "SMTP & Payment Webhook", path: "/integrations", icon: Webhook, badge: "API" }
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
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden font-sans">
      {/* ── 1. PERSISTENT SAAS SIDEBAR ── */}
      <aside
        className={cn(
          "bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800/80 flex flex-col justify-between transition-all duration-300 z-30 shrink-0 select-none shadow-xs",
          isSidebarOpen ? "w-64" : "w-20",
          mobileMenuOpen ? "fixed inset-y-0 left-0 w-64 z-50 flex shadow-2xl" : "hidden md:flex"
        )}
      >
        {/* Brand Top Header */}
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between bg-white dark:bg-slate-900">
          <div className="flex items-center gap-3 overflow-hidden">
            <img 
              src="/weblogoexamlyn.webp" 
              alt="Examlyn SuperAdmin" 
              className="h-10 sm:h-11 w-auto max-w-[190px] object-contain" 
            />
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Item Tree */}
        <div className="overflow-y-auto px-3 py-4 space-y-6 grow custom-scrollbar bg-white dark:bg-slate-900">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {isSidebarOpen && (
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 pb-1">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const [itemPathname, itemQuery] = item.path.split('?');
                const isExactNavActive = itemQuery
                  ? location.pathname === itemPathname && location.search === `?${itemQuery}`
                  : location.pathname === itemPathname && !(itemPathname === '/subjects' && location.search.includes('tab=taxonomy'));
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={() =>
                      cn(
                        "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group relative",
                        isExactNavActive
                          ? "bg-brand-50 text-brand-800 font-bold border border-brand-200/80 dark:bg-brand-700 dark:text-white dark:border-transparent"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
                      )
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                    {isSidebarOpen && <span className="truncate grow">{item.label}</span>}
                    {isSidebarOpen && item.badge && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-50 text-brand-800 border border-brand-200 dark:bg-brand-500/20 dark:text-brand-200 dark:border-brand-500/30">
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
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2 bg-slate-50/50 dark:bg-slate-900/50">
          {isSidebarOpen && (
            <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/60 flex items-center justify-between text-[11px] shadow-2xs">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-semibold">
                <Database className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                <span>MongoDB Live</span>
              </div>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </div>
          )}

          <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800/60 shadow-2xs">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-brand-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {user?.name ? user.name[0].toUpperCase() : 'A'}
              </div>
              {isSidebarOpen && (
                <div className="truncate">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{user?.name || 'Administrator'}</div>
                  <div className="text-[10px] text-brand-700 dark:text-brand-300 font-mono font-bold">{user?.role || 'SUPER_ADMIN'}</div>
                </div>
              )}
            </div>
            {isSidebarOpen && (
              <button
                onClick={handleLogout}
                title="Logout"
                className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
          {isSidebarOpen && (
            <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 font-medium pt-0.5">
              Examlyn • Developed by SumioTech
            </p>
          )}
        </div>
      </aside>

      {/* ── 2. MAIN VIEWPORT & HEADER ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 dark:bg-slate-950">
        {/* Top App Header */}
        <header className="h-16 bg-white/90 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800/80 px-4 md:px-6 flex items-center justify-between shrink-0 z-20 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-2 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Admin Control</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
              <span className="text-slate-900 dark:text-slate-200 font-extrabold text-sm">{getPageTitle()}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* ☀️ Light / 🌙 Dark Switcher Pill */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700/60 transition-all text-xs font-bold shadow-2xs cursor-pointer active:scale-95"
              title={isDark ? "Switch to Warm Light Theme" : "Switch to Dark Theme"}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-brand-700" />
                  <span className="hidden sm:inline">Dark Mode</span>
                </>
              )}
            </button>

            <Badge variant="primary" className="hidden sm:inline-flex gap-1.5 py-1 bg-brand-50 text-brand-800 border-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-500/30">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-700 dark:text-brand-300" />
              <span className="font-semibold">Master Control</span>
            </Badge>

            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="hidden md:flex text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer"
              title="Toggle Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 custom-scrollbar bg-slate-50 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
