/* Direct-link work index, accessible filters and bespoke motion treatments. */
(() => {
  const page=document.querySelector('.km-work-index');
  if(!page)return;
  const filters=[...page.querySelectorAll('[data-work-filter]')];
  const groups=[...page.querySelectorAll('[data-work-group]')];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let observer=null;
  const entries=[...page.querySelectorAll('.work-hero,.work-card,.work-brand-section,.work-invite')];
  if('IntersectionObserver' in window&&!reduce.matches){
    observer=new IntersectionObserver(items=>items.forEach(item=>{
      if(!item.isIntersecting)return;
      item.target.classList.add('is-motion');
      observer.unobserve(item.target);
    }),{threshold:.13});
    entries.forEach(entry=>observer.observe(entry));
  }
  filters.forEach(button=>button.addEventListener('click',()=>{
    const choice=button.dataset.workFilter;
    filters.forEach(el=>{const selected=el===button;el.classList.toggle('current',selected);el.setAttribute('aria-pressed',String(selected));});
    groups.forEach(section=>{section.hidden=choice!=='all'&&section.dataset.workGroup!==choice;});
    if(window.ScrollTrigger&&typeof ScrollTrigger.refresh==='function')requestAnimationFrame(()=>ScrollTrigger.refresh());
  }));
})();
