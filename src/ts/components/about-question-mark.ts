import desktopMark from '../../assets/about/question-corner-desktop.svg?raw';
import mobileMarks from '../../assets/about/question-corners-mobile.svg?raw';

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

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (typeof IntersectionObserver !== 'function') return;

  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const marks = [
    createMark('desktop', desktopMark),
    createMark('top', mobileMarks),
    createMark('bottom', mobileMarks),
  ];
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !motion.matches) continue;
        entry.target.setAttribute('data-about-question-playing', '');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -64px 0px' },
  );

  function clear(): void {
    observer.disconnect();
    element.removeAttribute('data-about-question-motion');
    for (const mark of marks) {
      mark.removeAttribute('data-about-question-playing');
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
    for (const mark of marks) observer.observe(mark);
  }

  motion.addEventListener('change', syncMotion, { signal });
  syncMotion();
  return clear;
}
