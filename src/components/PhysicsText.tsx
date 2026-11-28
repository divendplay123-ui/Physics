import { Fragment } from 'react';

interface PhysicsTextProps {
  text: string;
}

/**
 * Renders physics prose with clean typographic subscripts (e.g. i_Б, E_x, I_нас, λ_max, U_з)
 * using safe React <sub> elements without raw HTML injection.
 */
export function PhysicsText({ text }: PhysicsTextProps) {
  // Match tokens like E_x, i_Б, I_нас, A_(m+1), λ_max, n_п, k_B, U_з
  const pattern = /([A-Za-zА-Яа-яЁёλνμωερσΔΦΨψτθφ])_(\([^)]+\)|[A-Za-zА-Яа-яЁё0-9∞]+)/g;

  const parts: Array<{ type: 'text'; value: string } | { type: 'sub'; base: string; sub: string }> =
    [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const rawSub = match[2];
    const cleanSub = rawSub.startsWith('(') && rawSub.endsWith(')') ? rawSub.slice(1, -1) : rawSub;
    parts.push({ type: 'sub', base: match[1], sub: cleanSub });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ type: 'text', value: text.slice(lastIndex) });
  }

  if (parts.length === 1 && parts[0].type === 'text') {
    return <>{text}</>;
  }

  return (
    <>
      {parts.map((part, idx) =>
        part.type === 'text' ? (
          <Fragment key={idx}>{part.value}</Fragment>
        ) : (
          <Fragment key={idx}>
            {part.base}
            <sub className="text-[0.72em] leading-none">{part.sub}</sub>
          </Fragment>
        )
      )}
    </>
  );
}
