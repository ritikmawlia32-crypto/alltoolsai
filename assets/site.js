(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const read=(key,fallback)=>{try{return localStorage.getItem('alltools-'+key)||fallback}catch{return fallback}};
  const write=(key,value)=>{try{localStorage.setItem('alltools-'+key,value);return true}catch{return false}};
  let pending;
  function note(text){
    clearTimeout(pending);
    get('notice').textContent=text;
    pending=setTimeout(()=>get('notice').textContent='',2200);
  }
  const nav=get('nav'), menu=get('menu');
  function toggleMenu(open){
    nav.classList.toggle('show',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.addEventListener('click',()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('click',event=>{
    if(!menu.contains(event.target))toggleMenu(false);
    const a=event.target.closest('a[href^="#"]');
    if(a && get(a.hash.slice(1))?.tagName==='DETAILS')get(a.hash.slice(1)).open=true;
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)});
  const theme=get('theme');
  function updateTheme(){
    const dark=document.documentElement.dataset.theme==='dark';
    theme.title=dark?'Light mode':'Dark mode';theme.setAttribute('aria-label',theme.title);
  }
  theme.onclick=()=>{
    const root=document.documentElement;
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
    write('theme',root.dataset.theme);updateTheme();
  };
  updateTheme();
  let saved=new Set();
  const bookmarks=[...document.querySelectorAll('[data-save]')];
  function refresh(){
    try{const ids=JSON.parse(read('saved','[]'));if(Array.isArray(ids))saved=new Set(ids.filter(k=>typeof k==='string'))}catch{}
    update();
  }
  function update(){
    get('number').hidden=!saved.size;
    get('number').textContent=saved.size;
    bookmarks.forEach(btn=>{
      const active=saved.has(btn.dataset.save);
      btn.setAttribute('aria-pressed',String(active));
      btn.title=active?'Remove from Saved':'Save tool';
      btn.dataset.name ||= btn.getAttribute('aria-label').slice(5);
      btn.setAttribute('aria-label', active?'Remove '+btn.dataset.name+' from Saved':'Save '+btn.dataset.name);
    });
  }
  refresh();
  bookmarks.forEach(btn=>btn.addEventListener('click',()=>{
    const id=btn.dataset.save;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    const ok=write('saved',JSON.stringify([...saved]));
    update();if(get('grid'))filter();
    note(!ok?'Storage unavailable. Changes apply to this page only.':saved.has(id)?'Saved on this device':'Removed from Saved');
  }));
  addEventListener('pageshow',e=>{if(e.persisted){refresh();if(get('grid'))filter()}});
  addEventListener('storage',e=>{if(e.key==='alltools-saved'){refresh();if(get('grid'))filter()}});
  if(!get('grid'))return;
  const topLink=document.querySelector('.return');
  const trackScroll=()=>{topLink.hidden=window.scrollY<750};
  trackScroll();addEventListener('scroll',trackScroll,{passive:true});
  const grid=get('grid'), query=get('search'), title=get('listTitle'), original=title.innerHTML;
  const cards=[...grid.querySelectorAll('.card')], cats=[...document.querySelectorAll('[data-filter]')];
  const aliases={compress:'shrink photo jpeg jpg png compress image size reduce kb picture फोटो छोटा',imagepdf:'to pdf jpg png pictures combine scan convert फोटो पीडीएफ',pdftoimage:'extract to png picture pdf file पीडीएफ',word:'count english hindi words शब्द गिनती',age:'birthday date of birth उम्र आयु',qr:'qrcode qr maker क्यूआर',password:'पासवर्ड',json:'pretty print beautifier developer',discount:'price sale बचत',imageresize:'scale photo width dimensions',resume:'cv biodata',speech:'tts voice reader',calculator:'math maths गणना',percentage:'percent प्रतिशत',invoice:'bill receipt',youtube:'yt thumbnail image',gst:'tax'};
  const normalize=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
  const index=cards.map(c=>normalize([c.querySelector('h3').textContent,c.querySelector('p').textContent,c.dataset.cat,aliases[c.dataset.id]||''].join(' ')));
  let group='All tools',savedMode=false;
  const views=[...document.querySelectorAll('[data-view]')];
  const setView=view=>{
    grid.classList.toggle('list',view==='list');
    views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  };
  setView(read('view','grid'));
  views.forEach(b=>b.onclick=()=>{setView(b.dataset.view);write('view',b.dataset.view)});
  function filter(){
    const words=normalize(query.value).split(' ').filter(Boolean);
    const all=!savedMode&&group==='All tools'&&!words.length;
    get('clear').hidden=!query.value;
    get('more').hidden=!all;
    get('savedLink').classList.toggle('on',savedMode);
    cats.forEach(btn=>btn.setAttribute('aria-pressed',String(!savedMode&&group===btn.dataset.filter)));
    let count=0;
    cards.forEach((card,i)=>{
      const yes=(!savedMode||saved.has(card.dataset.id))&&(group==='All tools'||card.dataset.cat===group)&&words.every(w=>index[i].includes(w));
      card.hidden=!yes;if(yes)count++;
    });
    if(all)title.innerHTML=original;
    else title.textContent=savedMode?'Saved tools':words.length?'Search results':group==='Calculators'||group==='Utilities'?group:group+' tools';
    get('total').textContent=all?'':String(count);
    get('empty').hidden=count!==0;
    const blank=savedMode&&!saved.size;
    get('emptyHead').textContent=blank?'No saved tools yet':'No matches found';
    get('emptyNote').textContent=blank?'Use the bookmark on any tool to keep it here.':'Try a different search or show all tools.';
  }
  if(window.matchMedia('(max-width: 550px)').matches)query.placeholder='Search 62 tools';
  function exitSaved(){
    savedMode=false;
    if(location.hash==='#saved')history.replaceState(null,'',location.pathname+'#tools');
  }
  function allTools(){exitSaved();query.value='';group='All tools';filter()}
  cats.forEach(btn=>btn.onclick=()=>{
    exitSaved();query.value='';group=btn.dataset.filter;filter();
    if(btn.parentElement.scrollWidth>btn.parentElement.clientWidth)btn.scrollIntoView({block:'nearest',inline:'center'});
  });
  query.oninput=()=>{exitSaved();group='All tools';filter()};
  get('clear').onclick=()=>{allTools();query.focus()};
  get('reset').onclick=()=>{allTools();get('tools').scrollIntoView()};
  get('lookup').onsubmit=e=>{
    e.preventDefault();
    const first=cards.find(c=>!c.hidden);
    if(query.value.trim()&&first)first.querySelector('a').click();else get('tools').scrollIntoView();
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&document.activeElement!==query){e.preventDefault();query.focus();query.select()}
    if(e.key==='Escape'&&document.activeElement===query){allTools();query.blur()}
  });
  function route(){
    const id=location.hash.slice(1);
    if(id==='saved'){
      savedMode=true;query.value='';group='All tools';filter();get('tools').scrollIntoView();
    }else{
      if(id==='tools'||savedMode)allTools();
      const target=get(id);
      if(target?.tagName==='DETAILS'){target.open=true;target.scrollIntoView()}
    }
  }
  get('savedLink').onclick=e=>{if(location.hash==='#saved'){e.preventDefault();route()}};
  nav.querySelector('a[href="#tools"]').addEventListener('click',allTools);
  addEventListener('hashchange',route);filter();route();
})();
