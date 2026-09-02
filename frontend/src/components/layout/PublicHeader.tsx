import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  Menu, 
  X, 
  Layers, 
  BookOpen, 
  FileCheck, 
  FileText, 
  Radio, 
  Zap, 
  Globe2, 
  Sparkles, 
  Search,
  User as UserIcon,
  ChevronRight,
  Brain
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Button } from '../ui';
import { triggerHaptic } from '../../lib/utils';
import { AuthModal } from '../Auth/AuthModal';

export const PublicHeader: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, openAuthModal } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLaunchApp = () => {
    triggerHaptic('light');
    navigate('/user/home');
  };

  const handleOpenAuth = () => {
    triggerHaptic('light');
    openAuthModal();
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 shadow-xs w-full transition-colors">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 py-3 flex items-center justify-between">
          
          {/* Brand Logo (Crisp & Prominent) */}
          <div 
            className="flex items-center gap-3 cursor-pointer py-0.5 select-none shrink-0" 
            onClick={() => {
              triggerHaptic('light');
              navigate('/');
            }}
          >
            <img 
              src="/weblogoexamlyn.webp" 
              alt="Examlyn CBT PRO" 
              className="h-11 sm:h-13 w-auto max-w-[210px] sm:max-w-[260px] object-contain hover:scale-102 transition-transform drop-shadow-2xs" 
            />
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs font-bold text-slate-600 dark:text-slate-300">
            <button 
              onClick={() => navigate('/user/explore')} 
              className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5 text-brand-500" />
              <span>Explore</span>
            </button>

            <button 
              onClick={() => navigate('/user/exams')} 
              className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
              <span>Exams</span>
            </button>

            <button 
              onClick={() => navigate('/user/tests')} 
              className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <FileCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Mock Tests</span>
            </button>

            {/* Exam Blog (Active Highlight if on /blog) */}
            <Link 
              to="/blog" 
              className={`transition-all flex items-center gap-1 px-2.5 py-1 rounded-lg ${
                location.pathname.startsWith('/blog')
                  ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-extrabold border border-indigo-500/20'
                  : 'hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-indigo-500" />
              <span>Exam Blog & Guides</span>
            </Link>

            <button 
              onClick={() => navigate('/user/flashcards')} 
              className="hover:text-fuchsia-600 dark:hover:text-fuchsia-400 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Brain className="h-3.5 w-3.5 text-fuchsia-500" />
              <span>Flashcards</span>
            </button>

            <button 
              onClick={() => navigate('/user/live-tests')} 
              className="flex items-center gap-1.5 text-rose-600 hover:text-rose-700 cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              <span>Live Arena</span>
            </button>

            <button 
              onClick={() => navigate('/user/pass')} 
              className="flex items-center gap-1 text-amber-700 hover:text-amber-800 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 font-bold cursor-pointer"
            >
              <Zap className="h-3.5 w-3.5 text-amber-600" />
              <span>Pass (₹49)</span>
            </button>
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {!isAuthenticated ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleOpenAuth}
                className="text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hidden sm:inline-flex"
              >
                Sign In
              </Button>
            ) : (
              <button
                onClick={() => navigate('/user/profile')}
                className="text-xs font-bold text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 transition-colors hidden sm:inline-flex items-center gap-1.5"
              >
                <UserIcon className="h-3.5 w-3.5 text-brand-500" />
                <span>{user.name.split(' ')[0]}</span>
              </button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={handleLaunchApp}
              className="text-xs font-black bg-brand-600 hover:bg-brand-700 text-white shadow-xs"
            >
              Launch CBT Web App
            </Button>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-4 space-y-3 animate-fade-in shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <img 
                src="/weblogoexamlyn.webp" 
                alt="Examlyn App" 
                className="h-9 w-auto object-contain" 
              />
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 border border-brand-200">
                Portal Menu
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button onClick={() => { setMobileMenuOpen(false); navigate('/user/explore'); }} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2">
                <Layers className="h-4 w-4 text-brand-500" /> Explore Domains
              </button>
              <button onClick={() => { setMobileMenuOpen(false); navigate('/user/exams'); }} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-500" /> Exam Directory
              </button>
              <button onClick={() => { setMobileMenuOpen(false); navigate('/user/tests'); }} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-emerald-500" /> 260+ Mock Tests
              </button>
              <Link to="/blog" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-left flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-500" /> Exam Blog & Guides
              </Link>
              <button onClick={() => { setMobileMenuOpen(false); navigate('/user/flashcards'); }} className="p-2.5 rounded-xl bg-fuchsia-50 dark:bg-fuchsia-950/60 border border-fuchsia-200 dark:border-fuchsia-800 text-fuchsia-700 dark:text-fuchsia-300 text-left flex items-center gap-2">
                <Brain className="h-4 w-4 text-fuchsia-500" /> Smart Flashcards
              </button>
              <button onClick={() => { setMobileMenuOpen(false); navigate('/user/live-tests'); }} className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 text-left flex items-center gap-2">
                <Radio className="h-4 w-4 text-rose-500" /> Live Mega Arena
              </button>
              <button onClick={() => { setMobileMenuOpen(false); navigate('/user/pass'); }} className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 text-left flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-600" /> Test Pass (₹49)
              </button>
              <button onClick={() => { setMobileMenuOpen(false); navigate('/user/current-affairs'); }} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-indigo-500" /> Daily News Drill
              </button>
            </div>
          </div>
        )}
      </header>

      <AuthModal />
    </>
  );
};
