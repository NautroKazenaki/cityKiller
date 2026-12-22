import type { QuestionAttribute, QuestionValue } from '../types';

const HEIGHT_WORD: Record<string, string> = { small: 'низкий', medium: 'средний', large: 'высокий' };

/** Вопрос детектива словами — один текст для допроса, журнала и сводки */
export function questionText(attribute: QuestionAttribute, value: QuestionValue): string {
  switch (attribute) {
    case 'sex':
      return `Убийца ${value === 'male' ? 'мужского' : 'женского'} пола?`;
    case 'age':
      return `Убийце ${value} лет?`;
    case 'size':
      return `У убийцы телосложение ${value}?`;
    case 'height':
      return `Убийца ${HEIGHT_WORD[String(value)] ?? value} по росту?`;
  }
}
