(() => {
  'use strict';
  const root = document.documentElement;
  const loader = document.querySelector('.km-brand-preload');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let finished = false, finishTimer = 0, firstTimer = 0;
  function endPreload(immediate = false) {
    if (finished) return;
    finished = true;
    clearTimeout(firstTimer);
    const complete = () => {
      clearTimeout(finishTimer);
      root.classList.remove('km-brand-loading');
      if (loader) loader.remove();
      window.dispatchEvent(new Event('km:brand-ready'));
    };
    if (!loader || immediate || reduced.matches || !root.classList.contains('km-brand-loading')) { complete(); return; }
    loader.classList.add('is-exiting');
    finishTimer = setTimeout(complete, 570);
  }
  if (loader && root.classList.contains('km-brand-loading') && !reduced.matches) {
    const skip = loader.querySelector('button');
    if (skip) skip.addEventListener('click', () => endPreload(true));
    const logo = loader.querySelector('img');
    // Wait for the actual mark where possible, never for analytics or slow third-party resources.
    const minTime = 1150;
    const began = performance.now();
    const ready = () => {
      if (finished) return;
      clearTimeout(firstTimer);
      firstTimer = setTimeout(endPreload, Math.max(0, minTime - (performance.now() - began)));
    };
    firstTimer = setTimeout(endPreload, 1600);
    if (!logo || logo.complete) ready();
    else { logo.addEventListener('load', ready, {once:true}); logo.addEventListener('error', ready, {once:true}); }
    window.addEventListener('pagehide', () => endPreload(true), {once:true});
    document.addEventListener('keydown', e => { if(e.key==='Escape') endPreload(true); }, {once:false});
  } else endPreload(true);

  function creativeMotion() {
    if (reduced.matches || !window.gsap || !gsap.version) return;
    const home = document.body.classList.contains('km-creative-home');
    const trigger = window.ScrollTrigger && ScrollTrigger.version ? ScrollTrigger : null;
    if (trigger) gsap.registerPlugin(trigger);
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (home) {
      const tl = gsap.timeline({defaults:{ease:'power3.out'}});
      tl.from('.hero-kicker',{x:-18,opacity:0,duration:.46})
        .fromTo('.hero-text h1',{y:45,clipPath:'inset(0 0 100% 0)'},{y:0,clipPath:'inset(0 0 0% 0)',duration:.7,clearProps:'clipPath'},'-.3')
        .fromTo('.ink-word',{'--km-ink':0},{'--km-ink':1,duration:.55,ease:'power2.inOut'},'-.13')
        .fromTo('.brand-art',{rotation:-13,scale:.76,clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},{rotation:0,scale:1,clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',duration:1.02,ease:'power3.inOut',clearProps:'clipPath'},0)
        .from('.brand-swipe',{scaleX:0,transformOrigin:'left center',duration:.56},.56)
        .from('.km-hero-burst i',{scale:0,duration:.32,stagger:.07,ease:'back.out(2)'},.88)
        .from('.brand-caption',{y:14,opacity:0,rotation:-12,duration:.5},.8)
        .from('.hero-desc, .hero-buttons, .hero-meta',{y:16,opacity:0,duration:.45,stagger:.09},.52);
      if(trigger){
        document.querySelectorAll('.section-head .two-tone .strong').forEach(el => {
          gsap.fromTo(el,{'--km-ink':0},{'--km-ink':1,duration:.65,ease:'power2.inOut',scrollTrigger:{trigger:el,start:'top 89%',once:true}});
        });
        document.querySelectorAll('.cap-item, .process-item').forEach((el,i) => {
          gsap.from(el,{y:18,rotation:i%2?1.8:-1.8,duration:.56,ease:'back.out(1.5)',scrollTrigger:{trigger:el,start:'top 93%',once:true}});
        });
        const words = document.querySelectorAll('.reveal-text .word');
        if(words.length) gsap.from(words,{y:14,stagger:.023,duration:.5,ease:'power2.out',scrollTrigger:{trigger:'.reveal-block',start:'top 87%',once:true}});
        if(hover && innerWidth>860) gsap.to('.brand-art',{y:-35,rotation:3,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.8}});
      }
      const art = document.querySelector('.hero-visual');
      const pointer = art && art.querySelector('.km-hero-pointer');
      if(hover && art && pointer){
        const xTo=gsap.quickTo(pointer,'x',{duration:.32,ease:'power3.out'});
        const yTo=gsap.quickTo(pointer,'y',{duration:.32,ease:'power3.out'});
        art.addEventListener('pointerenter',()=>gsap.to(pointer,{autoAlpha:1,scale:1,duration:.24}));
        art.addEventListener('pointermove',e=>{const r=art.getBoundingClientRect();const pr=pointer.offsetLeft;const pt=pointer.offsetTop;xTo(e.clientX-r.left-pr+12);yTo(e.clientY-r.top-pt+12);});
        art.addEventListener('pointerleave',()=>gsap.to(pointer,{autoAlpha:0,scale:.72,duration:.24}));
      }
    }
    // A one-shot lime ink wipe on project imagery. Layout and screenshot ratios never change.
    if(trigger){
      document.querySelectorAll('.home-project-thumb, .project-thumb').forEach(thumb => {
        const swipe=document.createElement('span');swipe.className='km-motion-swipe';swipe.setAttribute('aria-hidden','true');thumb.appendChild(swipe);
        gsap.timeline({scrollTrigger:{trigger:thumb,start:'top 92%',once:true}})
          .fromTo(swipe,{xPercent:0},{xPercent:104,duration:.48,ease:'power2.in'})
          .to(swipe,{xPercent:208,duration:.52,ease:'power3.out'});
      });
    }
    if(hover) document.querySelectorAll('.km-creative-home .cap-item .cap-icon').forEach(icon=>{
      const card=icon.closest('.cap-item');
      card.addEventListener('pointerenter',()=>gsap.to(icon,{rotation:12,scale:1.12,duration:.4,ease:'back.out(2)'}));
      card.addEventListener('pointerleave',()=>gsap.to(icon,{rotation:-8,scale:1,duration:.45,ease:'elastic.out(1,.5)'}));
    });
    if(trigger) { trigger.refresh(); window.addEventListener('load',()=>trigger.refresh(),{once:true}); }
  }
  if(root.classList.contains('km-brand-loading')) window.addEventListener('km:brand-ready',creativeMotion,{once:true});
  else creativeMotion();
})();
