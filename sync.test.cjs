const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const code=['app.js','history.js','phase3.js','career.js','samples.js','studio.js','sync.js'].map(name=>fs.readFileSync('public/orbit/'+name,'utf8')).join('\n').split('render();sync();refreshPRs()')[0]
let cloud={revision:0}
async function fetch(url,opts){
 if(!opts.body)return Response.json(cloud)
 const {revision,state}=JSON.parse(opts.body)
 if(revision!==cloud.revision)return new Response(null,{status:409})
 cloud={state,revision:revision+1}
 return Response.json(cloud)
}
function device(){
 const storage=new Map(),ctx={structuredClone,fetch,AbortSignal,assert,confirm:()=>true,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window:{addEventListener(){}},document:{querySelector:k=>k.includes('focus')?null:{insertAdjacentHTML(){},close(){},showModal(){}},addEventListener(){}},clearTimeout(){},setTimeout(){},clearInterval(){},setInterval(){}}
 vm.createContext(ctx);for(const block of code.split('// Compare-and-swap storage. Unsent changes survive a reload.'))vm.runInContext(block,ctx)
 return script=>vm.runInContext(script,ctx)
}
;(async()=>{
 const first=device(),second=device()
 await first("s.grad='Original';save();sync()")
 await second('sync()')
 assert.equal(second('s.grad'),'Original')
 await first("s.grad='Latest';save();sync()")
 await second("s.grad='Other';save();sync()")
 assert.equal(second('statusText'),'Resolve copies')
 assert.equal(cloud.state.grad,'Latest')
 second('resolveCopy(false)')
 assert.equal(second('s.grad'),'Latest')
 assert.equal(first("recommend('PostgreSQL').id"),'p0')
 assert.equal(first("recommend('GitHub Actions')"),undefined)
 assert.equal(first("s.req=[['Continuous deployment','p2']];learn(0);recommend('Continuous deployment').id"),'p2')
 assert.equal(first("analyze('Java PostgreSQL').ranked[0].id"),"p0")
 assert.equal(first("inbox=[{id:'a',company:'Test',stage:'Applied',updated:'2026-01-01'}];records().length"),1)
 assert.equal(first("settingsForApps().a={...inbox[0],stage:'Interview'};records()[0].stage"),"Interview")
 assert(first("analytics().includes('Repository comparison')"));assert(first("suggestion(win('p0')).includes('103')"))
 assert(first("assess('I tested 8 cases because latency was a risk.').every(c=>c.hit)")); assert(first("[discover,mock,insights,journal,skillsView,reviews].every(f=>f().length>60)"))
 console.log('Two simulated devices, conflict resolution and recommendation tests passed')
})()
