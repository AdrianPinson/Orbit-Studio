import {audit} from './audit.mjs'
import {career} from "./phase4.mjs"
import {imports,analytics} from "./phase3.mjs"
const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'private, no-store'}})
const repos=['Banker','WorldTemps','Card-War-Game-Simulation']
async function changes(repo){
 const res=await fetch('https://api.github.com/repos/example-owner/'+repo+'/pulls?state=closed&sort=updated&direction=desc&per_page=30',{headers:{'User-Agent':'OrbitStudio','Accept':'application/vnd.github+json'},signal:AbortSignal.timeout(8500)})
 if(!res.ok)throw Error('Unavailable')
 return (await res.json()).filter(p=>p.merged_at).sort((a,b)=>b.merged_at.localeCompare(a.merged_at)).slice(0,5).map(p=>({number:p.number,title:p.title.slice(0,180),date:p.merged_at.slice(0,10),author:p.user?.login||'Unknown'}))
}
export async function api(req,env){
 const owner=req.headers.get('oai-authenticated-user-id'),url=new URL(req.url)
 if(["/api/discovery","/api/coaching"].includes(url.pathname))return career(req,env.DB,owner)
 if(url.pathname==="/api/imports")return imports(req,env.DB,owner)
 if(!owner)return reply({error:'Sign in required'},401)
 try{
 if(url.pathname==="/api/audit"&&req.method==="GET")return await audit(url,repos,reply)
 if(url.pathname==="/api/analytics")return await analytics(url,repos)
 if(url.pathname==='/api/activity'&&req.method==='GET'){
  const results=await Promise.allSettled(repos.map(changes))
  return reply(results.map(r=>r.status==='fulfilled'?r.value:null))
 }
 if(url.pathname!=='/api/workspace')return reply({},404)
 const db=env.DB
 if(req.method==='GET'){
  const row=await db.prepare('SELECT body,revision,updated FROM workspace WHERE owner=?').bind(owner).first()
  return reply(row?{state:JSON.parse(row.body),revision:row.revision,updated:row.updated}:{revision:0})
 }
 if(req.method!=='PUT')return reply({},405)
 if(req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply({},403)
 const raw=await req.text()
 if(new TextEncoder().encode(raw).length>750000)return reply({},413)
 let input
 try{input=JSON.parse(raw)}catch{return reply({},400)}
 const {state,revision}=input||{}
 if(!Number.isSafeInteger(revision)||revision<0||!['wins','req','drafts','tasks','answers','terms','courses'].every(k=>Array.isArray(state?.[k]))||!state.drafts.length)return reply({},422)
 const body=JSON.stringify(state),now=Date.now()
 const result=revision===0?
 await db.prepare('INSERT OR IGNORE INTO workspace(owner,revision,body,updated) VALUES(?,1,?,?)').bind(owner,body,now).run():
 await db.prepare('UPDATE workspace SET body=?,revision=revision+1,updated=? WHERE owner=? AND revision=?').bind(body,now,owner,revision).run()
 return result.meta.changes===1?reply({revision:revision+1,updated:now}):reply({},409)
 }catch{return reply({error:'Service unavailable'},503)}
}
