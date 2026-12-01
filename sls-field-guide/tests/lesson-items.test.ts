import { describe, expect, it } from 'vitest';
import { lessonItems } from '../src/screens/learn/lesson';
import type { Item } from '../src/lib/types';

const tf = (n: number, difficulty: 1 | 2 | 3, contrasts?: string[]): Item => ({
  id: `a--${n}`, concept: 'a', type: 'tf', difficulty, prompt: `Statement ${n}`, answer: true, why: 'Because.', ...(contrasts ? { contrasts } : {}),
});
const recall: Item = { id: 'a--4', concept: 'a', type: 'recall', difficulty: 2, prompt: 'Explain.', answer: 'An answer.', points: ['one', 'two'] };

describe('lessonItems', () => {
  it('leaves out a question that contrasts the concept with another one', () => {
    const contrast = tf(1, 1, ['b']);
    const { first, check } = lessonItems([contrast, tf(2, 2), tf(3, 3), recall]);
    expect(first?.id).toBe('a--2');
    expect(check.map((i) => i.id)).toEqual(['a--3', 'a--4']);
  });

  it('uses the contrast question only when there is nothing else', () => {
    const only = tf(1, 1, ['b']);
    expect(lessonItems([only]).first).toBe(only);
  });
});
