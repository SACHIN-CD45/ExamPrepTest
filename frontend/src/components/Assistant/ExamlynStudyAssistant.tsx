import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  Sparkles,
  X,
  Send,
  RotateCcw,
  Bot,
  User,
  ChevronRight,
  BookOpen,
  Zap,
  Target,
  FileText,
  AlertCircle,
  HelpCircle,
  Calculator,
  Compass
} from 'lucide-react';
import { assistantApi } from '../../lib/api';
import { useStore } from '../../store/useStore';
import { MathRenderer } from '../common/MathRenderer';
import { triggerHaptic } from '../../lib/utils';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  timestamp: Date;
  actionCards?: Array<{
    title: string;
    subtitle: string;
    actionText: string;
    link: string;
  }>;
  suggestedQuickReplies?: string[];
}

export const ExamlynStudyAssistant: React.FC = () => {
  const navigate = useNavigate();
  const { targetGoal, user, isAuthenticated } = useStore();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [quickPrompts, setQuickPrompts] = useState<string[]>([]);
  const [hasUnreadNotice, setHasUnreadNotice] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Initialize Welcome Message & Quick Prompts
  useEffect(() => {
    const examName = targetGoal?.examName || 'Competitive Exam';
    const initialWelcome: ChatMessage = {
      id: 'welcome-msg',
      sender: 'assistant',
      text: `Namaste${user?.name ? ' ' + user.name.split(' ')[0] : ''}! 🙏 Main aapka **Examlyn AI Doubt & Study Copilot** hoon.

Main **${examName}** ki taiyari me aapki madad ke liye taiyaar hoon:

* 📐 **Maths & Science Formulas with KaTeX equations**
* 📋 **Syllabus, Marking Scheme & Cutoff Insights**
* 🎯 **Targeted Test Recommendations & Daily Drills**
* 🔍 **Mistake Notebook & Analysis**
* 📅 **Personalized 30-Day Revision Timetables**

Aap mujhse koi bhi doubt ya sawal pooch sakte hain!`,
      timestamp: new Date(),
      suggestedQuickReplies: [
        `What is the syllabus of ${examName}?`,
        'Important Formulas & Identities',
        'Show My Weak Areas & Mistakes',
        'Recommend Best Mock Test'
      ]
    };

    setMessages([initialWelcome]);

    assistantApi.getQuickPrompts({ examName })
      .then(prompts => {
        if (Array.isArray(prompts) && prompts.length > 0) {
          setQuickPrompts(prompts);
        }
      })
      .catch(() => {});
  }, [targetGoal, user]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = (textToSend || inputText).trim();
    if (!messageContent || isTyping) return;

    triggerHaptic('light');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: messageContent,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await assistantApi.chat({
        message: messageContent,
        conversationHistory: messages.slice(-6).map(m => ({
          sender: m.sender,
          text: m.text
        })),
        studentContext: {
          userId: user?.id || (user as any)?._id || null,
          targetExamId: targetGoal?.examId || null,
          targetGoal: targetGoal || null
        }
      });

      if (response && response.success) {
        const botMsg: ChatMessage = {
          id: `bot-${Date.now()}`,
          sender: 'assistant',
          text: response.reply,
          timestamp: new Date(),
          actionCards: response.actionCards || [],
          suggestedQuickReplies: response.suggestedQuickReplies || []
        };
        setMessages(prev => [...prev, botMsg]);
      } else {
        throw new Error(response?.error || 'No response from assistant');
      }
    } catch (err: any) {
      console.error('Assistant error:', err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: 'Maaf kijiye, abhi server se connect karne me dikkat aa rahi hai. Kripya punah prayas karein.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleCardClick = (link: string) => {
    triggerHaptic('medium');
    setIsOpen(false);
    navigate(link);
  };

  const handleResetChat = () => {
    triggerHaptic('medium');
    const examName = targetGoal?.examName || 'Competitive Exam';
    setMessages([
      {
        id: `welcome-reset-${Date.now()}`,
        sender: 'assistant',
        text: `Chat reset kar di gayi hai! Aap **${examName}** ke bare me koi bhi naya prashn ya doubt pooch sakte hain.`,
        timestamp: new Date(),
        suggestedQuickReplies: [
          'Important Formulas & Identities',
          `Syllabus of ${examName}`,
          'Recommend Mock Test',
          '30-Day Preparation Plan'
        ]
      }
    ]);
  };

  return (
    <>
      {/* ── FLOATING TRIGGER BUTTON ── */}
      <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40">
        {!isOpen && (
          <button
            onClick={() => {
              triggerHaptic('heavy');
              setIsOpen(true);
              setHasUnreadNotice(false);
            }}
            className="group relative flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white font-bold text-xs sm:text-sm shadow-xl shadow-indigo-600/40 hover:shadow-indigo-600/60 hover:scale-105 active:scale-95 transition-all"
            aria-label="Open AI Study Assistant"
          >
            <div className="relative">
              <Bot className="w-5 h-5 text-white animate-bounce" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-indigo-600" />
            </div>

            <span className="hidden sm:inline font-extrabold tracking-wide">
              AI Study Copilot
            </span>

            {hasUnreadNotice && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] tracking-tight uppercase shadow-xs">
                Ask Doubt
              </span>
            )}
          </button>
        )}
      </div>

      {/* ── CHAT DRAWER / WINDOW ── */}
      {isOpen && (
        <div className="fixed bottom-0 right-0 sm:bottom-6 sm:right-6 z-50 w-full sm:w-[440px] h-[85vh] sm:h-[640px] flex flex-col bg-slate-900 border border-indigo-500/30 sm:rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5 duration-200">
          
          {/* Header */}
          <div className="p-4 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="relative p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/20">
                <Bot className="w-5 h-5" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-slate-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-extrabold text-white">
                    Examlyn AI Study Copilot
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold border border-emerald-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" /> Live
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                  Target: {targetGoal?.examName || 'All India Exams'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleResetChat}
                title="Reset Conversation"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  triggerHaptic('light');
                  setIsOpen(false);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'assistant' && (
                  <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/30">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-[88%] space-y-2`}>
                  <div
                    className={`p-3 rounded-2xl leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-tr-xs shadow-md shadow-indigo-600/20'
                        : 'bg-slate-950/80 border border-slate-800 text-slate-200 rounded-tl-xs shadow-inner'
                    }`}
                  >
                    <MathRenderer text={msg.text} renderMarkdown={true} />
                  </div>

                  {/* Action Cards (Deep Linking to real tests, notes, mistakes) */}
                  {msg.actionCards && msg.actionCards.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {msg.actionCards.map((card, cIdx) => (
                        <div
                          key={cIdx}
                          onClick={() => handleCardClick(card.link)}
                          className="p-2.5 rounded-xl bg-slate-950 border border-indigo-500/30 hover:border-indigo-500/60 hover:bg-slate-900 cursor-pointer transition-all flex items-center justify-between gap-3 group"
                        >
                          <div className="space-y-0.5">
                            <h5 className="font-bold text-white text-[11px] group-hover:text-indigo-300 transition-colors">
                              {card.title}
                            </h5>
                            <p className="text-[10px] text-slate-400">
                              {card.subtitle}
                            </p>
                          </div>
                          <span className="px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 font-bold text-[10px] shrink-0 flex items-center gap-1 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                            {card.actionText} <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Suggested Quick Replies */}
                  {msg.suggestedQuickReplies && msg.suggestedQuickReplies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.suggestedQuickReplies.map((qr, qIdx) => (
                        <button
                          key={qIdx}
                          onClick={() => handleSendMessage(qr)}
                          className="px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-indigo-600/30 hover:text-indigo-300 text-slate-300 border border-slate-700/60 text-[10px] font-medium transition-all"
                        >
                          {qr}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center shrink-0 border border-slate-700">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-2.5 justify-start">
                <div className="w-7 h-7 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/30">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-slate-400 flex items-center gap-2">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Examlyn AI is thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Strip (above input) */}
          {quickPrompts.length > 0 && (
            <div className="px-3 py-1.5 bg-slate-950/60 border-t border-slate-800/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {quickPrompts.slice(0, 4).map((qp, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(qp)}
                  className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-[10px] font-medium whitespace-nowrap transition-colors shrink-0"
                >
                  ⚡ {qp}
                </button>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/90 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask any doubt, formula, or exam query..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isTyping}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white shadow-md shadow-indigo-600/30 transition-all shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ExamlynStudyAssistant;
