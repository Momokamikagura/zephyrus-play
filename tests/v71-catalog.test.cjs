const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
const index=fs.readFileSync('index.html','utf8');
const baseSource='const WORLDS='+index.match(/const WORLDS=(\[.*?\]);/s)[1]+';const CARDS='+index.match(/const CARDS=(\[.*?\]);/s)[1]+';const IMAGE_ASSETS=Object.fromEntries(CARDS.map(c=>[c.art,\'data:image/png;base64,AA==\']));IMAGE_ASSETS[\'keyvisual.webp\']=\'data:image/png;base64,AA==\';globalThis.MOMOKAGU_AUTHOR_ART=Object.fromEntries(Array.from({length:6},(_,i)=>[\'c\'+(252+i),\'data:image/webp;base64,AA==\']));';
const manifest='globalThis.MOMOKAGU_V70_ART={ready:false,assets:{}};';
const input=[baseSource,fs.readFileSync('collection-v70-catalog.js','utf8'),manifest,fs.readFileSync('collection-v62-game.js','utf8')].join('\n');
function run(query,storage,ready=false,packs=[]){
 const ids=new Map();class Element{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.dataset={};this.style={setProperty(){}};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.value='';this.hidden=false;this.checked=false;this.open=false;this.textContent='';this.innerHTML='';}
  querySelector(){return new Element()}querySelectorAll(){return []} append(...x){this.children.push(...x)}appendChild(x){this.append(x);return x}replaceChildren(...x){this.children=x;this.value=x[0]?.value??this.value}insertAdjacentHTML(){}insertAdjacentElement(a,x){ids.set(x.id,x)}remove(){}setAttribute(){}removeAttribute(){}addEventListener(){}focus(){}scrollIntoView(){}showModal(){this.open=true}close(){this.open=false}getContext(){return {createLinearGradient(){return {addColorStop(){}}},fillRect(){},strokeRect(){},fillText(){}}}toDataURL(){return 'data:image/png;base64,AA=='}
 }
 const get=id=>{if(!ids.has(id))ids.set(id,new Element());return ids.get(id)};const doc={body:new Element(),head:new Element(),querySelector(){return new Element()},querySelectorAll(q){return q==='#exchange .panel'?[new Element(),new Element()]:[]},getElementById:get,createElement:t=>new Element(t),addEventListener(){},activeElement:new Element()};
 const win={matchMedia:()=>({matches:true}),scrollTo(){}};
 const context=vm.createContext({document:doc,window:win,location:{search:query},URLSearchParams,Option:class{constructor(text,value){this.textContent=text;this.value=String(value)}},crypto,Intl,Date,console,setTimeout(){return 1},clearTimeout(){},setInterval(){},fetch:async()=>({ok:false}),localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},confirm:()=>true});
 context.MOMOKAGU_EXPANSION_PACKS=packs;
 vm.runInContext(ready?input.replace(manifest,`globalThis.MOMOKAGU_V70_ART={ready:true,assets:Object.fromEntries(Array.from({length:243},(_,i)=>['c'+(i+258),'/assets/v70/c'+(i+258)+'.webp']))};`):input,context);return {context,eval:s=>vm.runInContext(s,context),get};
}
const storage=new Map();let base=run('',storage);assert.equal(base.eval('CARDS.length'),257);base.eval('state.owned.c001=3;state.coins=999;save()');let p=run('?v70preview=1',storage);assert.equal(p.eval('CARDS.length'),500);assert.equal(p.eval('WORLDS.length'),15);assert.equal(p.eval('state.coins'),3000);assert.equal(p.eval('new Set(CARDS.map(c=>c.id)).size'),500);assert.equal(p.eval('CARDS.filter(c=>c.event).length'),40);assert.equal(p.eval('R.length'),12);assert.equal(p.eval('CARDS.filter(c=>!c.event).length'),460);
p.eval("go('book');$('bookCategory').value='city';renderBook()");assert.equal(p.get('bookGrid').children.length,60);p.eval("$('bookCategory').value='heritage';renderBook()");assert.equal(p.get('bookGrid').children.length,42);p.eval("go('exchange');$('shopCategory').value='heritage';renderShop()");assert.equal(p.get('shopGrid').children.length,42);
assert.equal(p.eval("chosenCards(13).length"),60);assert.equal(p.eval("chosenCards(14).length"),42);assert.equal(p.eval("eventPool('newyear',false,'2027-01-01').length"),20);assert.equal(p.eval("drawPool(0,-1,false).reduce((a,b)=>a+b.p,0)"),100);
assert(p.eval("state.owned=Object.fromEntries(CARDS.filter(c=>c.no<=257).map(c=>[c.id,1]));titleDefs.find(t=>t.id==='collect-v63-257').ok()"));assert(!p.eval("titleDefs.find(t=>t.id==='collect-v70-500').ok()"));p.eval("state.owned={};state.coins=3000;go('home');choose(13);pull(10)");assert.equal(p.eval("state.draws"),10);assert(p.eval("pending.every(x=>x.c.w===13)"));assert(p.eval("rank(pending[9].c.r)>=rank('SR')"));assert.equal(run('',storage).eval('state.coins'),999);assert.equal(run('',storage).eval('state.owned.c001'),3);
let real=run('',storage,true);assert.equal(real.eval('CARDS.length'),500);assert.equal(real.eval('KEY'),'momokagu-collection-v4');assert.equal(real.eval('state.owned.c001'),3);assert.equal(real.eval('state.coins'),999);assert.equal(run('?v70preview=1',storage,true).eval('KEY'),'momokagu-collection-v70-preview-v1');
console.log('PASS: baseline 257, preview 500, 15 groups, 40 limited cards, 460 regular, all 12 rarities, filters, old title, save isolation, event, 10-pull, guarantee');


// Expansion regression: production manifests are data-only and every declared card is drawn by the core game.
const actualPacksContext=vm.createContext({});
vm.runInContext(fs.readFileSync('collection-expansions.js','utf8').replace('export default','globalThis.packs='),actualPacksContext);
const actualPacks=actualPacksContext.packs;
assert(Array.isArray(actualPacks));
const actual=run('',new Map(),true,actualPacks);
assert.equal(actual.eval('expansionLoaded.length'),actualPacks.length);
assert.equal(actual.eval('CARDS.length'),500+actualPacks.reduce((n,p)=>n+p.cards.length,0));
for(const pack of actualPacks)for(const c of pack.cards){const b=fs.readFileSync('.'+pack.assets[c.id]);assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');}
function sampleCard(n,w,r){return{id:'c'+n,no:n,w,r,name:'Expansion '+n,desc:'Test illustration',art:'c'+n+'.webp',kind:'illustration',category:'city'}}
function samplePack(id,cards,worlds=[]){return{id,ready:true,worlds,cards,assets:Object.fromEntries(cards.map(c=>[c.id,'/assets/expansions/'+c.id+'.webp']))}}
const world={name:'追加テスト都市',desc:'追加バナーの確認',color:'#123456',url:'',art:'c501.webp'};
const good=samplePack('test-one',[sampleCard(501,15,'C'),sampleCard(502,15,'SR')],[world]);
const bad=samplePack('test-bad',[sampleCard(503,16,'C')],[{...world,name:'保証なし',art:'c503.webp'}]);
const more=samplePack('test-two',[sampleCard(503,13,'UC')]);
const expanded=run('',storage,true,[good,bad,more]);
assert.equal(expanded.eval('CARDS.length'),503);assert.equal(expanded.eval('WORLDS.length'),16);
assert.equal(expanded.eval('expansionLoaded.length'),2);
assert.equal(expanded.eval('chosenCards(13).length'),61);
assert.equal(expanded.eval('chosenCards(15).length'),2);
assert.equal(expanded.eval("drawPool(0,-1,false).reduce((a,b)=>a+b.p,0)"),100);
assert.equal(expanded.eval("state.coins"),999);
expanded.eval("state.coins=3000;choose(15);pull(10)");assert.equal(expanded.eval('state.draws'),10);
assert(expanded.eval("pending.every(x=>x.c.no===501||x.c.no===502)"));
assert.equal(expanded.eval("pending[9].c.no"),502);
expanded.eval("state.owned.c1001=2;state.history.unshift('c1001');save()");
const oldPack=run('',storage,true);
assert.equal(oldPack.eval('CARDS.length'),500);
assert.equal(oldPack.eval('state.owned.c1001'),2);
assert.equal(oldPack.eval('state.history[0]'),'c1001');
const broken=samplePack('broken',[sampleCard(501,13,'C')]);broken.assets.c501='/wrong.webp';
assert.equal(run('',new Map(),true,[broken]).eval('CARDS.length'),500);
const dup=samplePack('duplicate',[sampleCard(500,13,'C')]);assert.equal(run('',new Map(),true,[dup]).eval('CARDS.length'),500);
const safeRun=run('',new Map(),true,[good]);safeRun.eval("const originalPick=pick;pick=()=>{throw Error('test')};pull(10)");
assert.equal(safeRun.eval('state.coins'),3000);assert.equal(safeRun.eval('state.draws'),0);assert.equal(safeRun.eval('busy'),false);
console.log('PASS: 500 baseline, append-only packs, rejected pack isolation, new banner/guarantee, future save preservation, draw recovery');
