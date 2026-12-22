import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/** Открытые окна по порядку: клавиши получает только верхнее (справка F1 ложится поверх допроса) */
const opened: object[] = [];

/** Открыто ли окно: горячие клавиши экрана в это время молчат */
export function isDialogOpen(): boolean {
  return opened.length > 0;
}

/**
 * Клавиатура в модальном окне: Tab ходит только внутри, Esc закрывает, а после
 * закрытия фокус возвращается туда, где был. Фокус ставим на само окно, а не на
 * первую кнопку: иначе случайный Enter отправил бы необратимый ответ.
 */
export function useDialog<T extends HTMLElement>(open: boolean, onClose?: () => void) {
  const ref = useRef<T | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const self = {};
    opened.push(self);
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      const box = ref.current;
      if (!box || opened[opened.length - 1] !== self) return;
      if (e.key === 'Escape' && close.current) {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null);
      if (items.length === 0) return;
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : at === items.length - 1 ? 0 : at + 1;
      e.preventDefault();
      items[next].focus();
    };
    // раньше общих горячих клавиш экрана: пока окно открыто, Esc принадлежит ему
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true });
      opened.splice(opened.indexOf(self), 1);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [open]);

  return ref;
}
