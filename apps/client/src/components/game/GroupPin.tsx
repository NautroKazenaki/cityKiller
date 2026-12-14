import type { CSSProperties } from 'react';
import type { CitizenGroup } from '@citykiller/shared';
import { groupArt } from '@/design/groupArt';

/** Эмалевый значок группы. Без файла ничего не рисует — подпись группы остаётся рядом. */
export function GroupPin({
  group,
  size = 16,
  style
}: {
  group: CitizenGroup;
  size?: number;
  style?: CSSProperties;
}) {
  const src = groupArt(group);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        flexShrink: 0,
        filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.45))',
        ...style
      }}
    />
  );
}
