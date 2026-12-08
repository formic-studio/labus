import '../css/main.css';
import { onBricksNodesAdded } from './core/bricks-events';
import { createComponentRegistry, type ComponentDefinition } from './core/component-registry';

const components = [
  {
    name: 'site-cursor',
    selector: 'body.bricks-is-frontend',
    load: () => import('./components/site-cursor'),
  },
  {
    name: 'polish-typography',
    selector: 'body:lang(pl)',
    load: () => import('./components/polish-typography'),
  },
  {
    name: 'smooth-scroll',
    selector: '#brx-content',
    load: () => import('./components/smooth-scroll'),
  },
  {
    name: 'intro',
    selector: '[data-component="intro"]',
    load: () => import('./components/intro'),
  },
  {
    name: 'logo-marquee',
    selector: '[data-component="logo-marquee"]',
    load: () => import('./components/logo-marquee'),
  },
  {
    name: 'photo-reveal',
    selector: '[data-component="photo-reveal"], [data-component="design-approach"]',
    load: () => import('./components/photo-reveal'),
  },
  {
    name: 'photo-parallax',
    selector: '[data-photo-parallax]',
    load: () => import('./components/photo-parallax'),
  },
  {
    name: 'photo-stack',
    selector: '[data-component="photo-stack"]',
    load: () => import('./components/photo-stack'),
  },
  {
    name: 'about-question-mark',
    selector: '[data-component="about-question-mark"]',
    load: () => import('./components/about-question-mark'),
  },
  {
    name: 'scroll-reveal',
    selector: '[data-component="scroll-reveal"]',
    load: () => import('./components/scroll-reveal'),
  },
  {
    name: 'lci-diagram',
    selector: '[data-component="lci-diagram"]',
    load: () => import('./components/lci-diagram'),
  },
  {
    name: 'lci-measure',
    selector: '[data-component="lci-measure"]',
    load: () => import('./components/lci-measure'),
  },
  {
    name: 'lci-benefits',
    selector: '[data-component="lci-benefits"]',
    load: () => import('./components/lci-benefits'),
  },
  {
    name: 'lci-pillars',
    selector: '[data-component="lci-pillars"]',
    load: () => import('./components/lci-pillars'),
  },
  {
    name: 'accordion',
    selector: '[data-component="accordion"]',
    load: () => import('./components/accordion'),
  },
  {
    name: 'achievements',
    selector: '[data-component="achievements"]',
    load: () => import('./components/achievements'),
  },
  {
    name: 'directional-fill',
    selector: '.brxe-button, .bricks-button, [data-component="directional-fill"]',
    load: () => import('./components/directional-fill'),
  },
  {
    name: 'site-header',
    selector: '[data-component="site-header"]',
    load: () => import('./components/site-header'),
  },
  {
    name: 'site-footer',
    selector: '[data-component="site-footer"]',
    load: () => import('./components/site-footer'),
  },
  {
    name: 'example-disclosure',
    selector: '[data-component="example-disclosure"]',
    load: () => import('./components/example-disclosure'),
  },
] satisfies readonly ComponentDefinition[];

const frontendStarted = Symbol.for('labus.frontendStarted');
const pageDocument = document as Document & { [frontendStarted]?: boolean };

function start(): void {
  // Versioned and unversioned script URLs can run as separate modules in the same document.
  if (pageDocument[frontendStarted]) return;

  const lifecycle = new AbortController();
  const registry = createComponentRegistry(document, components);
  pageDocument[frontendStarted] = true;

  onBricksNodesAdded(document, registry.scan, lifecycle.signal);
  window.addEventListener(
    'pagehide',
    (event) => {
      // Zachowaj działające komponenty, jeśli przeglądarka przechowuje całą stronę w bfcache.
      if (!event.persisted) {
        lifecycle.abort();
        registry.dispose();
        pageDocument[frontendStarted] = false;
      }
    },
    { signal: lifecycle.signal },
  );

  registry.scan();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, { once: true });
} else {
  start();
}
