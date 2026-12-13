import {api} from './worker/api.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const sqlite=new DatabaseSync(':memory:')
sqlite.exec(readFileSync('drizzle/0000_square_black_cat.sql','utf8'))
const DB={prepare:sql=>({bind:(...args)=>({first:()=>sqlite.prepare(sql).get(...args),run:()=>({meta:sqlite.prepare(sql).run(...args)})})})}
const origin='https://orbit.example'
function call(id,revision,role='sample',site=origin){
 const headers={'content-type':'application/json',origin:site}
 if(id)headers['oai-authenticated-user-id']=id
 const state={role,wins:[],req:[],drafts:[{}],tasks:[],answers:[],terms:[],courses:[]}
 return api(new Request(origin+'/api/workspace',{headers,...revision===undefined?{}:{method:'PUT',body:JSON.stringify({revision,state})}}),{DB})
}
assert.equal((await call(null)).status,401)
assert.equal((await call('a',0,'x','https://other.example')).status,403)
assert.equal((await call('a',0)).status,200)
assert.equal((await call('a',0)).status,409)
assert.equal((await (await call('b')).json()).revision,0)
assert.equal((await call('b',0,'second')).status,200)
assert.equal((await call('a',1,'latest')).status,200)
assert.equal((await call('a',1,'stale')).status,409)
assert.equal((await (await call('a')).json()).state.role,'latest')
assert.equal((await (await call('b')).json()).state.role,'second')
global.fetch=async url=>url.includes('Banker')?Response.json([{number:7,title:'snapshot',merged_at:'2026-12-01',user:{login:'owner'}},{number:8,merged_at:null}]):new Response(null,{status:403})
const activity=await api(new Request(origin+'/api/activity',{headers:{'oai-authenticated-user-id':'a'}}),{DB})
const items=await activity.json()
assert.equal(items[0].length,1);assert.equal(items[1],null)
console.log('Verified ownership, conflicts, origin checks and partial GitHub failures')
import {readdirSync} from 'node:fs'
sqlite.exec(readFileSync('drizzle/'+readdirSync('drizzle').find(f=>f.startsWith('0001')),'utf8'))
DB.batch=async queries=>queries.map(q=>q.run())
const rec={id:'abcdef12345678',company:'Sample',role:'Intern',stage:'Applied',source:'abcdef12345678',updated:'2026-11-20',applied:'2026-11-20'}
const post=async row=>api(new Request(origin+'/api/imports',{method:'POST',headers:{'content-type':'application/json','X-Orbit-Service':'mail-v1'},body:JSON.stringify([row])}),{DB})
assert.equal((await (await post(rec)).json()).changed,1)
assert.equal((await (await post(rec)).json()).changed,0)
assert.equal((await post({...rec,stage:'Bogus'})).status,422)
assert.equal((await (await post({...rec,stage:'Assessment',source:'abcdef12345679',updated:'2026-11-21'})).json()).changed,1)
assert.equal((await (await post(rec)).json()).changed,0)
console.log('Passed Gmail deduplication and stage updates')
sqlite.exec(readFileSync('drizzle/'+readdirSync('drizzle').find(f=>f.startsWith('0002')),'utf8'))
const careerDB={prepare:sql=>({bind:(...args)=>({all:()=>({results:sqlite.prepare(sql).all(...args)}),run:()=>({meta:sqlite.prepare(sql).run(...args)})}),first:()=>sqlite.prepare(sql).get(),all:()=>({results:sqlite.prepare(sql).all()})})}
const career=(path,actor,body)=>api(new Request(origin+'/api/'+path,{headers:{'content-type':'application/json',...(actor==='service'?{'X-Orbit-Service':'career-v1'}:{'oai-authenticated-user-id':actor,origin})},...body?{method:'POST',body:JSON.stringify(body)}:{}}),{DB:careerDB})
const job={company:'QA',role:'Engineer',location:'Remote',project:'API',notes:'Tests',question:'How?',url:'https://example.com'}
assert.equal((await career('discovery','a',{jobs:[job]})).status,403)
assert.equal((await career('discovery','service',{jobs:[{...job,url:'javascript:alert(1)'}]})).status,422)
assert.equal((await career('discovery','service',{jobs:[job]})).status,200)
assert.equal((await (await career('discovery','a')).json()).jobs.length,1)
const {id}=await (await career('coaching','a',{kind:'Interview',title:'Example',context:'Question',text:'Answer'})).json()
assert(id)
async function read(actor){return (await (await career('coaching',actor)).json()).reviews}
assert.equal((await read('service')).length,1)
assert.equal((await read('b')).length,0)
await career('coaching','b',{remove:id})
assert.equal((await read('a')).length,1)
assert.equal((await career('coaching','service',{id,feedback:'Test',suggestion:'Follow up?'})).status,200)
assert.equal((await read('service')).length,0)
assert.equal((await read('a'))[0].result.feedback,'Test')
await career('coaching','a',{remove:id})
assert.equal((await read('a')).length,0)
console.log('Discovery validation, review permissions, round trip and removal passed')
const reviewRequest=(id,owner=true)=>api(new Request(origin+'/api/audit?repo='+id,{headers:owner?{'oai-authenticated-user-id':'owner'}:{}}),{})
assert.equal((await reviewRequest('0',false)).status,401)
assert.equal((await reviewRequest('3')).status,400)
global.fetch=async url=>url.endsWith('commits/main')?Response.json({sha:'a'.repeat(40)}):Response.json({encoding:'base64',content:btoa('class Example {}'),size:16})
for(let i=0;i<3;i++){
 const data=await (await reviewRequest(i)).json()
 assert.equal(data.files.length,4)
 assert.equal(data.files[0].lines[0],'class Example {}')
}
global.fetch=async()=>new Response(null,{status:403})
assert.equal((await reviewRequest(1)).status,503)
