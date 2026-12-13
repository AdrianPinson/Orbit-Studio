const send=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'private,no-store'}})
const stages=['Applied','Assessment','Interview','Offer','Rejected','Review','Accepted','Withdrawn']
const hex=v=>typeof v==='string'&&/^[a-f0-9]{12,30}$/.test(v)
const day=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))
const valid=r=>r&&hex(r.id)&&hex(r.source)&&[r.company,r.role].every(v=>typeof v==='string'&&v.trim()&&v.length<=220)&&stages.includes(r.stage)&&day(r.applied)&&day(r.updated)&&r.updated>=r.applied
// Service calls rely on the private site's access gate. Never enable on a public site.
export async function imports(req,db,owner){
 const service=!owner&&!req.headers.has('origin')&&!req.headers.has('sec-fetch-site')&&req.headers.get('X-Orbit-Service')==='mail-v1'
 if(!service&&!owner)return send({},401)
 if(req.method==='GET')return send((await db.prepare('SELECT * FROM application_mail ORDER BY updated DESC').all()).results)
 if(req.method!=='POST'||!service||req.headers.get('content-type')!=='application/json')return send({},403)
 const rows=await req.json().catch(()=>null)
 if(!Array.isArray(rows)||!rows.length||rows.length>60||!rows.every(valid))return send({},422)
 const stmt=db.prepare('INSERT INTO application_mail(id,company,role,stage,applied,updated,source) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET stage=excluded.stage,updated=excluded.updated,source=excluded.source,role=excluded.role WHERE excluded.updated>=application_mail.updated AND excluded.source<>application_mail.source')
 const res=await db.batch(rows.map(r=>stmt.bind(r.id,r.company,r.role,r.stage,r.applied,r.updated,r.source)))
 return send({changed:res.reduce((n,v)=>n+v.meta.changes,0)})
}
export async function analytics(url,repos){
 const repo=repos[Number(url.searchParams.get('repo'))]
 if(typeof repo!=='string')return send({},400)
 const start=new Date(Date.now()-366*86400000).toISOString()
 async function pages(type,params){
  let rows=[],partial=false
  for(let page=1;page<=3;page++){
   const response=await fetch('https://api.github.com/repos/example-owner/'+repo+'/'+type+'?per_page=100&page='+page+'&'+params,{headers:{'User-Agent':'OrbitStudio'},signal:AbortSignal.timeout(12000)})
   if(!response.ok)throw Error()
   const batch=await response.json()
   rows.push(...batch)
   partial=batch.length===100&&!!response.headers.get('link')?.includes('rel="next"')
   if(!partial)break
  }
  return {rows,partial}
 }
 const [c,p]=await Promise.all([pages('commits','since='+start),pages('pulls','state=closed&sort=updated&direction=desc')])
 return send({commits:c.rows.map(x=>x.commit.committer.date.slice(0,10)),merges:p.rows.filter(x=>x.merged_at>=start).map(x=>[x.merged_at.slice(0,10),x.number,x.title]),partial:c.partial||p.partial})
}
