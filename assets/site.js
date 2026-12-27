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
  const aliases={
    compress:'shrink photo jpeg jpg png size reduce kb mb picture compress chota chhota kam karo karna फोटो फ़ोटो इमेज साइज आकार छोटा कम करें करना घटाना संपीड़न',
    imagepdf:'photo pictures image images scan jpg png jpeg convert make create maker banana banao banaye फोटो फ़ोटो तस्वीर चित्र इमेज पीडीएफ पी डी एफ बनाएं बनाएँ बनाना',
    pdftoimage:'extract png photo image images picture pdf file convert download पीडीएफ पी डी एफ फोटो फ़ोटो चित्र इमेज पेज निकालें',
    word:'count english hindi words shabd ginti kitne शब्द गिनती गिनें संख्या काउंटर हिंदी',
    qr:'qrcode qr maker link क्यूआर कोड बनाएं',
    password:'strong random secure पासवर्ड मजबूत बनाएं',
    age:'birthday dob date of birth check umar umra janam tarikh aayu kitni hai उम्र आयु जन्म तिथि तारीख कितनी निकालें',
    json:'pretty print beautifier developer फॉर्मेटर सजाएं',
    case:'letters capital small uppercase lowercase अक्षर बड़े छोटे बदलें',
    imageresize:'photo scale dimensions pixel height resize width साइज आकार चौड़ाई ऊंचाई पिक्सेल फोटो फ़ोटो इमेज',
    percentage:'percent pratishat nikale kitna प्रतिशत परसेंट निकालें',
    metagenerator:'metadata description title page मेटा टैग जनरेटर',
    calculator:'math maths calculate hisab गणना कैलकुलेटर हिसाब जोड़ गुणा',
    youtube:'yt thumbnail image यूट्यूब थंबनेल',
    speech:'tts voice reader read aloud audio text suno बोलकर सुनें आवाज़ टेक्स्ट वॉइस',
    invoice:'bill receipt print maker बिल रसीद चालान',
    resume:'cv biodata bio data maker job रिज्यूमे बायोडाटा नौकरी',
    discount:'price sale bachat chhoot बचत छूट डिस्काउंट',
    gst:'tax जीएसटी टैक्स कर',
    emi:'loan kist किस्त ब्याज लोन ईएमआई',
    tip:'share पैसा बिल बांटें टिप',
    bmi:'weight height vajan बीएमआई वजन लंबाई',
    length:'meter metre distance inches cm ft लंबाई दूरी फीट मीटर इंच',
    temperature:'degrees celsius fahrenheit तापमान डिग्री सेल्सियस',
    datediff:'days between dates kitne din तारीख दिन अंतर कितने',
    random:'lottery number draw रैंडम नंबर संख्या',
    coin:'heads tails toss sikka सिक्का टॉस चित पट',
    dice:'roll pasa पासा',
    color:'colour rgb रंग कलर कोड',
    gradient:'colours gradient रंग ग्रेडिएंट बैकग्राउंड',
    imagebase64:'encode photo data uri इमेज बेस64',
    charcount:'letters length characters count अक्षर वर्ण संख्या गिनें',
    removeextra:'whitespace clean space खाली जगह हटाएं',
    reverse:'flip backwards ulta उल्टा लिखें टेक्स्ट',
    slug:'permalink short url लिंक स्लग',
    palindrome:'reverse check पैलिंड्रोम जांच',
    duplicateLines:'unique remove duplicate repeat लाइन दोहराव डुप्लिकेट हटाएं',
    wordfreq:'frequency repeat आवृत्ति बार गिनें',
    textsort:'alphabetical order क्रम सूची लगाएं',
    textrepeat:'repeat copy बार दोहराएं रिपीट',
    textdiff:'compare lines difference तुलना अंतर लाइन',
    markdown:'md preview मार्कडाउन एडिटर',
    urlencode:'url percent encode लिंक एनकोड',
    urldecode:'url decode लिंक डीकोड',
    base64encode:'base64 encode बेस64 एनकोड',
    base64decode:'base64 decode बेस64 डीकोड',
    uuid:'unique id identifier यूनिक आईडी',
    timestamp:'epoch time date unix समय तारीख',
    htmlencode:'escape html एचटीएमएल एनकोड',
    htmldecode:'unescape html एचटीएमएल डीकोड',
    jsonvalidate:'validator syntax checker errors त्रुटि जांच',
    regex:'regular expression pattern test रेगेक्स जांच',
    cssmin:'compress shrink css code सीएसएस छोटा करें',
    passwordstrength:'password strength check test पासवर्ड ताकत जांच चेक',
    keyworddensity:'keyword count कीवर्ड घनत्व',
    readability:'easy reading score पढ़ने आसानी स्तर',
    ogpreview:'open graph share social tags सोशल प्रीव्यू',
    utm:'campaign tracking link लिंक ट्रैकिंग',
    schema:'structured data json ld स्कीमा मार्कअप',
    robots:'crawl crawler robots रोबोट नियम',
    sitemap:'site map xml google साइटमैप साइट मैप',
    ytseo:'yt tags video seo title यूट्यूब वीडियो टैग एसईओ'
  };
  const normalize=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
  const index=cards.map(c=>normalize([c.querySelector('h3').textContent,c.querySelector('p').textContent,c.dataset.cat,aliases[c.dataset.id]||''].join(' ')).split(' '));
  const exactNames=new Map(cards.map(c=>[normalize(c.querySelector('h3').textContent),c]));
  let promoted=null;
  function searchTerms(raw){
    const text=normalize(raw);
    // Conversion direction matters even when the same two file types match.
    const parts=text.split(/ (?:to|se|ko|से|को) /);
    const isPdf=v=>/(?:^| )(?:pdf|पीडीएफ|पी डी एफ)(?: |$)/.test(v);
    const isImage=v=>/(?:^| )(?:photo|photos|image|images|png|jpe?g|फ़ोटो|फोटो|चित्र|तस्वीर|इमेज)(?: |$)/.test(v);
    let direction='';
    if(parts.length===2){
      if(isPdf(parts[0])&&isImage(parts[1]))direction='pdftoimage';
      if(isImage(parts[0])&&isPdf(parts[1]))direction='imagepdf';
    }
    const ignore=/^(?:to|se|ko|me|mein|kaise|badle|करें|कैसे|बदलें|से|को|में|की|के|का|free|online|tool|tools)$/;
    const terms=text.split(' ').filter(w=>w&&!ignore.test(w));
    return {direction,terms};
  }
  let group='All tools',savedMode=false;
  const views=[...document.querySelectorAll('[data-view]')];
  const setView=view=>{
    grid.classList.toggle('list',view==='list');
    views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  };
  setView(read('view','grid'));
  views.forEach(b=>b.onclick=()=>{setView(b.dataset.view);write('view',b.dataset.view)});
  function filter(){
    const {direction,terms:words}=searchTerms(query.value);
    const all=!savedMode&&group==='All tools'&&!words.length;
    get('clear').hidden=!query.value;
    get('more').hidden=!all;
    get('savedLink').classList.toggle('on',savedMode);
    cats.forEach(btn=>btn.setAttribute('aria-pressed',String(!savedMode&&group===btn.dataset.filter)));
    let count=0;
    cards.forEach((card,i)=>{
      const yes=(!savedMode||saved.has(card.dataset.id))&&(group==='All tools'||card.dataset.cat===group)&&(direction?card.dataset.id===direction:words.every(w=>index[i].some(term=>term.startsWith(w))));
      card.hidden=!yes;if(yes)count++;
    });
    // Move an exact title to the front for both keyboard and pointer users.
    const exact=exactNames.get(normalize(query.value));
    if(promoted&&promoted.card!==exact){
      grid.insertBefore(promoted.card,promoted.next);
      promoted=null;
    }
    if(exact&&!exact.hidden&&!promoted&&exact!==cards[0]){
      promoted={card:exact,next:exact.nextSibling};
      grid.prepend(exact);
    }
    if(all)title.innerHTML=original;
    else title.textContent=savedMode?'Saved tools':words.length?'Search results':group==='Calculators'||group==='Utilities'?group:group+' tools';
    get('total').textContent=all?'':String(count);
    get('empty').hidden=count!==0;
    const blank=savedMode&&!saved.size;
    get('emptyHead').textContent=blank?'No saved tools yet':'No matches found';
    get('emptyNote').textContent=blank?'Use the bookmark on any tool to keep it here.':'Try a different search or show all tools.';
  }
  const compact=window.matchMedia('(max-width: 550px)'),fullHint=query.placeholder;
  const resizeHint=()=>{query.placeholder=compact.matches?'Search '+cards.length+' tools':fullHint};
  resizeHint();compact.addEventListener?.('change',resizeHint);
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
    const first=grid.querySelector('.card:not([hidden])');
    if(searchTerms(query.value).terms.length&&first)first.querySelector('a').click();else get('tools').scrollIntoView();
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
      const target=id&&get(id);
      if(target?.tagName==='DETAILS'){target.open=true;target.scrollIntoView()}
    }
  }
  get('savedLink').onclick=e=>{if(location.hash==='#saved'){e.preventDefault();route()}};
  nav.querySelector('a[href="#tools"]').addEventListener('click',allTools);
  addEventListener('hashchange',route);filter();route();
})();
