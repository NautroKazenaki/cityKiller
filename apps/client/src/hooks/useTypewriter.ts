import { useEffect, useState } from 'react';
import { play, playKeyFor } from '@/lib/sound';

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Текст «печатается» на машинке: по символу, со щелчком клавиши и звонком каретки в конце.
 * При prefers-reduced-motion текст появляется сразу и без звука.
 */
export function useTypewriter(
  text: string,
  { cps = 38, sound = true, delayMs = 0, bell = false }: { cps?: number; sound?: boolean; delayMs?: number; bell?: boolean } = {}
): { shown: string; done: boolean } {
  const [count, setCount] = useState(() => (reducedMotion() ? text.length : 0));

  useEffect(() => {
    if (reducedMotion()) {
      setCount(text.length);
      return;
    }
    setCount(0);
    let i = 0;
    let timer: number | undefined;
    const step = () => {
      i++;
      setCount(i);
      if (sound) playKeyFor(text[i - 1] ?? '');
      if (i < text.length) {
        // машинистка не метроном: лёгкий разброс и пауза после знаков препинания
        const ch = text[i - 1];
        const pause = /[.,:;?!—]/.test(ch) ? 140 : 0;
        timer = window.setTimeout(step, 1000 / cps + Math.random() * 30 + pause);
      } else if (bell && sound) {
        play('bell');
      }
    };
    timer = window.setTimeout(step, delayMs);
    return () => window.clearTimeout(timer);
  }, [text, cps, sound, delayMs, bell]);

  return { shown: text.slice(0, count), done: count >= text.length };
}
