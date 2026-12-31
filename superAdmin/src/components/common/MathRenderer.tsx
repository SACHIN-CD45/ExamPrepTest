import React, { useMemo } from 'react';
import katex from 'katex';

interface MathRendererProps {
  text?: string | null;
  className?: string;
  inline?: boolean;
  style?: React.CSSProperties;
}

const MATH_HEURISTIC_REGEX = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\\[a-zA-Z]+|\^|_|\{|\})/;

const RAW_LATEX_COMMANDS = /\\(frac|sqrt|times|div|pm|mp|sum|prod|int|iint|iiint|oint|lim|alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|sigma|phi|omega|Delta|Sigma|Omega|le|ge|ne|approx|equiv|in|subset|subseteq|cup|cap|to|rightarrow|leftarrow|leftrightarrow|implies|iff|infty|partial|nabla|text|mathrm|mathbf|vec|overline|underline|hat|dot)\b/;

export const MathRenderer: React.FC<MathRendererProps> = ({
  text,
  className = '',
  inline = false,
  style,
}) => {
  const safeText = typeof text === 'string' ? text : '';
  const hasMath = Boolean(safeText && MATH_HEURISTIC_REGEX.test(safeText));

  const renderedElements = useMemo(() => {
    if (!hasMath || !safeText) return null;
    const tokenRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\\$|[^$])+?\$|\\\([\s\S]+?\\\))/g;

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

      try {
        const html = katex.renderToString(mathContent, {
          displayMode: isDisplay && !inline,
          throwOnError: false,
          errorColor: '#ef4444',
          strict: false,
        });

        parts.push(
          <span
            key={`math-${tokenKey++}`}
            className={`katex-rendered ${isDisplay && !inline ? 'block my-2 text-center overflow-x-auto py-1' : 'inline-block align-middle px-0.5'}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        parts.push(<code key={`raw-${tokenKey++}`} className="text-red-500 font-mono text-xs">{rawToken}</code>);
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < safeText.length) {
      parts.push(<span key={`text-end-${tokenKey}`}>{safeText.substring(lastIndex)}</span>);
    }

    return parts;
  }, [hasMath, safeText, inline]);

  if (!safeText) {
    return null;
  }

  if (!hasMath) {
    return <span className={className} style={style}>{safeText}</span>;
  }

  return (
    <span className={`katex-wrapper inline leading-relaxed ${className}`} style={style}>
      {renderedElements}
    </span>
  );
};

export default MathRenderer;
