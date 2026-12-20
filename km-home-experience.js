/* Each chapter has its own motion treatment. No scroll locking or forced waits. */
(() => {
  'use strict';
  function init() {
    if (!document.body.classList.contains('km-creative-home') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches ||
        !window.gsap || !gsap.version || !window.ScrollTrigger || !ScrollTrigger.version) return;
    gsap.registerPlugin(ScrollTrigger);
    const q=(s,p=document)=>p.querySelector(s), qa=(s,p=document)=>[...p.querySelectorAll(s)];
    // 1. Manifesto: the mark is physically drawn under the brush lettering.
    const manifesto=q('.km-manifesto');
    if(manifesto){
      const tl=gsap.timeline({scrollTrigger:{trigger:manifesto,start:'top 85%',once:true}});
      tl.from(q('.km-manifesto-title',manifesto),{x:-25,rotation:-1.8,duration:.72,ease:'power3.out'})
        .fromTo(q('.km-manifesto-ink',manifesto),{'--manifesto-line':0},{'--manifesto-line':1,duration:.8,ease:'power2.inOut'},.25)
        .from(q('.km-manifesto-copy',manifesto),{y:25,duration:.7,ease:'power3.out'},.3);
    }
    // 2. Selected work: the first image opens like a widescreen shutter;
    // alternating direction for other images, while their actual boxes stay in place.
    qa('.projects-grid .project-card').forEach((card,i)=>{
      const thumb=q('.home-project-thumb',card),img=q('img',thumb),description=q('.project-footer',card);
      if(!img||!description)return;
      const masks=['inset(5% 48% 5% 48%)','inset(0 100% 0 0)','inset(0 0 0 100%)','inset(100% 0 0 0)'];
      const tl=gsap.timeline({scrollTrigger:{trigger:card,start:'top 91%',once:true}});
      tl.fromTo(img,{clipPath:masks[i%4],scale:1.04},{clipPath:'inset(0 0 0 0)',scale:1,duration:.85,ease:'power3.inOut',clearProps:'clipPath,transform'})
        .from(description,{x:i%2?17:-17,duration:.65,ease:'power3.out'},.24);
    });
    // 3. Services: draw each alternating connecting rule and assemble its own glyph.
    qa('.cap-item').forEach((row,i)=>{
      const glyph=q('.km-glyph',row),bits=qa('.km-glyph i',row);
      const tl=gsap.timeline({scrollTrigger:{trigger:row,start:'top 91%',once:true}});
      tl.fromTo(row,{'--service-line':0},{'--service-line':1,duration:.52,ease:'power2.inOut'});
      if(glyph) tl.from(glyph,{rotation:i%2?12:-12,scale:.82,duration:.55,ease:'back.out(1.7)'},.12);
      if(bits.length) tl.from(bits,{opacity:.35,stagger:.07,duration:.48,ease:'power2.out'},.2);
    });
    // 4. Stack: alternating slot-in motion, a real stack index, not fake percentage bars.
    const tech=q('.tech-panel');
    if(tech){
      const tl=gsap.timeline({scrollTrigger:{trigger:tech,start:'top 86%',once:true}});
      const strips=qa('.tech-track i,.km-tech-track i',tech);
      if(strips.length)tl.from(strips,{scaleX:0,stagger:.068,duration:.55,transformOrigin:'left',ease:'power2.out'});
      qa('.stat-card',tech).forEach((row,i)=>{
        tl.from(row,{x:i%2?30:-30,duration:.65,ease:'power3.out'},.1+i*.12)
          .fromTo(row,{'--tech-fill':0},{'--tech-fill':1,duration:.42},.35+i*.12);
      });
    }
    // 5. Journey: the ink travels along the actual connected route with scroll.
    const route=q('.process-grid');
    if(route){
      gsap.fromTo(route,{'--route-progress':0},{'--route-progress':1,ease:'none',scrollTrigger:{trigger:route,start:'top 86%',end:'bottom 58%',scrub:.6}});
      qa('.process-icon',route).forEach((station,i)=>{
        gsap.from(station,{scale:.72,rotation:i%2?19:-19,duration:.55,ease:'back.out(2)',scrollTrigger:{trigger:station,start:'top 91%',once:true}});
      });
    }
    // 6. Invitation: signature pointer lands, clicks and emits a pair of rings.
    const invite=q('.km-final-invite');
    if(invite){
      const cursor=q('.km-final-cursor',invite),rings=qa('.km-final-ring',invite);
      const tl=gsap.timeline({scrollTrigger:{trigger:invite,start:'top 82%',once:true}});
      tl.from(cursor,{x:38,y:36,rotation:18,scale:.6,duration:.72,ease:'back.out(1.5)'})
        .to(cursor,{scale:.88,duration:.12}).to(cursor,{scale:1,duration:.34,ease:'back.out(2)'})
        .from(rings,{scale:.2,opacity:.08,duration:.64,stagger:.14,ease:'power2.out'},.72)
        .from(q('.km-final-art .km-hero-burst',invite),{scale:.1,duration:.4,ease:'back.out(2)'},.8);
    }
    // 7. Closing signature: an ink rule connects the footer to the landing page.
    const footer=q('footer');
    if(footer)gsap.fromTo(q('.km-footer-stroke',footer),{'--footer-ink':0},{'--footer-ink':1,duration:.8,ease:'power2.inOut',scrollTrigger:{trigger:footer,start:'top 94%',once:true}});
    window.addEventListener('load',()=>ScrollTrigger.refresh(),{once:true});
    document.addEventListener('km:langchange',()=>requestAnimationFrame(()=>ScrollTrigger.refresh()));
  }
  if(document.documentElement.classList.contains('km-brand-loading'))window.addEventListener('km:brand-ready',init,{once:true});
  else init();
})();
