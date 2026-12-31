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

const ALLOWED_TAGS = new Set([
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'P', 'BR', 'HR',
  'UL', 'OL', 'LI',
  'STRONG', 'B', 'EM', 'I', 'U', 'S', 'SUB', 'SUP',
  'CODE', 'PRE', 'BLOCKQUOTE',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
  'A', 'DIV', 'SPAN'
]);

const ALLOWED_ATTRS = new Set(['class', 'href', 'title', 'target', 'rel', 'colspan', 'rowspan']);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeMarkdownHtml(dirtyHtml: string): string {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return escapeHtml(dirtyHtml);
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(dirtyHtml, 'text/html');

  const cleanNode = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element;
        if (!ALLOWED_TAGS.has(el.tagName)) {
          el.remove();
          continue;
        }
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (!ALLOWED_ATTRS.has(name)) {
            el.removeAttribute(attr.name);
            continue;
          }
          if (name === 'href') {
            const href = attr.value.trim().toLowerCase();
            if (!(href.startsWith('https://') || href.startsWith('http://') || href.startsWith('/') || href.startsWith('#'))) {
              el.removeAttribute('href');
            } else if (el.tagName === 'A') {
              el.setAttribute('rel', 'noopener noreferrer');
            }
          }
        }
        cleanNode(el);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
      }
    }
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

/**
 * Renders full markdown with sanitized HTML, KaTeX equations, callouts, tables and lists
 */
function renderMarkdownWithKaTeX(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';

  // Tokenize KaTeX Math BEFORE markdown parsing so LaTeX is never mangled
  const tokens: Array<{ type: 'display' | 'inline'; math: string }> = [];

  let text = rawText
    .replace(/>\s*\[!TIP\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = escapeHtml(String(body).replace(/^>\s?/gm, '').trim());
      return `\n<div class="callout-box callout-tip my-3 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200"><div class="font-bold text-xs text-emerald-700 dark:text-emerald-400 mb-1">Exam Tip</div><div class="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    })
    .replace(/>\s*\[!NOTE\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = escapeHtml(String(body).replace(/^>\s?/gm, '').trim());
      return `\n<div class="callout-box callout-note my-3 p-3.5 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-500/40 text-brand-900 dark:text-brand-200"><div class="font-bold text-xs text-brand-700 dark:text-brand-400 mb-1">Note</div><div class="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    })
    .replace(/>\s*\[!IMPORTANT\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = escapeHtml(String(body).replace(/^>\s?/gm, '').trim());
      return `\n<div class="callout-box callout-important my-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200"><div class="font-bold text-xs text-amber-700 dark:text-amber-400 mb-1">Important</div><div class="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    })
    .replace(/>\s*\[!WARNING\]\s*\n((?:>.*\n?)*)/gi, (_, body) => {
      const cleaned = escapeHtml(String(body).replace(/^>\s?/gm, '').trim());
      return `\n<div class="callout-box callout-warning my-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-200"><div class="font-bold text-xs text-rose-700 dark:text-rose-400 mb-1">Caution</div><div class="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">${cleaned}</div></div>\n`;
    });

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
  text = text.replace(/\$([^$\n]+?)\$/g, (_, g1) => {
    tokens.push({ type: 'inline', math: g1 });
    return `KATEXINLINETOKEN${tokens.length - 1}END`;
  });
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_, g1) => {
    tokens.push({ type: 'inline', math: g1 });
    return `KATEXINLINETOKEN${tokens.length - 1}END`;
  });

  // 3. Parse Markdown via marked & sanitize untrusted HTML strictly BEFORE injecting KaTeX
  const parsed = marked.parse(text, { breaks: true, gfm: true }) as string;
  let html = sanitizeMarkdownHtml(parsed);

  // 4. Detokenize KaTeX (trusted KaTeX output)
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
      return escapeHtml(item.math);
    }
  });

  return html;
}

/**
 * KaTeX Math & Markdown Typesetting Component
 * - Hook-safe (all hooks run unconditionally on every render)
 * - XSS-safe (sanitizes Markdown HTML before rendering)
 * - Light & dark mode adaptive
 */
export const MathRenderer: React.FC<MathRendererProps> = ({
  text,
  className = '',
  inline = false,
  style,
  renderMarkdown = false,
}) => {
  const safeText = typeof text === 'string' ? text : '';
  const hasMath = Boolean(safeText && !renderMarkdown && MATH_HEURISTIC_REGEX.test(safeText));

  const markdownHtml = useMemo(() => {
    if (!renderMarkdown || !safeText) return '';
    return renderMarkdownWithKaTeX(safeText);
  }, [renderMarkdown, safeText]);

  const renderedElements = useMemo(() => {
    if (!hasMath || !safeText) return null;

    const tokenRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\\$|[^$])+?\$|\\\([\s\S]+?\\\)|\\[a-zA-Z]+|\^|_|\{|\})/g;

    const trimmed = safeText.trim();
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
        return <span>{safeText}</span>;
      }
    }

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let tokenKey = 0;

    while ((match = tokenRegex.exec(safeText)) !== null) {
      if (match.index > lastIndex) {
        const plainText = safeText.substring(lastIndex, match.index);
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

    if (lastIndex < safeText.length) {
      parts.push(<span key={`text-${tokenKey++}`}>{safeText.substring(lastIndex)}</span>);
    }

    return parts;
  }, [hasMath, safeText, inline]);

  if (!safeText) {
    return null;
  }

  if (renderMarkdown) {
    return (
      <div
        className={`rich-markdown-stream text-slate-700 dark:text-slate-200 text-xs sm:text-sm leading-relaxed ${className}`}
        style={style}
        dangerouslySetInnerHTML={{ __html: markdownHtml }}
      />
    );
  }

  if (!hasMath) {
    return <span className={className} style={style}>{safeText}</span>;
  }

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
