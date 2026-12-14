import { useEffect, useRef } from 'react';
import type { GameView } from '@citykiller/shared';
import { installAudioUnlock, play, setAmbience } from '@/lib/sound';

/**
 * Звук партии по событиям состояния: атмосфера по фазе, телефон после убийства,
 * машина и сирена при переездах, шелест при смене фазы, штамп в финале.
 * Звуки реагируют только на изменения — при входе в партию ничего не играет.
 */
export function useGameAudio(view: GameView | null) {
  const prev = useRef<GameView | null>(null);

  useEffect(() => {
    installAudioUnlock();
    return () => setAmbience(null);
  }, []);

  useEffect(() => {
    if (!view) return;
    setAmbience(view.phase === 'finished' ? null : view.phase === 'night' ? 'night' : 'day');

    const before = prev.current;
    prev.current = view;
    if (!before || before.id !== view.id) return;

    if (view.phase === 'finished' && before.phase !== 'finished') {
      play('stamp');
      return;
    }
    if (view.victims.length > before.victims.length) {
      play('phone');
    }
    const car = view.detective;
    const carBefore = before.detective;
    if (car && carBefore && (car.x !== carBefore.x || car.y !== carBefore.y)) {
      // машина на место преступления выезжает с сиреной, по своим делам — тихо
      play(view.phase === 'relocation' ? 'siren' : 'car');
    } else if (car && !carBefore) {
      play('car');
    }
    if (view.phase !== before.phase && view.victims.length === before.victims.length) {
      play('paper');
    }
  }, [view]);
}
