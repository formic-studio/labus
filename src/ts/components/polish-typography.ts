import { onBricksNodesAdded } from '../core/bricks-events';
import { noBreakSpace, shortPolishWord } from '../core/polish-typography';

const excluded =
  'br, wbr, code, embed, iframe, img, input, kbd, noscript, object, pre, samp, script, select, style, template, textarea, video, [contenteditable]:not([contenteditable="false"]), [data-benefits-typed], [data-intro-phrase]';

function bindShortWords(nodes: Text[]): void {
  const text = nodes.map((node) => node.data).join('');
  const matches = Array.from(text.matchAll(shortPolishWord));
  if (!matches.length) return;

  let nodeIndex = nodes.length - 1;
  let nodeEnd = text.length;

  // Work backwards so replacements across inline tags keep the original offsets valid.
  for (const match of matches.reverse()) {
    if (match[0].slice(1) === noBreakSpace) continue;

    let end = match.index + match[0].length;
    const start = match.index + 1;

    while (end > start) {
      const node = nodes[nodeIndex];
      if (!node) break;

      const nodeStart = nodeEnd - node.length;
      if (end > nodeStart) {
        const from = Math.max(start, nodeStart);
        node.replaceData(from - nodeStart, end - from, from === start ? noBreakSpace : '');
        end = from;
      }

      if (end <= nodeStart) {
        nodeEnd = nodeStart;
        nodeIndex--;
      } else {
        nodeEnd = nodeStart + node.length;
      }
    }
  }
}

function normalizeText(root: HTMLElement): void {
  const runs: Text[][] = [];
  let run: Text[] = [];

  function endRun(): void {
    if (!run.length) return;
    runs.push(run);
    run = [];
  }

  function visit(parent: HTMLElement): void {
    for (const node of parent.childNodes) {
      if (node instanceof Text) {
        if (node.length) run.push(node);
      } else if (node instanceof Element) {
        if (
          !(node instanceof HTMLElement) ||
          node.matches(excluded) ||
          (node.hasAttribute('lang') && !node.matches(':lang(pl)'))
        ) {
          endRun();
          continue;
        }

        const { display, position, cssFloat, whiteSpace } = getComputedStyle(node);
        if (whiteSpace.startsWith('pre') || whiteSpace.startsWith('break-spaces')) {
          endRun();
          continue;
        }

        const inline =
          (display === 'inline' || display === 'contents') &&
          position !== 'absolute' &&
          position !== 'fixed' &&
          cssFloat === 'none';
        if (!inline) endRun();
        visit(node);
        if (!inline) endRun();
      }
    }
  }

  visit(root);
  endRun();
  runs.forEach(bindShortWords);
}

export function mount(element: Element, signal: AbortSignal): undefined {
  if (!(element instanceof HTMLElement)) return;

  normalizeText(element);
  onBricksNodesAdded(
    element.ownerDocument,
    () => {
      normalizeText(element);
    },
    signal,
  );
}
