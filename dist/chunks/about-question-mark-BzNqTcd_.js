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
`,t=`--about-question-progress`;function n(e,t){let n=document.createElement(`span`);n.className=`about-question-mark`,n.dataset.aboutQuestionMark=e,n.setAttribute(`aria-hidden`,`true`),n.innerHTML=t;for(let t of n.querySelectorAll(`[data-question-edge]:not([data-question-edge="${e}"])`))t.remove();return n}function r(r,i){let a=window.matchMedia(`(prefers-reduced-motion: no-preference)`),o=[n(`desktop`,`<svg preserveAspectRatio="none" overflow="visible" style="display: block;" width="386" height="385" viewBox="0 0 386 385" fill="none" xmlns="http://www.w3.org/2000/svg">
<g>
<path data-question-part="vertical" d="M90 260H5V0H90V260Z" fill="#F2FF26"/>
<path data-question-part="horizontal" d="M386 300V385H126V300H386Z" fill="#F2FF26"/>
<path data-question-part="dot" d="M45 295C70.116 295 90 315.258 90 339.77C90 364.282 70.116 385 45 385C19.884 385 0 364.726 0 339.77C0 314.814 20.3694 295 45 295Z" fill="#F2FF26"/>
</g>
</svg>
`),n(`top`,e),n(`bottom`,e)],s;function c(){s=void 0;let e=document.documentElement.clientHeight;if(e)for(let n of o){let{top:r,height:i}=n.getBoundingClientRect();if(!i)continue;let a=(r+i/2)/e,o=Math.max(0,Math.min(1,(.7-a)/.29999999999999993)).toFixed(4);n.style.getPropertyValue(t)!==o&&n.style.setProperty(t,o)}}function l(){a.matches&&(s??=window.requestAnimationFrame(c))}function u(){s!==void 0&&window.cancelAnimationFrame(s),s=void 0,r.removeAttribute(`data-about-question-motion`);for(let e of o)e.style.removeProperty(t),e.remove()}function d(){a.matches?(r.append(...o),r.setAttribute(`data-about-question-motion`,``),c()):u()}return a.addEventListener(`change`,d,{signal:i}),window.addEventListener(`scroll`,l,{passive:!0,signal:i}),window.addEventListener(`resize`,l,{signal:i}),d(),u}export{r as mount};