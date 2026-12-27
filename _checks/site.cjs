// From the repository root, run with Node.js 20+ using node _checks/site.cjs
// Checks the inline JavaScript against small DOM stubs. No network or browser required.
// Media conversion and other browser APIs still need separate integration testing.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
// Keep index.html, assets/tools.js and tools/*.html together when testing a checkout.
const path=require('node:path');
const file=process.argv[2]||path.join(__dirname,'..','index.html'),html=fs.readFileSync(file,'utf8');
const root=path.dirname(file);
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
test('sitemap matches declared tool URLs',()=>{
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
console.log('Passed',pass,'/',tests.length);if(pass!==tests.length)process.exitCode=1
