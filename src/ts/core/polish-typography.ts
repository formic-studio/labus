export const shortPolishWord =
  /(?<![\p{L}\p{M}\p{N}_/@-])[aiouwz][ \t\n\r\f\u00a0]+(?=[\p{Ps}\p{Pi}"'„“]*[\p{L}\p{N}])/giu;
export const noBreakSpace = '\u00a0';

export function bindPolishWords(text: string): string {
  return text.replace(shortPolishWord, (match) => `${match.charAt(0)}${noBreakSpace}`);
}
