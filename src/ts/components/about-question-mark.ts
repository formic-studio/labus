import desktopMark from '../../assets/about/question-corner-desktop.svg?raw';
import mobileMarks from '../../assets/about/question-corners-mobile.svg?raw';

function createMark(position: 'desktop' | 'top' | 'bottom', svg: string) {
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
  const trigger = document.createElement('span');
  trigger.className = 'about-question-mark-trigger';
  mark.append(trigger);
  return { mark, trigger };
}

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (typeof IntersectionObserver !== 'function') return;

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const marks = [
    createMark('desktop', desktopMark),
    createMark('top', mobileMarks),
    createMark('bottom', mobileMarks),
  ];
  let observer: IntersectionObserver | undefined;

  function observeMarks(): void {
    observer?.disconnect();
    if (!motion.matches) return;

    // IntersectionObserver resolves percentage margins against the viewport width.
    const bottomInset = Math.round(document.documentElement.clientHeight * 0.7);
    observer = new IntersectionObserver(
      (entries, source) => {
        if (source !== observer || !motion.matches) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.parentElement?.setAttribute('data-about-question-playing', '');
          source.unobserve(entry.target);
        }
      },
      { rootMargin: `0px 0px -${String(bottomInset)}px 0px` },
    );

    for (const { mark, trigger } of marks) {
      if (!mark.hasAttribute('data-about-question-playing')) observer.observe(trigger);
    }
  }

  function clear(): void {
    observer?.disconnect();
    observer = undefined;
    element.removeAttribute('data-about-question-motion');
    for (const { mark } of marks) {
      mark.removeAttribute('data-about-question-playing');
      mark.remove();
    }
  }

  function syncMotion(): void {
    if (!motion.matches) {
      clear();
      return;
    }

    element.append(...marks.map(({ mark }) => mark));
    element.setAttribute('data-about-question-motion', '');
    observeMarks();
  }

  motion.addEventListener('change', syncMotion, { signal });
  window.addEventListener('resize', observeMarks, { signal });
  syncMotion();
  return clear;
}
