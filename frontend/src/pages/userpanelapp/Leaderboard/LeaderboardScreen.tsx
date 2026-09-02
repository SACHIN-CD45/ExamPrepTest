import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Trophy, 
  Medal, 
  Crown, 
  Search, 
  Clock, 
  ShieldCheck,
  TrendingUp,
  Award,
  Users
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Tabs, LeaderboardSkeleton } from '../../../components/ui';
import { formatNumber, formatTime, triggerHaptic, cn } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';

export const LeaderboardScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useStore();

  const [activeRankTab, setActiveRankTab] = useState<'air' | 'state' | 'category'>('air');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Determine query category filter based on active tab or pill selection
  const effectiveCategory = activeRankTab === 'category' 
    ? (selectedCategory !== 'ALL' ? selectedCategory : (user.socialCategory || 'UR'))
    : (selectedCategory !== 'ALL' ? selectedCategory : undefined);

  // Fetch real attempts leaderboard from MongoDB
  const { data: serverLeaderboard = [], isLoading } = useQuery({
    queryKey: ['student-leaderboard', effectiveCategory],
    queryFn: () => studentApi.getLeaderboard(undefined, effectiveCategory),
    staleTime: 1000 * 30,
  });

  const rankTabs = [
    { id: 'air', label: '🏆 All India Rank' },
    { id: 'state', label: `📍 State (${user.selectedState || 'Bihar'})` },
    { id: 'category', label: `🏷️ Category (${user.socialCategory || 'General/UR'})` },
  ];

  const categoryPills = [
    { id: 'ALL', label: 'All Categories' },
    { id: 'UR', label: 'General (UR)' },
    { id: 'OBC_NCL', label: 'OBC (NCL)' },
    { id: 'EWS', label: 'EWS' },
    { id: 'SC', label: 'SC' },
    { id: 'ST', label: 'ST' },
  ];

  const getCategoryBadgeStyle = (cat?: string) => {
    switch (cat) {
      case 'OBC_NCL':
      case 'OBC_CL':
        return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
      case 'EWS':
        return 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30';
      case 'SC':
        return 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30';
      case 'ST':
        return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
      case 'UR':
      default:
        return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    }
  };

  const getCategoryLabel = (cat?: string) => {
    switch (cat) {
      case 'OBC_NCL': return 'OBC-NCL';
      case 'OBC_CL': return 'OBC-CL';
      case 'EWS': return 'EWS';
      case 'SC': return 'SC';
      case 'ST': return 'ST';
      case 'UR':
      default: return 'GEN (UR)';
    }
  };

  const filteredLeaderboard = serverLeaderboard.filter((entry: any) => 
    entry.userName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const topThree = filteredLeaderboard.slice(0, 3);
  const otherRankers = filteredLeaderboard.slice(3);

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in pb-16">
      
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Trophy className="h-6 w-6 text-amber-500" />
            Live National Leaderboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Real-time rankings based on live mock tests with All-India, State & Social Category merit percentiles
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
          />
        </div>
      </div>

      {/* ── SEGMENTED TAB SWITCHER ── */}
      <div className="space-y-3">
        <Tabs
          tabs={rankTabs}
          activeTab={activeRankTab}
          onChange={(tab) => {
            triggerHaptic('light');
            setActiveRankTab(tab as any);
          }}
          variant="segmented"
        />

        {/* Category Filter Pills (When exploring or in Category Tab) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar pt-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-1 flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-brand-500" />
            Category:
          </span>
          {categoryPills.map((pill) => {
            const isSelected = selectedCategory === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedCategory(pill.id);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 border",
                  isSelected
                    ? "bg-brand-600 text-white border-brand-600 shadow-2xs"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-brand-400"
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── SKELETON OR EMPTY OR PODIUM TABLE ── */}
      {isLoading && serverLeaderboard.length === 0 ? (
        <LeaderboardSkeleton />
      ) : filteredLeaderboard.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
          <Trophy className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">No test attempts recorded in this category yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Be the first candidate to take a test and secure Rank #1 on the national podium.
          </p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/user/tests')}
            className="mt-4 font-bold"
          >
            Take Mock Test
          </Button>
        </div>
      ) : (
        <>
          {/* ── TOP 3 PODIUM ── */}
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {topThree.map((entry: any, idx: number) => {
                const medalColors = [
                  'from-amber-500/20 via-amber-400/5 to-transparent border-amber-500/40 text-amber-500',
                  'from-slate-400/20 via-slate-300/5 to-transparent border-slate-400/40 text-slate-400',
                  'from-amber-700/20 via-amber-600/5 to-transparent border-amber-700/40 text-amber-700'
                ];

                return (
                  <Card
                    key={entry.attemptId || idx}
                    className={cn(
                      "relative overflow-hidden p-5 border text-center flex flex-col items-center justify-between shadow-xs",
                      medalColors[idx]
                    )}
                  >
                    <div className="flex flex-col items-center space-y-2 w-full">
                      <div className="relative">
                        <div className="h-14 w-14 rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white text-lg font-black border-2 border-white dark:border-slate-800 shadow-md">
                          {(entry.userName || 'U').charAt(0).toUpperCase()}
                        </div>
                        <span className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-slate-900 text-white font-mono font-black text-xs flex items-center justify-center border border-slate-700">
                          #{idx + 1}
                        </span>
                      </div>

                      <div className="w-full">
                        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                          {entry.userName}
                        </h3>
                        <div className="flex items-center justify-center gap-1.5 mt-1">
                          <span className={cn("text-[9px] font-black uppercase px-2 py-0.5 rounded-full border", getCategoryBadgeStyle(entry.userCategory))}>
                            {getCategoryLabel(entry.userCategory)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px] mx-auto mt-1">
                          {entry.testTitle || 'Mock Test'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-800 w-full grid grid-cols-2 text-center text-xs font-mono">
                      <div>
                        <span className="text-[10px] text-slate-500">Score</span>
                        <p className="font-bold text-slate-900 dark:text-white">{entry.score}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500">Accuracy</span>
                        <p className="font-bold text-emerald-600 dark:text-emerald-400">{entry.accuracy}%</p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* ── OTHER RANKERS TABLE ── */}
          {otherRankers.length > 0 && (
            <Card className="overflow-hidden border border-slate-200/80 dark:border-slate-800 p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-850/80 text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Rank</th>
                      <th className="py-3 px-4">Candidate</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Exam / Test</th>
                      <th className="py-3 px-4 text-right">Score</th>
                      <th className="py-3 px-4 text-right">Accuracy</th>
                      <th className="py-3 px-4 text-right">Time Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {otherRankers.map((entry: any, i: number) => (
                      <tr key={entry.attemptId || i} className="hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">
                          #{entry.rank || i + 4}
                        </td>
                        <td className="py-3 px-4 font-sans font-semibold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white text-[10px] font-black">
                              {(entry.userName || 'U').charAt(0).toUpperCase()}
                            </div>
                            <span>{entry.userName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-sans">
                          <span className={cn("text-[10px] font-black uppercase px-2 py-0.5 rounded-full border", getCategoryBadgeStyle(entry.userCategory))}>
                            {getCategoryLabel(entry.userCategory)}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-sans text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                          {entry.testTitle || 'Competitive Mock'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                          {entry.score}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                          {entry.accuracy}%
                        </td>
                        <td className="py-3 px-4 text-right text-slate-500">
                          {formatTime(entry.timeSpentSeconds || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

    </div>
  );
};
