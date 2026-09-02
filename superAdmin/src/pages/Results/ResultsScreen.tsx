import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trophy, Search, Award, CheckCircle, XCircle, Clock, Eye, AlertCircle } from 'lucide-react';
import { resultsApi, testsApi } from '../../lib/api';
import { Button, Card, Badge, EmptyState, Modal } from '../../components/ui';
import { formatDate } from '../../lib/utils';

export const ResultsScreen: React.FC = () => {
  const [selectedTestId, setSelectedTestId] = useState<string>('all');
  const [previewAttempt, setPreviewAttempt] = useState<any | null>(null);

  const { data: resultsData, isLoading } = useQuery({
    queryKey: ['admin-results', selectedTestId],
    queryFn: () => resultsApi.getAll({
      testId: selectedTestId !== 'all' ? selectedTestId : undefined
    }),
  });

  const { data: testsData } = useQuery({
    queryKey: ['admin-tests'],
    queryFn: () => testsApi.getAll(),
  });

  const results = resultsData?.results || [];
  const tests = testsData?.tests || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Results & Leaderboard Ledger
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit actual student exam submissions, accuracy metrics, and All-India percentile rank calculations.
          </p>
        </div>

        <select
          value={selectedTestId}
          onChange={(e) => setSelectedTestId(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Exam Tests</option>
          {tests.map((t: any) => (
            <option key={t._id} value={t._id}>{t.title}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading attempt records from MongoDB...</div>
      ) : results.length === 0 ? (
        <EmptyState
          icon={<Trophy className="w-8 h-8 text-amber-400" />}
          title="No exam submissions logged yet"
          description="When students complete mock tests, their scores, accuracy %, AIR rank, and detailed breakdown will populate here."
        />
      ) : (
        <Card className="p-0 overflow-hidden border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Test Title</th>
                  <th className="py-3 px-4">Score</th>
                  <th className="py-3 px-4">Accuracy</th>
                  <th className="py-3 px-4">AIR Rank</th>
                  <th className="py-3 px-4">Submitted At</th>
                  <th className="py-3 px-4 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {results.map((att: any, idx: number) => (
                  <tr key={att._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-sans font-bold text-slate-100">
                      {att.userName || att.userId?.name || 'Aspirant'}
                    </td>
                    <td className="py-3 px-4 font-sans text-slate-300">
                      {att.testTitle || att.testId?.title}
                    </td>
                    <td className="py-3 px-4 font-bold text-indigo-400">
                      {att.score} / {att.totalMarks || 200}
                    </td>
                    <td className="py-3 px-4 text-emerald-400 font-bold">
                      {att.accuracy?.toFixed(1) || 0}%
                    </td>
                    <td className="py-3 px-4 font-bold text-amber-400">
                      AIR #{att.allIndiaRank || idx + 1}
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">
                      {formatDate(att.createdAt || att.submitTime)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPreviewAttempt(att)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Scorecard Audit Modal */}
      {previewAttempt && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewAttempt(null)}
          title={`Candidate Scorecard Audit: ${previewAttempt.userName || 'Student'}`}
          subtitle={`Test: ${previewAttempt.testTitle || 'Exam'}`}
        >
          <div className="space-y-4 text-xs font-mono">
            <div className="grid grid-cols-3 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <div className="text-slate-500">Total Score:</div>
                <div className="text-base font-bold text-indigo-400">{previewAttempt.score} Marks</div>
              </div>
              <div>
                <div className="text-slate-500">Accuracy:</div>
                <div className="text-base font-bold text-emerald-400">{previewAttempt.accuracy}%</div>
              </div>
              <div>
                <div className="text-slate-500">All-India Rank:</div>
                <div className="text-base font-bold text-amber-400">#{previewAttempt.allIndiaRank || 1}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                Correct: {previewAttempt.correctCount || 0}
              </div>
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300">
                Incorrect: {previewAttempt.wrongCount || 0}
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-slate-300">
                Skipped: {previewAttempt.skippedCount || 0}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
