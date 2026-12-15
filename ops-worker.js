const names=['神様の水槽','終末世界の歩き方','人類滅亡AI','後宮薬師の製薬帝国','ももかぐ','ダンジョンコア','南雲ダンジョン','1918年、バイエルン独立。','不倫・修羅場','テンプリオン','東京鬼ごっこ','作者ページ（作品未特定）'];
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const date=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function admin(req,env){return !!env.ADMIN_TOKEN&&env.ADMIN_TOKEN.length>=32&&req.headers.get('Authorization')==='Bearer '+env.ADMIN_TOKEN}
let schemaReady;
function ensureSchema(db){if(!schemaReady)schemaReady=db.batch([db.prepare('CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY,name TEXT NOT NULL,coins INTEGER NOT NULL,start_day TEXT NOT NULL,end_day TEXT NOT NULL)'),db.prepare('CREATE TABLE IF NOT EXISTS metrics(day TEXT NOT NULL,kind TEXT NOT NULL,label TEXT NOT NULL,n INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(day,kind,label))')]).catch(e=>{schemaReady=undefined;throw e});return schemaReady}
function same(req){return req.headers.get('Origin')===new URL(req.url).origin}
async function body(req){if(!same(req)||!req.headers.get('Content-Type')?.startsWith('application/json'))throw Error('request');const s=await req.text();if(s.length>2048)throw Error('size');return JSON.parse(s)}
export default {async fetch(req,env){
 const url=new URL(req.url),p=url.pathname;
 if(p.startsWith('/api/')){
  if(!env.OPS_DB)return json({enabled:false},503);
  try{
   if(p==='/api/ops/status'&&req.method==='GET'){await ensureSchema(env.OPS_DB);return json({enabled:true,version:'6.1'});}
   if(p==='/api/ops/event'&&req.method==='POST'){
    const x=await body(req);await ensureSchema(env.OPS_DB);let label='',n=1;
    if(x.type==='visit'){label=['x','youtube','kakuyomu','other','direct'].includes(x.source)?x.source:'other'}
    else if(x.type==='novel_click'){if(!Number.isInteger(x.world)||x.world<0||x.world>=names.length)return json({error:'world'},400);label=names[x.world]}
    else if(x.type==='draw'){if(![1,10].includes(x.n))return json({error:'draw'},400);n=x.n;label='all'}
    else return json({error:'type'},400);
    await env.OPS_DB.prepare('INSERT INTO metrics(day,kind,label,n) VALUES(?,?,?,?) ON CONFLICT(day,kind,label) DO UPDATE SET n=n+excluded.n').bind(date(),x.type,label,n).run();
    return json({ok:true});
   }
   if(p==='/api/ops/gifts'&&req.method==='GET'){
    await ensureSchema(env.OPS_DB);const r=await env.OPS_DB.prepare('SELECT id,name,coins,start_day,end_day FROM gifts WHERE start_day<=? AND end_day>=? ORDER BY start_day DESC LIMIT 100').bind(date(),date()).all();
    return json({gifts:r.results});
   }
   if(p==='/api/ops/admin/stats'&&req.method==='GET'){
    if(!admin(req,env))return json({error:'unauthorized'},401);await ensureSchema(env.OPS_DB);
    const r=await env.OPS_DB.prepare("SELECT day,kind,label,n FROM metrics WHERE day>=date(?, '-89 days') ORDER BY day DESC,kind,label").bind(date()).all();return json({metrics:r.results,notice:'任意参加のブラウザ申告イベント。人数・読了数ではなく、重複や不正送信を含み得る参考値。'});
   }
   if(p==='/api/ops/admin/gifts'&&req.method==='POST'){
    if(!admin(req,env))return json({error:'unauthorized'},401);await ensureSchema(env.OPS_DB);
    const g=await body(req),validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
    if(typeof g.name!=='string'||g.name.trim().length<1||g.name.length>100||!Number.isSafeInteger(g.coins)||g.coins<1||g.coins>100000||!validDate(g.start)||!validDate(g.end)||g.start>g.end)return json({error:'invalid gift'},400);
    const id=crypto.randomUUID();await env.OPS_DB.prepare('INSERT INTO gifts(id,name,coins,start_day,end_day) VALUES(?,?,?,?,?)').bind(id,g.name,g.coins,g.start,g.end).run();return json({ok:true,id},201);
   }

   if(p==='/api/ops/admin/overview'&&req.method==='GET'){
    if(!admin(req,env))return json({error:'unauthorized'},401);
    await ensureSchema(env.OPS_DB);
    await env.OPS_DB.batch([
     env.OPS_DB.prepare("CREATE TABLE IF NOT EXISTS mgos_content(game TEXT NOT NULL,kind TEXT NOT NULL,content TEXT NOT NULL,updated_at TEXT NOT NULL,PRIMARY KEY(game,kind))"),
     env.OPS_DB.prepare("CREATE TABLE IF NOT EXISTS mgos_audit(id TEXT PRIMARY KEY,action TEXT NOT NULL,created_at TEXT NOT NULL)")
    ]);
    const [g,c,a]=await env.OPS_DB.batch([
     env.OPS_DB.prepare("SELECT id,name,coins,start_day,end_day FROM gifts ORDER BY start_day DESC LIMIT 100"),
     env.OPS_DB.prepare("SELECT game,kind,content,updated_at FROM mgos_content ORDER BY game,kind"),
     env.OPS_DB.prepare("SELECT action,created_at FROM mgos_audit ORDER BY created_at DESC LIMIT 50")
    ]);
    return json({gifts:g.results,content:c.results,audit:a.results});
   }
   if(p==='/api/ops/admin/content'&&req.method==='POST'){
    if(!admin(req,env))return json({error:'unauthorized'},401);
    const v=await body(req);
    if(!['gacha','politics','all'].includes(v.game)||!['notice','faq'].includes(v.kind)||typeof v.content!=='string'||v.content.length>1200)return json({error:'invalid content'},400);
    await env.OPS_DB.batch([
     env.OPS_DB.prepare("CREATE TABLE IF NOT EXISTS mgos_content(game TEXT NOT NULL,kind TEXT NOT NULL,content TEXT NOT NULL,updated_at TEXT NOT NULL,PRIMARY KEY(game,kind))"),
     env.OPS_DB.prepare("CREATE TABLE IF NOT EXISTS mgos_audit(id TEXT PRIMARY KEY,action TEXT NOT NULL,created_at TEXT NOT NULL)")
    ]);
    const now=new Date().toISOString();
    await env.OPS_DB.batch([
     env.OPS_DB.prepare("INSERT INTO mgos_content(game,kind,content,updated_at) VALUES(?,?,?,?) ON CONFLICT(game,kind) DO UPDATE SET content=excluded.content,updated_at=excluded.updated_at").bind(v.game,v.kind,v.content,now),
     env.OPS_DB.prepare("INSERT INTO mgos_audit(id,action,created_at) VALUES(?,?,?)").bind(crypto.randomUUID(),'content:'+v.game+':'+v.kind,now)
    ]);
    return json({ok:true});
   }
   return json({error:'not found'},404);
  }catch{return json({error:'request failed'},400)}
 }
 const res=await env.ASSETS.fetch(req);
 if((p==='/'||p==='/index.html')&&res.headers.get('content-type')?.includes('text/html')){
  const patched=new HTMLRewriter().on('body',{element(e){e.append('<script src="/ops-v61.js?v=6.1.1" defer></script>',{html:true})}}).transform(res);
  const headers=new Headers(patched.headers);headers.set('Cache-Control','no-cache, must-revalidate');headers.set('X-Game-Version','6.1.1');headers.delete('content-length');headers.delete('etag');
  return new Response(patched.body,{status:patched.status,headers});
 }
 return res;
}};