var e=`<svg preserveAspectRatio="none" overflow="visible" style="display: block;" width="142.273" height="653.727" viewBox="0 0 142.273 653.727" fill="none" xmlns="http://www.w3.org/2000/svg">
<g>
<path data-question-part="vertical" data-question-edge="top" d="M104 45L136 45L136 146L104 146L104 45Z" fill="#F2FF26"/>
<path data-question-part="horizontal" data-question-edge="bottom" d="M99.2727 621.727L99.2727 651.727L3.2727 651.727L3.2727 621.727L99.2727 621.727Z" fill="#F2FF26"/>
<path data-question-part="horizontal" data-question-edge="top" d="M2.71011e-06 33L0 2L93 1.99999L93 33L2.71011e-06 33Z" fill="#F2FF26"/>
<path data-question-part="vertical" data-question-edge="bottom" d="M110.273 523.727L140.273 523.727L140.273 611.727L110.273 611.727L110.273 523.727Z" fill="#F2FF26"/>
<path data-question-part="dot" data-question-edge="top" d="M120 35C110.512 35 103 27.1221 103 17.5895C103 8.05694 110.512 8.29491e-07 120 0C129.488 -8.29491e-07 137 7.88449 137 17.5895C137 27.2945 129.305 35 120 35Z" fill="#F2FF26"/>
<path data-question-part="dot" data-question-edge="bottom" d="M108.273 637.227C108.273 628.017 115.925 620.727 125.186 620.727C134.446 620.727 142.273 628.017 142.273 637.227C142.273 646.436 134.613 653.727 125.186 653.727C115.758 653.727 108.273 646.258 108.273 637.227Z" fill="#F2FF26"/>
</g>
</svg>
`;function t(e,t){let n=document.createElement(`span`);n.className=`about-question-mark`,n.dataset.aboutQuestionMark=e,n.setAttribute(`aria-hidden`,`true`),n.innerHTML=t;for(let t of n.querySelectorAll(`[data-question-edge]:not([data-question-edge="${e}"])`))t.remove();let r=document.createElement(`span`);return r.className=`about-question-mark-trigger`,n.append(r),{mark:n,trigger:r}}function n(n,r){if(typeof IntersectionObserver!=`function`)return;let i=window.matchMedia(`(prefers-reduced-motion: no-preference)`),a=[t(`desktop`,`<svg preserveAspectRatio="none" overflow="visible" style="display: block;" width="386" height="385" viewBox="0 0 386 385" fill="none" xmlns="http://www.w3.org/2000/svg">
<g>
<path data-question-part="vertical" d="M90 260H5V0H90V260Z" fill="#F2FF26"/>
<path data-question-part="horizontal" d="M386 300V385H126V300H386Z" fill="#F2FF26"/>
<path data-question-part="dot" d="M45 295C70.116 295 90 315.258 90 339.77C90 364.282 70.116 385 45 385C19.884 385 0 364.726 0 339.77C0 314.814 20.3694 295 45 295Z" fill="#F2FF26"/>
</g>
</svg>
`),t(`top`,e),t(`bottom`,e)],o;function s(){if(o?.disconnect(),!i.matches)return;let e=Math.round(document.documentElement.clientHeight*.3);o=new IntersectionObserver((e,t)=>{if(t===o&&i.matches)for(let n of e)n.isIntersecting&&(n.target.parentElement?.setAttribute(`data-about-question-playing`,``),t.unobserve(n.target))},{rootMargin:`0px 0px -${String(e)}px 0px`});for(let{mark:e,trigger:t}of a)e.hasAttribute(`data-about-question-playing`)||o.observe(t)}function c(){o?.disconnect(),o=void 0,n.removeAttribute(`data-about-question-motion`);for(let{mark:e}of a)e.removeAttribute(`data-about-question-playing`),e.remove()}function l(){i.matches?(n.append(...a.map(({mark:e})=>e)),n.setAttribute(`data-about-question-motion`,``),s()):c()}return i.addEventListener(`change`,l,{signal:r}),window.addEventListener(`resize`,s,{signal:r}),l(),c}export{n as mount};