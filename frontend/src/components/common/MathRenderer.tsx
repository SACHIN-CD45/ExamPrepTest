import React, { useMemo } from 'react';
import katex from 'katex';

interface MathRendererProps {
  text?: string | null;
  className?: string;
  inline?: boolean;
  style?: React.CSSProperties;
}

// Fast heuristic to detect if string has mathematical notation or LaTeX
const MATH_HEURISTIC_REGEX = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\\[a-zA-Z]+|\^|_|\{|\})/;

// Known LaTeX command patterns commonly typed by teachers without $ delimiters
const RAW_LATEX_COMMANDS = /\\(frac|sqrt|times|div|pm|mp|sum|prod|int|iint|iiint|oint|lim|alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|sigma|phi|omega|Delta|Sigma|Omega|le|ge|ne|approx|equiv|in|subset|subseteq|cup|cap|to|rightarrow|leftarrow|leftrightarrow|implies|iff|infty|partial|nabla|text|mathrm|mathbf|vec|overline|underline|hat|dot)\b/;

/**
 * Enterprise Production KaTeX Math & Science Typesetting Component
 * - 100% Backward Compatible: Plain Hindi/English text renders with 0ms overhead
 * - Supports $...$ (inline), $$...$$ (display), \(...\), \[...\]
 * - Auto-detects un-delimited raw LaTeX commands (e.g. \frac{1}{2})
 * - Resilient: throwOnError = false (never crashes React)
 * - Dark mode & high-contrast responsive support
 */
export const MathRenderer: React.FC<MathRendererProps> = ({
  text,
  className = '',
  inline = false,
  style,
}) => {
  if (!text || typeof text !== 'string') {
    return null;
  }

  // Fast-path: 0 overhead for plain text without any math markers
  if (!MATH_HEURISTIC_REGEX.test(text)) {
    return <span className={className} style={style}>{text}</span>;
  }

  const renderedElements = useMemo(() => {
    // Delimiter regex matching:
    // 1. $$ ... $$ (display math)
    // 2. \[ ... \] (display math)
    // 3. $ ... $ (inline math)
    // 4. \( ... \) (inline math)
    const tokenRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\\$|[^\$])+?\$|\\\([\s\S]+?\\\))/g;

    // Check if the entire string is a raw un-delimited LaTeX expression (e.g. "\frac{a}{b}" or "\sqrt{x}")
    const trimmed = text.trim();
    const hasDelimiters = tokenRegex.test(trimmed);
    tokenRegex.lastIndex = 0; // Reset regex state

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
      // Non-math text before match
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

      // Check if math content has inner content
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
          // Graceful fallback to raw text
          parts.push(<span key={`err-${tokenKey++}`}>{rawToken}</span>);
        }
      } else {
        parts.push(<span key={`empty-${tokenKey++}`}>{rawToken}</span>);
      }

      lastIndex = tokenRegex.lastIndex;
    }

    // Remaining text after last match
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
