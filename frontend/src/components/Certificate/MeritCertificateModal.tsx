import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Download, 
  Share2, 
  Trophy, 
  Award, 
  CheckCircle2, 
  Sparkles, 
  Calendar, 
  Target, 
  ShieldCheck, 
  Copy, 
  Check,
  Send,
  ExternalLink
} from 'lucide-react';
import { triggerHaptic, triggerConfetti } from '../../lib/utils';
import { printDocument, getLogoAssetUrl } from '../../lib/pdfExport';

export interface CertificateData {
  candidateName: string;
  targetGoal: string;
  testTitle: string;
  examName: string;
  score: number;
  totalMarks: number;
  accuracy: number;
  percentile: number;
  allIndiaRank: number;
  totalParticipants: number;
  timeSpentStr: string;
  dateStr: string;
  certificateId: string;
}

interface MeritCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: CertificateData;
}

export const MeritCertificateModal: React.FC<MeritCertificateModalProps> = ({
  isOpen,
  onClose,
  data
}) => {
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  if (!isOpen) return null;

  const percentage = Math.round((data.score / (data.totalMarks || 100)) * 100);

  // Determine Medal Tier
  let medalTier: 'gold' | 'silver' | 'bronze' | 'aspirant' = 'aspirant';
  let medalTitle = 'Aspirant Merit Badge';
  let medalColor = 'from-emerald-500 to-teal-600';
  let medalBorder = 'border-emerald-500/40';
  let medalIcon = '🎖️';

  if (percentage >= 75 || data.percentile >= 85) {
    medalTier = 'gold';
    medalTitle = 'Gold Medal of Excellence';
    medalColor = 'from-amber-400 via-yellow-500 to-amber-600';
    medalBorder = 'border-amber-400/60 shadow-amber-500/20';
    medalIcon = '🏆';
  } else if (percentage >= 60 || data.percentile >= 70) {
    medalTier = 'silver';
    medalTitle = 'Silver Medal of Distinction';
    medalColor = 'from-slate-300 via-slate-400 to-slate-500';
    medalBorder = 'border-slate-300/60 shadow-slate-400/20';
    medalIcon = '🥈';
  } else if (percentage >= 45) {
    medalTier = 'bronze';
    medalTitle = 'Bronze Scholar Medal';
    medalColor = 'from-orange-400 via-amber-600 to-yellow-700';
    medalBorder = 'border-orange-400/60 shadow-orange-500/20';
    medalIcon = '🥉';
  }

  // Draw high-res certificate on canvas for download
  const generateCertificateImage = (): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Background Gradient (Luxury Dark Blue / Gold Theme)
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 1500);
    bgGrad.addColorStop(0, '#090D16');
    bgGrad.addColorStop(0.5, '#0F172A');
    bgGrad.addColorStop(1, '#050811');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 1500);

    // Subtle Grid / Accent Glow
    const glowGrad = ctx.createRadialGradient(600, 450, 50, 600, 450, 600);
    glowGrad.addColorStop(0, 'rgba(79, 70, 229, 0.18)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, 1200, 1500);

    // Outer Gold Border
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 14;
    ctx.strokeRect(40, 40, 1120, 1420);

    // Inner Delicate Gold Border
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.strokeRect(60, 60, 1080, 1380);

    // Corner Ornaments
    const drawCorner = (x: number, y: number, angle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 40);
      ctx.lineTo(0, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();
      ctx.restore();
    };
    drawCorner(80, 80, 0);
    drawCorner(1120, 80, Math.PI / 2);
    drawCorner(1120, 1420, Math.PI);
    drawCorner(80, 1420, -Math.PI / 2);

    // Brand Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4F93DB';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('EXAMLYN BY SUMIOTECH', 600, 140);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('NATIONAL ASSESSMENT & MERIT COUNCIL • INDIA', 600, 175);

    // Certificate Title
    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('CERTIFICATE OF MERIT', 600, 260);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('This official credential is awarded with distinction to', 600, 310);

    // Candidate Name
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(data.candidateName || 'Candidate', 600, 385);

    // Underline
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(350, 415);
    ctx.lineTo(850, 415);
    ctx.stroke();

    // Examination & Target Goal Text
    ctx.fillStyle = '#94A3B8';
    ctx.font = '20px sans-serif';
    ctx.fillText('for exceptional performance in the official CBT simulation for', 600, 465);

    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(data.examName || data.targetGoal || 'Government Examination', 600, 515);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '20px sans-serif';
    ctx.fillText(data.testTitle, 600, 555);

    // Medal Award Badge Box
    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.strokeStyle = medalTier === 'gold' ? '#F59E0B' : medalTier === 'silver' ? '#94A3B8' : '#D97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(250, 610, 700, 130, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F6F8FB';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText(`${medalIcon} ${medalTitle.toUpperCase()}`, 600, 670);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(`Target Goal: ${data.targetGoal || 'All-India Competitive Exam'}`, 600, 710);

    // Scoreboard 4-Column Grid Box
    const metrics = [
      { label: 'SCORE SECURED', val: `${data.score} / ${data.totalMarks}`, sub: `(${percentage}%)` },
      { label: 'ALL-INDIA RANK', val: `AIR #${data.allIndiaRank}`, sub: `of ${data.totalParticipants} Candidates` },
      { label: 'ACCURACY', val: `${data.accuracy}%`, sub: `Time: ${data.timeSpentStr || 'Recorded'}` },
      { label: 'PERCENTILE', val: `${data.percentile}%ile`, sub: 'National Stand' }
    ];

    const boxY = 780;
    const colWidth = 245;
    metrics.forEach((m, idx) => {
      const colX = 110 + idx * 250;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(colX, boxY, colWidth, 140, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(m.label, colX + colWidth / 2, boxY + 35);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(m.val, colX + colWidth / 2, boxY + 75);

      ctx.fillStyle = '#34D399';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(m.sub, colX + colWidth / 2, boxY + 110);
    });

    // Verification & Security Seal Section
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.beginPath();
    ctx.roundRect(110, 960, 980, 240, 20);
    ctx.fill();

    // Golden Official Seal Circle
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(240, 1080, 70, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('EXAMLYN VERIFIED', 240, 1070);
    ctx.fillText('COUNCIL SEAL', 240, 1090);

    // Certificate metadata text
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F6F8FB';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('AUTHENTICATED PERFORMANCE CREDENTIAL', 350, 1020);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '16px sans-serif';
    ctx.fillText(`• Credential ID: ${data.certificateId}`, 350, 1060);
    ctx.fillText(`• Verification Date: ${data.dateStr}`, 350, 1095);
    ctx.fillText(`• Evaluation Algorithm: AI Anti-Cheat & Negative Marking Standard v2.4`, 350, 1130);
    ctx.fillText(`• Public Authenticity URL: https://www.examlyn.in/verify/${data.certificateId}`, 350, 1165);

    // Signatures & Footer
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;

    // Controller Sign
    ctx.beginPath();
    ctx.moveTo(250, 1330);
    ctx.lineTo(480, 1330);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'italic bold 22px Georgia, serif';
    ctx.fillText('K. S. Verma', 365, 1315);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Controller of Examination', 365, 1355);

    // Academic Director Sign
    ctx.beginPath();
    ctx.moveTo(720, 1330);
    ctx.lineTo(950, 1330);
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'italic bold 22px Georgia, serif';
    ctx.fillText('Dr. S. Kumar', 835, 1315);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Director Academic Council', 835, 1355);

    // Bottom Branding
    ctx.fillStyle = '#64748B';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('Issued by Examlyn (www.examlyn.in) • Empowering 100,000+ Aspirants Nationwide', 600, 1420);

    return canvas.toDataURL('image/png');
  };

  const handleDownload = () => {
    triggerHaptic('medium');
    setIsGenerating(true);
    try {
      const isNativeApk = typeof window !== 'undefined' && Boolean((window as any).Capacitor?.isNativePlatform?.());
      const logoUri = getLogoAssetUrl();
      const safeName = String(data.candidateName || 'Candidate').replace(/[<>]/g, '');
      const safeTest = String(data.testTitle || 'Assessment').replace(/[<>]/g, '');
      const safeExam = String(data.examName || data.targetGoal || 'Competitive Examination').replace(/[<>]/g, '');
      const safeCertId = String(data.certificateId || '').replace(/[<>]/g, '');
      const safeDate = String(data.dateStr || '').replace(/[<>]/g, '');
      const certHtml = `
        <div style="border:6px double #0B5CAD;border-radius:16px;padding:34px;background:linear-gradient(160deg,#F8FBFF 0%,#ffffff 55%,#F0F6FC 100%);text-align:center;font-family:Inter,Arial,sans-serif;color:#0f172a;">
          <img src="${logoUri}" alt="Examlyn" style="width:52px;height:52px;border-radius:12px;margin:0 auto 8px;display:block;object-fit:cover;" />
          <div style="font-size:18px;font-weight:900;color:#041D3D;letter-spacing:1.2px;">EXAMLYN</div>
          <div style="font-size:10px;font-weight:800;letter-spacing:2px;color:#0B5CAD;margin-bottom:4px;">www.examlyn.in • By SumioTech</div>
          <div style="font-size:11px;font-weight:700;letter-spacing:2px;color:#475569;text-transform:uppercase;">National Assessment &amp; Merit Certificate</div>
          <h1 style="margin:14px 0 6px;font-size:34px;font-weight:900;color:#041D3D;letter-spacing:1px;">CERTIFICATE OF MERIT</h1>
          <p style="font-size:13px;color:#475569;margin:0 0 18px;">This official credential is awarded with distinction to</p>
          <div style="display:inline-block;font-size:32px;font-weight:900;color:#041D3D;border-bottom:3px solid #D97706;padding:0 28px 6px;margin-bottom:16px;">${safeName}</div>
          <p style="font-size:13px;color:#475569;margin:0 0 8px;">for outstanding performance in</p>
          <div style="font-size:19px;font-weight:800;color:#0B5CAD;margin-bottom:4px;">${safeExam}</div>
          <div style="font-size:13.5px;font-weight:600;color:#334155;margin-bottom:20px;">${safeTest}</div>
          <div style="display:inline-block;padding:10px 26px;border-radius:999px;background:#041D3D;color:#ffffff;font-size:14px;font-weight:800;letter-spacing:0.6px;margin-bottom:22px;">${medalTitle.toUpperCase()}</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:22px;">
            <div style="padding:12px;border:1.5px solid #cbd5e1;border-radius:10px;background:#ffffff;"><div style="font-size:10px;color:#64748b;font-weight:800;">SCORE</div><div style="font-size:18px;font-weight:900;color:#059669;margin-top:4px;">${data.score}/${data.totalMarks}</div><div style="font-size:11px;color:#64748b;">${percentage}%</div></div>
            <div style="padding:12px;border:1.5px solid #cbd5e1;border-radius:10px;background:#ffffff;"><div style="font-size:10px;color:#64748b;font-weight:800;">AIR RANK</div><div style="font-size:18px;font-weight:900;color:#D97706;margin-top:4px;">#${data.allIndiaRank}</div><div style="font-size:11px;color:#64748b;">of ${data.totalParticipants}</div></div>
            <div style="padding:12px;border:1.5px solid #cbd5e1;border-radius:10px;background:#ffffff;"><div style="font-size:10px;color:#64748b;font-weight:800;">ACCURACY</div><div style="font-size:18px;font-weight:900;color:#0B5CAD;margin-top:4px;">${data.accuracy}%</div><div style="font-size:11px;color:#64748b;">${String(data.timeSpentStr || 'Recorded').replace(/[<>]/g, '')}</div></div>
            <div style="padding:12px;border:1.5px solid #cbd5e1;border-radius:10px;background:#ffffff;"><div style="font-size:10px;color:#64748b;font-weight:800;">PERCENTILE</div><div style="font-size:18px;font-weight:900;color:#041D3D;margin-top:4px;">${data.percentile}%ile</div><div style="font-size:11px;color:#64748b;">National</div></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:18px;border-top:1.5px dashed #cbd5e1;font-size:11px;color:#475569;text-align:left;">
            <div><strong>Credential ID:</strong> ${safeCertId}<br/><strong>Issued Date:</strong> ${safeDate}</div>
            <div style="text-align:right;"><strong>Examlyn Academic Council</strong><br/>Developed by SumioTech · www.examlyn.in</div>
          </div>
        </div>
      `;

      // Use native Android PrintManager PDF saver inside APK (and A4 Save-as-PDF on Desktop)
      printDocument(certHtml, `Examlyn-Certificate-${safeName}`);

      // Also download crisp PNG on desktop browsers for instant WhatsApp/status sharing
      if (!isNativeApk) {
        try {
          const dataUrl = generateCertificateImage();
          if (dataUrl) {
            const link = document.createElement('a');
            link.download = `Examlyn-Merit-Certificate-${(data.candidateName || 'Student').replace(/\s+/g, '-')}.png`;
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            link.remove();
          }
        } catch {}
      }
      triggerConfetti();
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleWhatsAppShare = () => {
    triggerHaptic('success');
    const shareText = `🎯 I scored *${data.score}/${data.totalMarks}* (Rank #${data.allIndiaRank} of ${data.totalParticipants}) in *${data.testTitle}* on Examlyn! 🏆 I won the *${medalTitle}*!\n\nCan you beat my All-India Rank? Attempt official free mock tests here:\n👉 https://www.examlyn.in/user/tests`;
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const handleCopyLink = () => {
    triggerHaptic('light');
    const shareText = `🎯 I scored ${data.score}/${data.totalMarks} (Rank #${data.allIndiaRank}) in ${data.testTitle} on Examlyn! 🏆 Check my merit certificate on https://www.examlyn.in`;
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return createPortal(
    <div 
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fade-in"
      onClick={onClose}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden relative space-y-5 my-auto text-slate-900 dark:text-white p-5 sm:p-7"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close certificate"
          className="absolute top-4 right-4 p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors z-20 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* ── CERTIFICATE PREVIEW CARD (Clean Ivory Academic Credential) ── */}
        <div className="relative rounded-2xl border-4 border-double border-brand-700/70 bg-gradient-to-br from-[#FAFBFD] via-white to-[#F0F6FC] p-5 sm:p-7 shadow-inner space-y-4 text-slate-900">
          
          {/* Subtle Watermark Crest Background */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none">
            <Trophy className="w-80 h-80 text-brand-700" />
          </div>

          {/* Top Brand Header */}
          <div className="text-center space-y-1 relative z-10 border-b border-slate-200 pb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-[10px] font-bold tracking-wider uppercase">
              <Sparkles className="w-3 h-3 text-amber-600" /> Official Merit Credential
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-brand-900 tracking-wide font-serif">
              EXAMLYN BY SUMIOTECH
            </h2>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
              National Assessment &amp; Merit Council • India
            </p>
          </div>

          {/* Certificate Body */}
          <div className="text-center space-y-2 relative z-10 pt-1">
            <p className="text-xs text-slate-600 italic font-serif">
              This is to proudly certify that
            </p>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-wide border-b-2 border-amber-500 inline-block px-4 pb-1">
              {data.candidateName || 'Candidate'}
            </h3>
            <p className="text-xs text-slate-600 pt-1">
              has demonstrated outstanding performance in
            </p>
            <div className="inline-block px-3 py-1 rounded-lg bg-brand-50 border border-brand-200 text-xs font-bold text-brand-800">
              {data.examName || data.targetGoal} — {data.testTitle}
            </div>
          </div>

          {/* Medal Tier Banner */}
          <div className={`relative z-10 p-3 rounded-xl bg-gradient-to-r ${medalColor} text-slate-950 font-bold flex items-center justify-center gap-2 shadow-xs border ${medalBorder}`}>
            <span className="text-2xl">{medalIcon}</span>
            <div className="text-center">
              <div className="text-xs sm:text-sm uppercase tracking-wider">{medalTitle}</div>
              <div className="text-[10px] opacity-85 font-bold">Target Goal: {data.targetGoal || 'Competitive Examination'}</div>
            </div>
          </div>

          {/* 4-Stat Scoreboard Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 relative z-10 pt-1">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">Score</span>
              <span className="text-sm sm:text-base font-bold text-slate-900">{data.score} / {data.totalMarks}</span>
              <span className="text-[9px] text-emerald-700 block font-semibold">({percentage}%)</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">All-India Rank</span>
              <span className="text-sm sm:text-base font-bold text-amber-700">AIR #{data.allIndiaRank}</span>
              <span className="text-[9px] text-slate-500 block font-semibold">of {data.totalParticipants}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">Accuracy &amp; Time</span>
              <span className="text-sm sm:text-base font-bold text-emerald-700">{data.accuracy}%</span>
              <span className="text-[9px] text-slate-500 block font-semibold">{data.timeSpentStr || 'Recorded'}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
              <span className="text-[9px] text-slate-500 font-bold block uppercase">Percentile</span>
              <span className="text-sm sm:text-base font-bold text-brand-700">{data.percentile}%ile</span>
              <span className="text-[9px] text-slate-500 block font-semibold">National Stand</span>
            </div>
          </div>

          {/* Footer Seals & Verification */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-600 relative z-10">
            <div className="flex items-center gap-1.5 text-brand-800 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Credential ID: {data.certificateId}</span>
            </div>
            <span className="font-semibold">{data.dateStr}</span>
          </div>

        </div>

        {/* ── ACTION BUTTONS: DOWNLOAD & SHARE ── */}
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={handleDownload}
              disabled={isGenerating}
              className="px-5 py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isGenerating ? 'Preparing...' : 'Download Certificate (PDF / PNG)'}</span>
            </button>

            <button
              onClick={handleWhatsAppShare}
              className="px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Share on WhatsApp</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              onClick={handleCopyLink}
              className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Achievement Copied!' : 'Copy Achievement Link'}</span>
            </button>

            <button
              onClick={onClose}
              className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold transition-colors cursor-pointer"
            >
              Back to Scorecard
            </button>
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
};
