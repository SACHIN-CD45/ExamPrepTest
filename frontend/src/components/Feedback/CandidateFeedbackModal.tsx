import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Star, MessageSquare, CheckCircle2, Sparkles, X, Send } from 'lucide-react';
import { feedbackApi } from '../../lib/api';
import { useStore } from '../../store/useStore';
import { triggerHaptic } from '../../lib/utils';

interface CandidateFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  testId?: string;
  testTitle?: string;
  onClaimCertificate?: () => void;
}

export const CandidateFeedbackModal: React.FC<CandidateFeedbackModalProps> = ({
  isOpen,
  onClose,
  testId,
  testTitle,
  onClaimCertificate
}) => {
  const { user } = useStore();
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState<string>(user?.name || '');
  const [targetExam, setTargetExam] = useState<string>(testTitle ? testTitle.split(' ')[0] + ' ' + (testTitle.split(' ')[1] || '') : 'Government Exam');
  const [state, setState] = useState<string>(user?.selectedState || 'Uttar Pradesh');
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Lock body scroll when modal is open so background page doesn't scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !name.trim()) {
      setError('Please provide your name and feedback.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    triggerHaptic('medium');

    try {
      await feedbackApi.submitFeedback({
        userId: user?.id,
        userName: name,
        targetExam,
        state,
        rating,
        comment,
        testId,
        testTitle
      });
      setIsSubmitted(true);
      triggerHaptic('success');
    } catch (err: any) {
      const rawMsg = err?.response?.data?.message || err?.message || '';
      if (rawMsg.includes('BSONError') || rawMsg.includes('Cast to ObjectId')) {
        setError('Could not record review due to invalid format. Please try again.');
      } else {
        setError(rawMsg || 'Failed to submit feedback. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div 
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-fade-in"
      onClick={onClose}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7 relative overflow-hidden space-y-5 my-auto"
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {isSubmitted ? (
          <div className="text-center py-6 space-y-4 animate-scale-up">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Thank You for Your Feedback!
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
              Your genuine review has been submitted to the academic quality desk and will appear on the portal once verified.
            </p>

            {/* Claim Merit Certificate & Medal Banner */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-yellow-500/15 to-amber-500/10 border border-amber-500/30 text-center space-y-2">
              <div className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>🎉 Examlyn Merit Certificate & Medal Unlocked!</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Claim and download your official merit certificate with your score, All-India Rank, and gold/silver medal badge.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onClaimCertificate) onClaimCertificate();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>🏆 View & Download Merit Certificate</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white font-semibold transition-colors cursor-pointer"
            >
              Back to Scorecard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Header */}
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 text-[11px] font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Post-Exam Experience Review
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                How was your Mock Test Experience?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Help fellow aspirants with your genuine feedback on CBT simulation & question quality.
              </p>
            </div>

            {/* Star Rating Selector */}
            <div className="space-y-1.5 text-center py-2 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-500">Your Rating</span>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => {
                      setRating(star);
                      triggerHaptic('light');
                    }}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-125 focus:outline-hidden"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        (hoverRating || rating) >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                {rating === 5 && '⭐⭐⭐⭐⭐ Outstanding Simulation'}
                {rating === 4 && '⭐⭐⭐⭐ Very Good Experience'}
                {rating === 3 && '⭐⭐⭐ Good, Scope for Improvement'}
                {rating <= 2 && 'Needs Major Quality Updates'}
              </span>
            </div>

            {/* Input Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Your Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Target Exam</label>
                <input
                  type="text"
                  value={targetExam}
                  onChange={(e) => setTargetExam(e.target.value)}
                  placeholder="e.g. UP Police / SSC CGL"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Feedback Comment */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Your Review & Suggestions</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience regarding CBT timers, questions quality, OMR sheets, or solutions..."
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-hidden resize-none"
                required
              />
            </div>

            {error && (
              <p className="text-xs text-rose-500 font-bold text-center">{error}</p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Skip for Now
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold shadow-md shadow-brand-600/30 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Submitting...</span>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" /> Submit Review
                  </>
                )}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
};
