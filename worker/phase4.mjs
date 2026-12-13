const send=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'private,no-store'}})
const valid=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n
function lead(j){
 if(!j||!['company','role','location','project'].every(k=>valid(j[k],180))||!valid(j.notes,1200)||!valid(j.question,400)||!valid(j.url,800))return false
 try{let u=new URL(j.url);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}
}
export async function career(req,db,owner){
 const url=new URL(req.url),feed=url.pathname==='/api/discovery'
 const worker=!owner&&!req.headers.has('origin')&&!req.headers.has('sec-fetch-site')&&req.headers.get('X-Orbit-Service')==='career-v1'
 if(!worker&&!owner)return send({},401)
 if(req.method==='GET'){
  if(feed){
   const row=await db.prepare("SELECT payload FROM discovery WHERE id='daily'").first()
   return send(row?JSON.parse(row.payload):{jobs:[]})
  }
  const list=worker?await db.prepare('SELECT id,request FROM coaching WHERE result IS NULL ORDER BY created LIMIT 20').all():
    await db.prepare('SELECT id,request,result,created FROM coaching WHERE owner=? ORDER BY created DESC LIMIT 60').bind(owner).all()
  return send({reviews:list.results.map(r=>({...r,request:JSON.parse(r.request),result:r.result?JSON.parse(r.result):null}))})
 }
 if(req.method!=='POST'||req.headers.get('content-type')!=='application/json'||(!worker&&req.headers.get('origin')!==url.origin))return send({},403)
 const data=await req.json().catch(()=>null)
 if(!data||JSON.stringify(data).length>70000)return send({},400)
 if(feed){
  if(!worker)return send({},403)
  if(!Array.isArray(data.jobs)||!data.jobs.length||data.jobs.length>25||!data.jobs.every(lead)||new Set(data.jobs.map(j=>j.url)).size!==data.jobs.length)return send({},422)
  const payload={jobs:data.jobs,checked:Date.now()}
  await db.prepare("INSERT OR REPLACE INTO discovery(id,payload) VALUES('daily',?)").bind(JSON.stringify(payload)).run()
  return send({count:data.jobs.length})
 }
 if(worker){
  if(!valid(data.id,50)||!valid(data.feedback,1500)||!valid(data.suggestion,750))return send({},422)
  const r=await db.prepare('UPDATE coaching SET result=? WHERE id=? AND result IS NULL').bind(JSON.stringify({feedback:data.feedback,suggestion:data.suggestion}),data.id).run()
  return send({changed:r.meta.changes})
 }
 if(data.remove&&valid(data.remove,50)){
  await db.prepare('DELETE FROM coaching WHERE id=? AND owner=?').bind(data.remove,owner).run()
  return send({removed:true})
 }
 if(!['Interview','Résumé'].includes(data.kind)||!valid(data.title,220)||!valid(data.context,2500)||!valid(data.text,4000))return send({},422)
 const {kind,title,context,text}=data,id=crypto.randomUUID()
 await db.prepare('INSERT INTO coaching(id,owner,created,request) VALUES(?,?,?,?)').bind(id,owner,Date.now(),JSON.stringify({kind,title,context,text})).run()
 return send({id})
}
