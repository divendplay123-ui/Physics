import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  display?: boolean;
  className?: string;
}

export function MathFormula({ latex, display = true, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return null;
    }
  }, [latex, display]);

  if (!html) {
    return (
      <code className={`font-mono text-sm text-slate-800 dark:text-slate-200 ${className}`}>
        {latex}
      </code>
    );
  }

  if (display) {
    return (
      <div
        className={`overflow-x-auto text-slate-900 dark:text-slate-100 ${className}`}
        // Safe: katex.renderToString with trust: false renders static pre-authored math markup
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`text-slate-900 dark:text-slate-100 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
