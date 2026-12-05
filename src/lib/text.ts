import { claudeCharsPerToken } from "../data/models.ts";

export type TextCounts = {
  characters: number;
  charactersNoSpaces: number;
  utf8Bytes: number;
  words: number;
  sentences: number;
  estimateCharsOver4: number;
  estimateClaude: number;
};

export function countText(text: string): TextCounts {
  const characters = [...text].length;
  const charactersNoSpaces = [...text].filter((char) => !/\s/u.test(char)).length;
  const utf8Bytes = new TextEncoder().encode(text).length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const sentences = text.split(/[.!?]+/).filter((part) => part.trim()).length;
  return {
    characters,
    charactersNoSpaces,
    utf8Bytes,
    words,
    sentences,
    estimateCharsOver4: characters === 0 ? 0 : Math.ceil(characters / 4),
    estimateClaude: characters === 0 ? 0 : Math.ceil(characters / claudeCharsPerToken),
  };
}

export function keywordStats(text: string, keyword: string): { occurrences: number; words: number } {
  const needle = keyword.trim();
  if (!needle) return { occurrences: 0, words: countText(text).words };
  const source = text.toLowerCase();
  const target = needle.toLowerCase();
  let occurrences = 0;
  let from = 0;
  while (from <= source.length) {
    const found = source.indexOf(target, from);
    if (found === -1) break;
    occurrences += 1;
    from = found + target.length;
  }
  return { occurrences, words: countText(text).words };
}
