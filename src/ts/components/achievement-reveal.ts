import { revealOnScroll } from './scroll-reveal';

const start = 0.88;
const end = 0.52;
const progressProperty = '--achievement-reveal-progress';
const revealAttribute = 'data-achievement-reveal';

function wrapWithIntroduction(root: HTMLElement) {
  const shortcode = root.parentElement;
  const layout = shortcode?.parentElement;
  if (
    !shortcode?.classList.contains('about-achievements-shortcode') ||
    !layout?.classList.contains('about-achievements-layout')
  ) {
    return;
  }

  const preceding = shortcode.previousElementSibling;
  const lead = preceding?.classList.contains('about-achievements-lead') ? preceding : undefined;
  const heading = lead ? lead.previousElementSibling : preceding;
  if (!heading?.classList.contains('about-achievements-heading')) return;

  const scene = document.createElement('div');
  const stage = document.createElement('div');
  stage.setAttribute('data-achievements-stage', '');
  heading.before(scene);
  scene.append(stage);
  stage.append(heading);
  if (lead) stage.append(lead);
  stage.append(shortcode);
  return { scene, stage };
}

function setProgress(group: HTMLElement, progress: number): void {
  if (progress >= 1) {
    if (!group.hasAttribute(revealAttribute)) return;
    group.removeAttribute(revealAttribute);
    group.style.removeProperty(progressProperty);
    return;
  }

  const clamped = Math.max(0, progress);
  const eased = clamped * clamped * (3 - 2 * clamped);
  const value = eased.toFixed(4);
  if (group.style.getPropertyValue(progressProperty) === value) return;

  group.style.setProperty(progressProperty, value);
  group.setAttribute(revealAttribute, value === '0.0000' ? 'pending' : 'active');
}

export function mountAchievementReveal(
  root: HTMLElement,
  list: HTMLElement,
  groups: HTMLElement[],
  desktop: MediaQueryList,
  reducedMotion: MediaQueryList,
  singlePage: boolean,
  signal: AbortSignal,
): () => void {
  const introduction = singlePage ? wrapWithIntroduction(root) : undefined;
  const scene = introduction?.scene ?? root;
  const stage = introduction?.stage ?? list;
  let frame: number | undefined;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let inset = 0;
  let pinned = false;
  let clearMobileReveal: (() => void) | undefined;

  function paint(): void {
    frame = undefined;
    const { clientHeight: viewport, clientWidth: width } = document.documentElement;
    if (!viewport) return;

    const top = scene.getBoundingClientRect().top;
    const visible = groups.filter((group) => !group.hidden);
    const step = viewport * 0.4;
    const firstAtPin = 0.65;

    // Keep the current scroll range if an accordion changes height during the sequence.
    if (top >= inset || width !== viewportWidth || viewport !== viewportHeight) {
      const height = stage.offsetHeight;
      const defaultInset = Math.max(120, viewport * 0.14);
      const minimumInset = introduction
        ? 11.5 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
        : defaultInset;
      const preferredInset = Math.max(defaultInset, minimumInset);
      const bottomSpace = introduction ? 16 : Math.max(32, viewport * 0.07);
      const availableInset = viewport - height - bottomSpace;
      pinned =
        singlePage &&
        desktop.matches &&
        visible.length > 1 &&
        height > 0 &&
        availableInset >= minimumInset;
      inset = pinned ? Math.min(preferredInset, availableInset) : preferredInset;
      viewportWidth = width;
      viewportHeight = viewport;
      scene.toggleAttribute('data-achievements-pinned', pinned);
      if (pinned) {
        scene.style.setProperty('--achievements-pin-top', `${String(inset)}px`);
        scene.style.setProperty(
          '--achievements-pin-distance',
          `${String(step * (visible.length - firstAtPin + 0.3))}px`,
        );
      }
    }

    if (pinned) {
      const listOffset = list.getBoundingClientRect().top - stage.getBoundingClientRect().top;
      const entranceTop = Math.max(inset + step / 4, start * viewport - listOffset);
      const position =
        top > inset
          ? (firstAtPin * (entranceTop - top)) / (entranceTop - inset)
          : firstAtPin + (inset - top) / step;
      visible.forEach((group, index) => {
        setProgress(group, position - index);
      });
      return;
    }

    const listTop = list.getBoundingClientRect().top;
    const groupTops = visible.map((group) => listTop + group.offsetTop);
    visible.forEach((group, index) => {
      const groupTop = groupTops[index] ?? listTop;
      setProgress(group, (start - groupTop / viewport) / (start - end));
    });
  }

  function schedule(): void {
    if (desktop.matches && !reducedMotion.matches) frame ??= window.requestAnimationFrame(paint);
  }

  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : undefined;

  function clear(): void {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    observer?.disconnect();
    viewportWidth = 0;
    viewportHeight = 0;
    inset = 0;
    pinned = false;
    root.removeAttribute('data-achievements-scroll');
    scene.removeAttribute('data-achievements-pinned');
    scene.style.removeProperty('--achievements-pin-top');
    scene.style.removeProperty('--achievements-pin-distance');
    for (const group of groups) setProgress(group, 1);
  }

  function syncMotion(): void {
    clearMobileReveal?.();
    clearMobileReveal = undefined;
    if (reducedMotion.matches || !desktop.matches) clear();
    if (reducedMotion.matches) return;

    if (!desktop.matches) {
      const controller = new AbortController();
      const stop = revealOnScroll(
        groups,
        [
          { opacity: 0, translate: '0 2.4rem', filter: 'blur(5px)' },
          { opacity: 1, translate: 'none', filter: 'blur(0px)' },
        ],
        controller.signal,
      );
      clearMobileReveal = () => {
        controller.abort();
        stop?.();
      };
      return;
    }

    root.setAttribute('data-achievements-scroll', '');
    observer?.observe(stage);
    paint();
  }

  reducedMotion.addEventListener('change', syncMotion, { signal });
  desktop.addEventListener('change', syncMotion, { signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { signal });
  syncMotion();

  return () => {
    clearMobileReveal?.();
    clear();
    if (introduction) scene.replaceWith(...stage.childNodes);
  };
}
