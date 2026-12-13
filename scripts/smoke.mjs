import {demo} from './demo.mjs'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const app=demo().listen(0,'127.0.0.1')
await once(app,'listening')
try{
 const origin='http://127.0.0.1:'+app.address().port
 const html=await (await fetch(origin)).text()
 assert(html.includes('studio.js'))
 for(const [,asset] of html.matchAll(/(?:href|src)="([\w.-]+)"/g))assert.equal((await fetch(origin+'/orbit/'+asset)).status,200,asset)
 assert.equal((await fetch(origin+'/worker/api.mjs')).status,404)
 assert.equal((await fetch(origin+'/api/workspace',{headers:{origin:'https://example.org'}})).status,403)
 assert.equal((await (await fetch(origin+'/api/discovery')).json()).jobs.length,1)
 const state={wins:[],req:[],drafts:[{}],tasks:[],answers:[],terms:[],courses:[]}
 const write=()=>fetch(origin+'/api/workspace',{method:'PUT',headers:{origin,'content-type':'application/json'},body:JSON.stringify({revision:0,state})})
 assert.equal((await write()).status,200)
 assert.equal((await write()).status,409)
 assert.equal((await (await fetch(origin+'/api/workspace')).json()).revision,1)
 console.log('Demo assets, local access boundary and optimistic writes passed')
}finally{app.close()}
