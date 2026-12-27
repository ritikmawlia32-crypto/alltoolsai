// From the repository root, run with Node.js 20+ using node _checks/site.cjs
// Checks the site JavaScript against small DOM stubs. No network or browser required.
// Media conversion and other browser APIs still need separate integration testing.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
// Full checkout needs index.html, assets/tools.js, assets/site.js, sitemap.xml and tools/*.html.
// For a small download, use --core after the index.html path with both JavaScript files.
const path=require('node:path');
const file=process.argv.slice(2).find(a=>a!=='--core')||path.join(__dirname,'..','index.html'),html=fs.readFileSync(file,'utf8');
const root=path.dirname(file);
for(const resource of ['assets/tools.js','assets/site.js']){
 if(!fs.existsSync(path.join(root,resource)))throw new Error('Incomplete local copy. Fetch assets/tools.js and assets/site.js at the same revision as index.html. Use --core to skip individual tool page and sitemap checks.');
}
const engine = fs.readFileSync(path.join(root,'assets','tools.js'),'utf8');
const tests=[], test=(name,fn)=>tests.push([name,fn]);
const nodes=Object.create(null);
const node=id=>nodes[id]??=( { value:'',textContent:'',innerHTML:'',style:{},dataset:{},onclick:null,
   addEventListener(){}, click(){return this.onclick()}, querySelector:node, scrollIntoView(){} } );
const document={getElementById:node,addEventListener(){},querySelectorAll(){return []}};
const failures=[];
const ctx=vm.createContext({document,crypto:require('node:crypto').webcrypto,URL,console:{error(...args){failures.push(args)}}});
vm.runInContext(engine,ctx,{timeout:2000});
const conf=vm.runInContext('configs',ctx),cards=[...html.matchAll(/class="card" data-id="([^"]+)"/g)].map(x=>x[1]);
function reset(k) {
 for (const id of Object.keys(nodes)) if(!['panel','body','grid','search','close'].includes(id)) delete nodes[id];
 assert.ok(conf[k]);ctx.openTool(k);
}
function run(k,data,el='go'){
 reset(k); for(const [id,v] of Object.entries(data))node(id).value=v;
 if(el==='txt')node('txt').oninput();else node(el).click();
 return node('out').value||node('out').textContent||node('out').innerHTML
}
const home='https://ritikmawlia32-crypto.github.io/alltoolsai/';
const h=html.split('</head>')[0];
test('page URL in share previews',()=>assert.equal(h.match(/property="og:url" content="([^"]+)"/)?.[1],home));
test('canonical page URL',()=>assert.equal(h.match(/rel="canonical" href="([^"]+)"/)?.[1],home));
test('Google verification tag',()=>assert.match(h,/<meta name="google-site-verification" content="[^"]+"/));
test('At least 62 unique cards, matching the tool registry',()=>{assert.ok(cards.length >= 62);assert.deepEqual([...cards].sort(),Object.keys(conf).sort())});
test('all tool initializers, simulated page elements',()=>{for(const k of cards)reset(k);assert.deepEqual(failures,[])});
test('guide targets',()=>{const targets=[...html.matchAll(/data-tool-target="([^"]+)"/g)].map(x=>x[1]);assert.ok(targets.length>=6);for(const t of targets)assert.ok(cards.includes(t),t)});
test('main links',()=>{const ids=new Set([...html.split('<body')[1].matchAll(/\bid="([^"]+)"/g)].map(t=>t[1]));for (const [,ref] of html.split('<body')[1].matchAll(/href="#([^"]+)"/g))assert.ok(ref==='saved'||ids.has(ref)||ref==='home',ref)});
test('Hindi + English word count',()=>assert.match(run('word',{txt:'  Hello   world!\nनमस्ते\tभारत। '},'txt'),/^Words: 4 \|/));
test('empty word count',()=>assert.match(run('word',{txt:'  '},'txt'),/^Words: 0/));
test('Hindi word frequency',()=>assert.equal(run('wordfreq',{txt:'पानी पानी हवा'}),'पानी: 2\nहवा: 1'));
test('keyword density',()=>assert.equal(run('keyworddensity',{txt:'पेड़ हवा हवा Water',limit:'5'}),'Total words: 4\nहवा: 2 (50.00%)\nपेड़: 1 (25.00%)\nwater: 1 (25.00%)'));
test('regex results',()=>assert.equal(run('regex',{txt:'air22 car33',pattern:'[0-9]+'}),'Matches: 2\n22, 33'));
test('readability results',()=>assert.match(run('readability',{txt:'Hello world.'}),/^Words: 2\nSentences: 1\n/));
test('robots.txt format',()=>assert.equal(run('robots',{path:'/draft/',site:home+'sitemap.xml',block:'no'}),'User-agent: *\nDisallow: /draft/\nSitemap: '+home+'sitemap.xml\n'));
test('sitemap layout and XML entities',()=>{let x=run('sitemap',{urls:home+'?a=1&b=2\n'+home+'tools',freq:'weekly'});assert.equal(x.split('\n').length,5);assert.match(x,/a=1&amp;b=2/);assert.ok(x.endsWith('</urlset>'))});
test('meta tags with quotes and line breaks',()=>{let x=run('metagenerator',{titleText:'A & B',desc:'See "us"',url:home,keyword:'tools'});assert.equal(x.split('\n').length,7);assert.ok(x.includes('A &amp; B'));assert.ok(x.includes('See &quot;us&quot;'))});
test('share builder title and line breaks',()=>{let x=run('ogpreview',{t:'A "title"',img:'',d:'Free & useful',url:home});assert.equal(x.split('\n').length,5);assert.ok(x.includes('A &quot;title&quot;'));assert.ok(x.includes('Free &amp; useful'))});
test('Hindi sentences',()=>assert.match(run('word',{txt:'पानी है। हवा है।'} ,'txt'),/Sentences: 2$/));
test('empty keywords',()=>assert.equal(run('keyworddensity',{txt:'  ',limit:'5'}),'Enter some text.'));
test('simple markdown',()=>assert.equal(run('markdown',{txt:'# Test\nHello **bold** and *light*.'}),'<h1>Test</h1><br>Hello <b>bold</b> and <i>light</i>.'));
test('markdown text and code',()=>assert.equal(run('markdown',{txt:'Use `**bold**` & <test>'}),'Use <code>**bold**</code> &amp; &lt;test&gt;'));
test('YouTube checklist layout',()=>assert.match(run('ytseo',{titleText:'demo',tags:'',desc:'hi'}),/\n\nTitle length: 4\/100\nTags: 0/));
test('search in Hindi, English and Hinglish, both conversion directions and phone layout',()=>{
  const searchScript=fs.readFileSync(path.join(root,'assets','site.js'),'utf8');
  const list=[...html.matchAll(/<article class="card" data-id="(.*?)" data-cat="(.*?)">.*?<h3>(.*?)<\/h3><p>(.*?)<\/p>/g)].map(([,id,cat,name,desc])=>({
    dataset:{id,cat},querySelector:tag=>({textContent:tag==='h3'?name:desc})
  }));
  assert.equal(list.length,cards.length);
  const ui=new Map();
  const item=id=>{
    if(!ui.has(id))ui.set(id,{value:'',placeholder:'Long example',classList:{toggle(){}},setAttribute(){},addEventListener(){},
      querySelector:item,querySelectorAll:selector=>selector==='.card'?list:[]});
    return ui.get(id)
  };
  for(const card of list)Object.defineProperty(card,'nextSibling',{get(){return list[list.indexOf(this)+1]||null}});
  item('grid').insertBefore=(card,next)=>{
    list.splice(list.indexOf(card),1);
    list.splice(next?list.indexOf(next):list.length,0,card);
  };
  item('grid').prepend=card=>item('grid').insertBefore(card,list[0]);
  const media={matches:false,addEventListener(type,callback){if(type==='change')this.change=callback}};
  const doc={documentElement:{dataset:{}},getElementById:item,querySelector:item,querySelectorAll(){return []},addEventListener(){}};
  vm.runInNewContext(searchScript,{window:{matchMedia:()=>media},document:doc,location:{hash:''},addEventListener(){}},{timeout:1500});
  const box=item('search');
  media.matches=true;media.change();assert.equal(box.placeholder,'Search '+list.length+' tools');
  media.matches=false;media.change();assert.equal(box.placeholder,'Long example');
  function results(text){box.value=text;box.oninput();return list.filter(card=>!card.hidden).map(card=>card.dataset.id)}
  for(const [text,id] of [['फोटो से PDF','imagepdf'],['PDF से फोटो','pdftoimage'],['फोटो को पीडीएफ में कैसे बदलें','imagepdf'],['PDF to Image','pdftoimage'],['photo se pdf','imagepdf'],['JPG to PDF','imagepdf'],['PDF to PNG','pdftoimage'],['फ़ोटो से पीडीएफ','imagepdf'],['photo size kam','compress'],['शब्द','word'],['age','age'],['उम्र','age'],['प्रतिशत निकालें','percentage'],['qr code','qr'],['text to voice','speech'],['इसकाकोईमेलनहीं',undefined]])assert.equal(results(text)[0],id,text);
  assert.equal(results('pdf').length,2);
  assert.equal(results('').length,list.length);
  for(const c of [...list])assert.equal(results(c.querySelector('h3').textContent)[0],c.dataset.id,c.dataset.id);
  assert.deepEqual(results(''),cards);
});
if(!process.argv.includes('--core'))test('sitemap matches declared tool URLs',()=>{
  const xml=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
  const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  const anchors=[...html.matchAll(/class="card" data-id="([^"]+)"[^>]*><a href="(tools\/[\w-]+\.html)"/g)];
  assert.equal(anchors.length,cards.length);
  assert.deepEqual(urls.sort(),[home,...anchors.map(a=>home+a[2])].sort());
  const pageTitles=new Set();
  for(const [,id,href] of anchors){
    const content=fs.readFileSync(path.join(root,href),'utf8');
    assert.ok(content.includes('data-tool="'+id+'"'),href);
    assert.ok(content.includes('rel="canonical" href="'+home+href+'"'),href);
    assert.ok(content.includes('../assets/tools.js'),href);
    pageTitles.add(content.match(/<title>(.*?)<\/title>/)[1]);
  }
  assert.equal(pageTitles.size,cards.length);
});
let pass=0;
for(let [name,f] of tests){try{f();pass++}catch(e){console.log('FAIL',name, e.message.substring(0,130))}}
if(process.argv.includes('--core'))console.log('Core tests only. Skipped sitemap and individual HTML file inspection.');
console.log('Passed',pass,'/',tests.length);if(pass!==tests.length)process.exitCode=1
