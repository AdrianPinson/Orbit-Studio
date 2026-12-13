// Loopback-only demo. Never use this fixed identity in production.
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {api} from '../worker/api.mjs'
import {fileURLToPath} from 'node:url'

export function demo(){
 const sql=new DatabaseSync(':memory:')
 for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync('drizzle/'+f,'utf8'))
 const jobs=[{company:'Example Labs',role:'Backend Intern (demo)',location:'Remote',project:'Banker',notes:'Java, SQL, Docker and automated tests',question:'How would you test two concurrent deposits?',url:'https://example.invalid/jobs/demo'}]
 sql.prepare("INSERT INTO discovery VALUES ('daily',?)").run(JSON.stringify({jobs,checked:Date.now()}))
 const DB={prepare(query){
  const stmt=sql.prepare(query)
  function bind(...args){return {bind,first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}
  return bind()
 }}
 const server=createServer(async(req,res)=>{
  try{
   const host='127.0.0.1:'+server.address().port,origin='http://'+host
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin){res.writeHead(403).end();return}
   const url=new URL(req.url,origin),path=url.pathname
   res.setHeader('Cache-Control','no-store')
   if(path.startsWith('/api/')){
    if(path==='/api/activity'){res.writeHead(200,{'content-type':'application/json'}).end('[[],[],[]]');return}
    if(path==='/api/analytics'){res.writeHead(200,{'content-type':'application/json'}).end('{"commits":[],"merges":[]}');return}
    if(path==='/api/audit'){res.writeHead(503).end();return}
    const chunks=[]
    let bytes=0
    for await(const chunk of req){bytes+=chunk.length;if(bytes>800000){res.writeHead(413).end();return}chunks.push(chunk)}
    const headers={'oai-authenticated-user-id':'demo','content-type':req.headers['content-type']||'',origin:req.headers.origin||''}
    const response=await api(new Request(url,{headers,method:req.method,body:bytes?Buffer.concat(chunks):undefined}),{DB})
    res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text());return
   }
   const root=path==='/'
   if(!root&&!/^\/orbit\/[a-zA-Z0-9_-]+\.(js|css|zip)$/.test(path)){res.writeHead(404).end();return}
   const data=readFileSync(root?'worker/shell.html':'public'+path)
   res.setHeader('Content-Type',root?'text/html':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'application/zip')
   res.end(data)
  }catch(e){res.writeHead(e.code==='ENOENT'?404:500).end()}
 })
 server.on('close',()=>sql.close())
 return server
}
if(process.argv[1]===fileURLToPath(import.meta.url))demo().listen(4174,'127.0.0.1',()=>console.log('Demo at http://127.0.0.1:4174'))
