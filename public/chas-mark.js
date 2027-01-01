/* CHAS · design attribution. This local script never reads the clipboard or sends events. */
(() => {
  'use strict';
  const src = document.currentScript?.src;
  if (!src || document.getElementById('chas-proof')) return;
  const logo = new URL('chas-seal.png', src).href;
  const svgNS = 'http://www.w3.org/2000/svg';
  function svg(name, attrs) {
    const node = document.createElementNS(svgNS, name);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  }
  const layer = svg('svg', {id:'chas-proof', 'aria-hidden':'true', focusable:'false', width:'100%', height:'100%'});
  for (const [k,v] of Object.entries({position:'fixed',inset:'0',width:'100%',height:'100%','max-width':'none','max-height':'none',margin:'0',padding:'0','pointer-events':'none','user-select':'none','z-index':'2147483646',display:'block',overflow:'hidden',opacity:'1',transform:'none'})) {
    layer.style.setProperty(k,v,'important');
  }
  const defs = svg('defs', {});
  const tile = svg('pattern',{id:'chas-seal-tile', patternUnits:'userSpaceOnUse',width:248,height:316,viewBox:'0 0 248 316'});
  // Half a step between rows, with every full horse kept inside the tile.
  for (const [x,y] of [[15,29],[139,187]]) {
    const mark=svg('image',{x,y,width:87,height:87,href:logo,opacity:0.32});
    mark.style.setProperty('pointer-events','none','important');
    tile.appendChild(mark);
  }
  defs.appendChild(tile);
  const ink=svg('rect',{width:'100%',height:'100%',fill:'url(#chas-seal-tile)'});
  ink.style.setProperty('fill','url(#chas-seal-tile)','important');
  ink.style.setProperty('pointer-events','none','important');
  layer.append(defs,ink);
  const narrow=window.matchMedia('(max-width: 700px)');
  function size() {
    tile.setAttribute('width',narrow.matches?'174':'248');
    tile.setAttribute('height',narrow.matches?'222':'316');
  }
  size();
  if (narrow.addEventListener) narrow.addEventListener('change',size);
  else narrow.addListener(size);
  const attach=()=>{
    const target=document.fullscreenElement||document.body;
    if(target && layer.parentElement!==target) target.appendChild(layer);
  };
  attach();
  document.addEventListener('fullscreenchange',attach);
  let hold,printing=false;
  function level(value) {
    for(const node of tile.children) node.setAttribute('opacity',String(value));
  }
  function signal(e) {
    if (e.repeat || e.isComposing || e.isTrusted===false) return;
    if(e.key==='PrintScreen' || e.code==='PrintScreen' ||
       (e.metaKey && e.shiftKey && /^(Digit[3456]|KeyS)$/.test(e.code))) {
      clearTimeout(hold);
      level(0.56);
      hold=setTimeout(()=>{if(!printing)level(0.32)},3000);
    }
  }
  for(const name of ['keydown','keyup']) window.addEventListener(name,signal,{capture:true,passive:true});
  window.addEventListener('beforeprint',()=>{printing=true;level(0.56)});
  window.addEventListener('afterprint',()=>{printing=false;level(0.32)});
  window.addEventListener('pageshow',()=>{printing=false;level(0.32);attach()});
  // Static sites and client-side routes sometimes render the footer after page load.
  const creditSelector='footer,[role="contentinfo"],[data-chas-credit],.ftr-base,.hx-footer,.nx-footer,.site-footer';
  function credit(root) {
    if(root.closest('[data-chas-signed]') || root.querySelector('[data-chas-signed]')) return;
    if(root.matches('footer') && root.querySelector('footer')) return;
    if (root.closest('article, dialog, [role="dialog"], form, [data-chas-skip]')) return;
    const existing=[...root.querySelectorAll('a')].find(a=>/^(made by chas|chas)$/i.test(a.textContent.trim()));
    const box=document.createElement('span');
    box.setAttribute('data-chas-signed','');
    Object.assign(box.style,{display:'inline-flex',flexWrap:'wrap',alignItems:'center',justifyContent:'center',maxWidth:'100%',gap:'3px 9px',fontSize:'12px',lineHeight:'1.45',padding:'8px 0',letterSpacing:'normal',textTransform:'none',color:'inherit',whiteSpace:'normal'});
    const link=document.createElement('a');
    link.href='https://chas.nu/';link.rel='noopener noreferrer';link.target='_blank';link.textContent='Made by CHAS';
    Object.assign(link.style,{color:'inherit',textDecoration:'underline',textUnderlineOffset:'3px',fontSize:'inherit',whiteSpace:'nowrap'});
    const notice=document.createElement('span');
    notice.textContent=document.documentElement.lang.startsWith('en')?'Do not copy the design or code without permission.':'Ontwerp en code niet kopiëren zonder toestemming.';
    box.append(link,notice);
    if(existing) existing.replaceWith(box);
    else root.appendChild(box);
  }
  const sign=()=>document.querySelectorAll(creditSelector).forEach(credit);
  sign();
  let pending=false;
  const observer=new MutationObserver(changes=>{
    if(pending)return;
    for(const change of changes)for(const item of change.addedNodes) {
      if(item.nodeType===1 && (item.matches(creditSelector)||item.querySelector(creditSelector))){
        pending=true;
        requestAnimationFrame(()=>{pending=false;sign()});return;
      }
    }
  });
  observer.observe(document.body,{subtree:true,childList:true});
})();
