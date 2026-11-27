// TEMPORARY STUB (being replaced): Ask Claude is unavailable.
import type { AiError, AiModule, ChatTurn, TeachBackFeedback } from './contract';
import type { Concept, DeskScenario } from './types';
const off = (): AiError => ({ kind: 'unavailable', message: 'Ask Claude is not available here.' });
export async function reviewTeachBack(_c: Concept, _t: string, _o?: { signal?: AbortSignal }): Promise<TeachBackFeedback> { throw off(); }
export async function reviewDeskAnswer(_s: DeskScenario, _t: string, _o?: { signal?: AbortSignal }): Promise<TeachBackFeedback> { throw off(); }
export async function askAbout(_c: Concept, _t: ChatTurn[], _o?: { signal?: AbortSignal; onText?(text: string): void }): Promise<string> { throw off(); }
export async function freshQuestion(_c: Concept, _o?: { signal?: AbortSignal }): Promise<{ prompt: string; answer: string; points: string[] }> { throw off(); }
export async function suggestConcepts(_n: string, _o?: { signal?: AbortSignal }): Promise<string[]> { throw off(); }
({ reviewTeachBack, reviewDeskAnswer, askAbout, freshQuestion, suggestConcepts }) satisfies AiModule;
