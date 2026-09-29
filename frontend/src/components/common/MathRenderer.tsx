import React, { useMemo } from 'react';
import katex from 'katex';
import { marked } from 'marked';

interface MathRendererProps {
  text?: string | null;
  className?: string;
  inline?: boolean;
  style?: React.CSSProperties;
  renderMarkdown?: boolean;
}

// Fast heuristic to detect if string has mathematical notation or LaTeX
const MATH_HEURISTIC_REGEX = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\\[a-zA-Z]+|\^|_|\{|\})/;

// Known LaTeX command patterns commonly typed by teachers without $ delimiters
const RAW_LATEX_COMMANDS = /\\(frac|sqrt|times|div|pm|mp|sum|prod|int|iint|iiint|oint|lim|alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|sigma|phi|omega|Delta|Sigma|Omega|le|ge|ne|approx|equiv|in|subset|subseteq|cup|cap|to|rightarrow|leftarrow|leftrightarrow|implies|iff|infty|partial|nabla|text|mathrm|mathbf|vec|overline|underline|hat|dot)\b/;

/**
 * Renders full markdown with KaTeX equations, callouts (> [!TIP], > [!NOTE], etc.), tables and lists
 */
function renderMarkdownWithKaTeX(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';

  let text = rawText
    // GitHub-style callouts: [!TIP]
    .replace(/>\s*\[!TIP\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = body.replace(/^>\s?/gm, '').trim();
      return `\n<div class="callout-box callout-tip my-3 p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 shadow-sm"><div class="font-extrabold flex items-center gap-1.5 text-xs text-emerald-400 mb-1">💡 PRO EXAM TIP</div><div class="text-xs text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    })
    // [!NOTE]
    .replace(/>\s*\[!NOTE\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = body.replace(/^>\s?/gm, '').trim();
      return `\n<div class="callout-box callout-note my-3 p-3.5 rounded-2xl bg-indigo-950/40 border border-indigo-500/40 text-indigo-200 shadow-sm"><div class="font-extrabold flex items-center gap-1.5 text-xs text-indigo-400 mb-1">ℹ️ NOTE</div><div class="text-xs text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    })
    // [!IMPORTANT]
    .replace(/>\s*\[!IMPORTANT\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = body.replace(/^>\s?/gm, '').trim();
      return `\n<div class="callout-box callout-important my-3 p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-amber-200 shadow-sm"><div class="font-extrabold flex items-center gap-1.5 text-xs text-amber-400 mb-1">⚠️ CRITICAL EXAM POINT</div><div class="text-xs text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    })
    // [!WARNING]
    .replace(/>\s*\[!WARNING\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = body.replace(/^>\s?/gm, '').trim();
      return `\n<div class="callout-box callout-warning my-3 p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-200 shadow-sm"><div class="font-extrabold flex items-center gap-1.5 text-xs text-rose-400 mb-1">🚨 CAUTION</div><div class="text-xs text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    });

  // Tokenize KaTeX Math
  const tokens: Array<{ type: 'display' | 'inline'; math: string }> = [];

  // 1. Display Math $$...$$ and \[...\]
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, g1) => {
    tokens.push({ type: 'display', math: g1 });
    return `KATEXDISPLAYTOKEN${tokens.length - 1}END`;
  });
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_, g1) => {
    tokens.push({ type: 'display', math: g1 });
    return `KATEXDISPLAYTOKEN${tokens.length - 1}END`;
  });

  // 2. Inline Math $...$ and \(...\)
  text = text.replace(/\$([^\$\n]+?)\$/g, (_, g1) => {
    tokens.push({ type: 'inline', math: g1 });
    return `KATEXINLINETOKEN${tokens.length - 1}END`;
  });
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_, g1) => {
    tokens.push({ type: 'inline', math: g1 });
    return `KATEXINLINETOKEN${tokens.length - 1}END`;
  });

  // 3. Parse Markdown via marked
  let html = marked.parse(text, { breaks: true, gfm: true }) as string;

  // 4. Detokenize KaTeX
  html = html.replace(/KATEX(DISPLAY|INLINE)TOKEN(\d+)END/g, (_, type, idStr) => {
    const item = tokens[parseInt(idStr, 10)];
    if (!item) return '';
    try {
      return katex.renderToString(item.math, {
        displayMode: type === 'DISPLAY',
        throwOnError: false,
        errorColor: '#ef4444',
        strict: false
      });
    } catch {
      return item.math;
    }
  });

  return html;
}

/**
 * Enterprise Production KaTeX Math & Science Typesetting Component
 * - Supports renderMarkdown={true} for full rich markdown messages (headings, lists, tables, callouts)
 * - 100% Backward Compatible: Plain Hindi/English text renders with 0ms overhead
 * - Supports $...$ (inline), $$...$$ (display), \(...\), \[...\]
 * - Auto-detects un-delimited raw LaTeX commands (e.g. \frac{1}{2})
 * - Resilient: throwOnError = false (never crashes React)
 */
export const MathRenderer: React.FC<MathRendererProps> = ({
  text,
  className = '',
  inline = false,
  style,
  renderMarkdown = false,
}) => {
  if (!text || typeof text !== 'string') {
    return null;
  }

  // If Markdown mode requested or detected multi-line markdown structures
  if (renderMarkdown) {
    const html = renderMarkdownWithKaTeX(text);
    return (
      <div
        className={`rich-markdown-stream text-slate-200 text-xs sm:text-sm leading-relaxed ${className}`}
        style={style}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  // Fast-path: 0 overhead for plain text without any math markers
  if (!MATH_HEURISTIC_REGEX.test(text)) {
    return <span className={className} style={style}>{text}</span>;
  }

  const renderedElements = useMemo(() => {
    const tokenRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\\$|[^\$])+?\$|\\\([\s\S]+?\\\)|\\[a-zA-Z]+|\^|_|\{|\})/g;

    const trimmed = text.trim();
    const hasDelimiters = tokenRegex.test(trimmed);
    tokenRegex.lastIndex = 0;

    if (!hasDelimiters && (trimmed.startsWith('\\') || RAW_LATEX_COMMANDS.test(trimmed))) {
      try {
        const html = katex.renderToString(trimmed, {
          displayMode: !inline,
          throwOnError: false,
          errorColor: '#ef4444',
          strict: false,
        });
        return (
          <span
            key="raw-latex"
            className="katex-rendered inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return <span>{text}</span>;
      }
    }

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let tokenKey = 0;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        const plainText = text.substring(lastIndex, match.index);
        parts.push(<span key={`text-${tokenKey++}`}>{plainText}</span>);
      }

      const rawToken = match[0];
      let mathContent = '';
      let isDisplay = false;

      if (rawToken.startsWith('$$') && rawToken.endsWith('$$')) {
        mathContent = rawToken.slice(2, -2).trim();
        isDisplay = true;
      } else if (rawToken.startsWith('\\[') && rawToken.endsWith('\\]')) {
        mathContent = rawToken.slice(2, -2).trim();
        isDisplay = true;
      } else if (rawToken.startsWith('\\(') && rawToken.endsWith('\\)')) {
        mathContent = rawToken.slice(2, -2).trim();
        isDisplay = false;
      } else if (rawToken.startsWith('$') && rawToken.endsWith('$')) {
        mathContent = rawToken.slice(1, -1).trim();
        isDisplay = false;
      }

      if (mathContent) {
        try {
          const html = katex.renderToString(mathContent, {
            displayMode: inline ? false : isDisplay,
            throwOnError: false,
            errorColor: '#ef4444',
            strict: false,
          });

          parts.push(
            <span
              key={`math-${tokenKey++}`}
              className={
                isDisplay && !inline
                  ? 'katex-display-wrapper block my-2 text-center overflow-x-auto max-w-full'
                  : 'katex-inline-wrapper mx-0.5 inline-block align-middle'
              }
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          parts.push(<span key={`err-${tokenKey++}`}>{rawToken}</span>);
        }
      } else {
        parts.push(<span key={`empty-${tokenKey++}`}>{rawToken}</span>);
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(<span key={`text-${tokenKey++}`}>{text.substring(lastIndex)}</span>);
    }

    return parts;
  }, [text, inline]);

  const Tag = inline ? 'span' : 'div';
  return (
    <Tag className={className} style={style}>
      {renderedElements}
    </Tag>
  );
};

export const RichContentRenderer: React.FC<{
  content?: string | null;
  className?: string;
}> = ({ content, className = '' }) => {
  return <MathRenderer text={content} renderMarkdown={true} className={className} />;
};
