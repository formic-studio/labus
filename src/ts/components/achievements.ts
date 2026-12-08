import { mountAchievementReveal } from './achievement-reveal';

const entriesPerPage = 11;

interface GroupTransition {
  animation: Animation;
  open: boolean;
  panel: HTMLElement;
}

export function mount(element: Element, signal: AbortSignal): (() => void) | undefined {
  if (!(element instanceof HTMLElement)) return;

  const list = element.querySelector<HTMLElement>(':scope > .achievements-groups');
  const groups = Array.from(
    list?.querySelectorAll<HTMLDetailsElement>(':scope > [data-achievement-group]') ?? [],
    (details) => ({
      details,
      entries: Array.from(details.querySelectorAll<HTMLElement>('[data-achievement-entry]')),
    }),
  );
  const pagination = element.querySelector<HTMLElement>('[data-achievements-pagination]');
  const previous = pagination?.querySelector<HTMLButtonElement>('[data-achievements-prev]');
  const next = pagination?.querySelector<HTMLButtonElement>('[data-achievements-next]');
  const status = pagination?.querySelector<HTMLElement>('[data-achievements-page]');
  if (!list || !groups.length || !pagination || !previous || !next || !status) return;

  const desktop = window.matchMedia('(min-width: 992px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const transitions = new Map<HTMLDetailsElement, GroupTransition>();
  const entryCount = groups.reduce((total, group) => total + group.entries.length, 0);
  const pageCount = Math.max(1, Math.ceil(entryCount / entriesPerPage));
  let page = 0;
  let mobileOpen: boolean[] | undefined;

  function finishGroup(details: HTMLDetailsElement): void {
    const transition = transitions.get(details);
    if (!transition) return;

    transitions.delete(details);
    details.open = transition.open;
    details.removeAttribute('data-achievement-group-closing');
    transition.panel.removeAttribute('data-achievement-group-animating');
    transition.panel.inert = false;
    transition.animation.cancel();
  }

  function finishGroups(): void {
    for (const details of transitions.keys()) finishGroup(details);
  }

  function toggleGroup(
    details: HTMLDetailsElement,
    summary: HTMLElement,
    panel: HTMLElement,
  ): void {
    const current = transitions.get(details);
    const open = !(current?.open ?? details.open);
    const from = details.open ? panel.getBoundingClientRect().height : 0;
    const opacity = details.open ? getComputedStyle(panel).opacity : '0';

    transitions.delete(details);
    current?.animation.cancel();
    if (!open && panel.contains(document.activeElement)) summary.focus({ preventScroll: true });
    details.open = true;
    details.toggleAttribute('data-achievement-group-closing', !open);
    panel.setAttribute('data-achievement-group-animating', '');
    panel.inert = !open;

    const to = open ? panel.getBoundingClientRect().height : 0;
    const animation = panel.animate(
      [
        { height: `${from.toFixed(2)}px`, opacity },
        { height: `${to.toFixed(2)}px`, opacity: open ? 1 : 0 },
      ],
      { duration: open ? 320 : 260, easing: 'cubic-bezier(0.24, 0.65, 0.3, 1)', fill: 'both' },
    );
    transitions.set(details, { animation, open, panel });
    const settle = () => {
      if (transitions.get(details)?.animation === animation) finishGroup(details);
    };
    animation.addEventListener('finish', settle, { once: true, signal });
    animation.addEventListener('cancel', settle, { once: true, signal });
  }

  function showEntries(): void {
    const start = page * entriesPerPage;
    const end = start + entriesPerPage;
    let index = 0;
    for (const { details, entries } of groups) {
      let visible = false;
      for (const entry of entries) {
        entry.hidden = desktop.matches && (index < start || index >= end);
        visible ||= !entry.hidden;
        index += 1;
      }
      details.hidden = !visible;
    }
  }

  const showPage = (): void => {
    showEntries();
    status.textContent = `${String(page + 1)} / ${String(pageCount)}`;
    previous.setAttribute('aria-disabled', String(page === 0));
    next.setAttribute('aria-disabled', String(page === pageCount - 1));
  };

  function restoreGroups(): void {
    if (!mobileOpen) return;
    const openStates = mobileOpen;
    groups.forEach(({ details }, index) => {
      details.open = openStates[index] ?? false;
    });
    mobileOpen = undefined;
  }

  const syncLayout = (): void => {
    finishGroups();
    element.toggleAttribute('data-achievements-desktop', desktop.matches);
    if (desktop.matches) {
      mobileOpen ??= groups.map(({ details }) => details.open);
      groups.forEach(({ details }) => {
        details.open = true;
      });
    } else {
      restoreGroups();
    }
    pagination.hidden = !desktop.matches || pageCount < 2;
    showPage();
  };

  if (typeof HTMLElement.prototype.animate === 'function') {
    for (const { details } of groups) {
      const summary = details.querySelector<HTMLElement>(':scope > summary');
      const panel = details.querySelector<HTMLElement>(':scope > [data-component="accordion"]');
      if (!summary || !panel) continue;

      summary.addEventListener(
        'click',
        (event) => {
          if (event.defaultPrevented || desktop.matches || reducedMotion.matches) return;
          event.preventDefault();
          toggleGroup(details, summary, panel);
        },
        { signal },
      );
    }
    reducedMotion.addEventListener('change', finishGroups, { signal });
    let width = window.innerWidth;
    window.addEventListener(
      'resize',
      () => {
        if (width === window.innerWidth) return;
        width = window.innerWidth;
        finishGroups();
      },
      { signal },
    );
  }

  previous.addEventListener(
    'click',
    () => {
      if (page === 0) return;
      page -= 1;
      showPage();
    },
    { signal },
  );
  next.addEventListener(
    'click',
    () => {
      if (page === pageCount - 1) return;
      page += 1;
      showPage();
    },
    { signal },
  );
  desktop.addEventListener('change', syncLayout, { signal });
  syncLayout();

  const clearReveal = mountAchievementReveal(
    element,
    list,
    groups.map(({ details }) => details),
    desktop,
    reducedMotion,
    pageCount === 1,
    signal,
  );

  return () => {
    clearReveal();
    finishGroups();
    restoreGroups();
    element.removeAttribute('data-achievements-desktop');
    pagination.hidden = true;
    for (const { details, entries } of groups) {
      details.hidden = false;
      entries.forEach((entry) => {
        entry.hidden = false;
      });
    }
  };
}
