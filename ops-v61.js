'use strict';
(function(){
if(typeof CARDS==='undefined'||typeof state==='undefined')return;
const el=(tag,t)=>{let e=document.createElement(tag);if(t!=null)e.textContent=t;return e};
const btn=(t,f)=>{let b=el('button',t);b.type='button';b.onclick=f;return b};
const panel=(id,title)=>{let d=el('div');d.id=id;d.className='panel';d.append(el('h2',title));return d};
let enabled=false, gifts=[], loaded=false;
const optKey='momokagu-ops-consent-v1';
function consent(){try{return localStorage.getItem(optKey)==='yes'}catch{return false}}
function report(data){if(!enabled||!consent())return;try{let s=JSON.stringify(data);if(navigator.sendBeacon&&navigator.sendBeacon('/api/ops/event',new Blob([s],{type:'application/json'})))return;fetch('/api/ops/event',{method:'POST',headers:{'Content-Type':'application/json'},body:s,keepalive:true}).catch(()=>{})}catch{}}
let visited=false;
function visit(){if(visited||!enabled||!consent())return;visited=true;try{if(sessionStorage.getItem('momokagu-ops-visit'))return;sessionStorage.setItem('momokagu-ops-visit','1')}catch{}let h='';try{h=new URL(document.referrer).hostname}catch{}const source=!h?'direct':/^(x\.com|twitter\.com|t\.co)$/.test(h)?'x':/(^|\.)youtube\.com$|^youtu\.be$/.test(h)?'youtube':/(^|\.)kakuyomu\.jp$/.test(h)?'kakuyomu':'other';report({type:'visit',source})}
const policy=panel('opsPolicy','利用規約・プライバシー');
let a=el('a','利用規約・プライバシーポリシー（案）');a.href='/rules-v61.html';a.target='_blank';a.rel='noopener';policy.append(a,el('p','統計の送信は任意です。拒否してもゲーム・報酬は変わりません。外部サイトでの読書や評価は追跡しません。'));
const checkbox=el('input');checkbox.type='checkbox';checkbox.checked=consent();checkbox.onchange=()=>{try{localStorage.setItem(optKey,checkbox.checked?'yes':'no')}catch{checkbox.checked=false}if(checkbox.checked)visit()};
let lab=el('label','利用状況の集計に協力する（任意） ');lab.prepend(checkbox);policy.append(lab);$('more').prepend(policy);
const gift=panel('opsGifts','運営からのプレゼント');$('home').append(gift);
const daily=panel('opsDaily','毎日のミッション');$('missions').prepend(daily);
const oldDetail=detail;detail=function(c,shop=false){oldDetail(c,shop);let link=$('dialogBody').querySelector('a');if(link)link.dataset.opsWorld=String(c.w)};
const oldWorlds=renderWorlds;renderWorlds=function(){oldWorlds();$('worlds').querySelectorAll('.world a').forEach((a,i)=>a.dataset.opsWorld=String(i))};
document.addEventListener('click',e=>{let a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented)return;try{let u=new URL(a.href);if(u.hostname!=='kakuyomu.jp')return;let w=a.dataset.opsWorld;let i=w!==undefined?Number(w):WORLDS.findIndex(v=>v.url===a.href&&u.pathname.startsWith('/works/'));report({type:'novel_click',world:u.pathname.startsWith('/works/')&&i>=0&&i<11?i:11})}catch{}},true);
selectable=function(c){return !c.event};
const oldRefresh=refresh,oldPull=pull,oldEvent=renderEvent;
function keyFor(k){return 'ops-event-'+k+'-'+day().slice(0,4)}
function tally(k){let prefix=keyFor(k)+'-count-';let key=Object.keys(state.claimed).find(x=>x.startsWith(prefix));return {prefix,key,n:key?Math.max(0,Number(key.slice(prefix.length))||0):0}}
pull=function(n,ticket=null,override=null){let selected=override??(ticket==='xmas'||ticket==='newyear'?ticket+':current':ticket?-1:banner),before=state.draws;oldPull(n,ticket,override);let delta=state.draws-before;if(delta!==n)return;report({type:'draw',n});state.claimed['ops-draw-'+day()]=true;if(typeof selected==='string'){let k=selected.split(':')[0],v=tally(k);if(v.key)delete state.claimed[v.key];state.claimed[v.prefix+(v.n+n)]=true}save();refresh()};
renderEvent=function(){oldEvent();for(let k of ['xmas','newyear']){let st=eventStatus(k);if(!st.active)continue;let d=el('div');d.className='panel';let v=tally(k);d.append(el('h3',eventDefs[k].label+' 累計報酬'),el('p','開催年の召喚 '+fmt(v.n)+' 回'));for(let threshold of [30,100]){let id=keyFor(k)+'-free-'+threshold;let b=btn(threshold+'回達成：無料10連',()=>{let selected=k+':'+(st.cards.length?'current':'revival');if(busy||state.claimed[id]||tally(k).n<threshold||!chosenCards(selected).length)return;state.claimed[id]=true;state.coins+=1000;let before=state.draws;pull(10,null,selected);if(state.draws===before){state.coins-=1000;delete state.claimed[id];save();refresh()}});b.disabled=busy||!!state.claimed[id]||v.n<threshold;if(state.claimed[id])b.textContent=threshold+'回：受取済み';d.append(b)}$('eventPanel').append(d)}};
function renderExtra(){gift.replaceChildren(el('h2','運営からのプレゼント'));if(!loaded){gift.append(el('p','配布情報を確認中'));}else if(!enabled){gift.append(el('p','現在、サーバー配布は準備中です。'));}else if(!gifts.length){gift.append(el('p','現在受取可能なプレゼントはありません。'));}else{for(let g of gifts){let d=el('div');d.className='mission';d.append(el('span',g.name+'：'+fmt(g.coins)+' C（'+g.end_day+'まで）'));let id='ops-gift-'+g.id,b=btn(state.claimed[id]?'受取済み':'受け取る',()=>{if(state.claimed[id]||busy||day()<g.start_day||day()>g.end_day)return;state.claimed[id]=true;state.coins+=g.coins;save();refresh();notify('プレゼントを受け取りました')});b.disabled=busy||!!state.claimed[id]||day()>g.end_day;d.append(b);gift.append(d)}}daily.replaceChildren(el('h2','毎日のミッション'));for(let [name,key,ok,coins] of [['ログインボーナスを受け取る','login',!!state.days[day()],500],['ガチャを1回以上遊ぶ','draw',!!state.claimed['ops-draw-'+day()],300]]){let id='ops-daily-'+day()+'-'+key,b=btn(name+' ＋'+coins+' C',()=>{if(busy||!ok||state.claimed[id])return;state.claimed[id]=true;state.coins+=coins;save();refresh()});b.disabled=busy||!ok||!!state.claimed[id];if(state.claimed[id])b.textContent=name+'：受取済み';daily.append(b)}}
refresh=function(){oldRefresh();renderExtra()};
async function load(){try{let r=await fetch('/api/ops/gifts',{cache:'no-store'});if(!r.ok)throw Error();let x=await r.json();gifts=Array.isArray(x.gifts)?x.gifts:[];enabled=true;visit()}catch{enabled=false;gifts=[]}loaded=true;renderExtra()}
refresh();load();document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
})();