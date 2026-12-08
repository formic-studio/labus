import desktopMark from '../../assets/about/question-corner-desktop.svg?raw';
import mobileMarks from '../../assets/about/question-corners-mobile.svg?raw';

const START = 0.7;
const END = 0.4;
const PROGRESS = '--about-question-progress';

function createMark(position: 'desktop' | 'top' | 'bottom', svg: string): HTMLElement {
  const mark = document.createElement('span');
  mark.className = 'about-question-mark';
  mark.dataset.aboutQuestionMark = position;
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = svg;

  for (const part of mark.querySelectorAll(
    `[data-question-edge]:not([data-question-edge="${position}"])`,
  )) {
    part.remove();
  }
  return mark;
}

export function mount(element: Element, signal: AbortSignal): () => void {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const marks = [
    createMark('desktop', desktopMark),
    createMark('top', mobileMarks),
    createMark('bottom', mobileMarks),
  ];
  let frame: number | undefined;

  function paint(): void {
    frame = undefined;
    const viewport = document.documentElement.clientHeight;
    if (!viewport) return;

    for (const mark of marks) {
      const { top, height } = mark.getBoundingClientRect();
      if (!height) continue;

      const center = (top + height / 2) / viewport;
      const progress = Math.max(0, Math.min(1, (START - center) / (START - END)));
      const value = progress.toFixed(4);
      if (mark.style.getPropertyValue(PROGRESS) !== value) {
        mark.style.setProperty(PROGRESS, value);
      }
    }
  }

  function schedule(): void {
    if (motion.matches) frame ??= window.requestAnimationFrame(paint);
  }

  function clear(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    element.removeAttribute('data-about-question-motion');
    for (const mark of marks) {
      mark.style.removeProperty(PROGRESS);
      mark.remove();
    }
  }

  function syncMotion(): void {
    if (!motion.matches) {
      clear();
      return;
    }

    element.append(...marks);
    element.setAttribute('data-about-question-motion', '');
    paint();
  }

  motion.addEventListener('change', syncMotion, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  syncMotion();
  return clear;
}
