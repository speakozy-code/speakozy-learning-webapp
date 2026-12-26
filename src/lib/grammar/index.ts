import { GRAMMAR } from '../lessons.ts';
import type { GrammarTopic } from './types.ts';

export type { GrammarTopic } from './types.ts';
export { GRAMMAR };
// Topics edited in the admin lesson editor replace the built-in ones for that session.
let OVERRIDES: Record<string, GrammarTopic[]> = {};
export function setGrammarOverrides(notes: { sessionId: string; order: number; kind?: string; title: string; rule: string; detail?: string; examples: string[]; mistakes?: [string, string][] }[] = []) {
  const out: Record<string, GrammarTopic[]> = {};
  for (const n of [...notes].filter((x) => x.kind === 'topic').sort((a, b) => a.order - b.order)) {
    (out[n.sessionId] ||= []).push({ title: n.title, formula: n.rule || '', ar: n.detail || '', examples: n.examples || [], mistakes: n.mistakes || [] });
  }
  OVERRIDES = out;
}
export const hasGrammarOverride = (sessionId: string) => !!OVERRIDES[sessionId];
/** The built-in topics, ignoring any admin edits (used to start editing). */
export const builtInGrammar = (sessionId: string): GrammarTopic[] => GRAMMAR[sessionId] || [];
export const grammarFor = (sessionId: string): GrammarTopic[] => OVERRIDES[sessionId] || GRAMMAR[sessionId] || [];
