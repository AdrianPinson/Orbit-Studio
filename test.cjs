const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const nodes={}, storage=new Map()
const ctx={crypto:require("node:crypto"),assert,structuredClone,document:{querySelector:k=>nodes[k]??={close(){},showModal(){}}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},scrollTo(){},confirm:()=>true,print:()=>{ctx.printed=true}}
vm.runInNewContext(fs.readFileSync('public/orbit/app.js','utf8')+fs.readFileSync('public/orbit/history.js','utf8')+fs.readFileSync('public/orbit/phase3.js','utf8')+fs.readFileSync('public/orbit/career.js','utf8')+fs.readFileSync('public/orbit/samples.js','utf8')+fs.readFileSync('public/orbit/studio.js','utf8')+fs.readFileSync('public/orbit/sync.js','utf8').split('function words')[1].split('function decorate')[0].replace(/^/,'function words')+`
for(let i=0;i<19;i++){go(i);assert(main.innerHTML.length>150)}
toggle(0);assert(learning().includes('aria-pressed="true"'));assert(JSON.parse(localStorage.getItem(key)).tasks[0][4])
tailor();assert.equal(current().items.length,2)
approve(0);approve(1);exportResume()
writeBullet(1,'Changed');assert.notEqual(current().items[1].ok,signature(current().items[1]))
assert.equal(s.drafts[0].items[2].text,undefined)
assert(!esc('<img>').includes('<'))
`,ctx)
assert(ctx.printed)
console.log('Passed render, persistence, shared tasks, tailoring, approval, version isolation, escaping')
vm.runInNewContext(`
assert.equal(coverage("Java, C# and Kubernetes").score,67)
assert.equal(coverage("backend").score,50)
assert.equal(coverage("communication").score,null)
assert.equal(coverage("C++").score,0)
assert.equal(coverage("JavaScript").score,0)
assert.equal(coverage("SQL").score,100)
assert.equal(ratio(0,0),'—')
assert.equal(outcomes([{stage:'Rejected',seen:['Assessment','Interview']},{stage:'Interview'}]).converted,1)
assert.equal(outcomes([{stage:'Interview'}]).assessed,0)
assert.equal(outcomes([{stage:'Rejected'}]).converted,0)
inbox=[{company:'Example',role:'A',id:'a',stage:'Interview',updated:'2026-12-05',applied:'2026-12-02'}]
s.applications={a:{...inbox[0],stage:'Assessment',updated:'2026-12-03'},b:{...inbox[0],id:'b',stage:'Review'},c:{...inbox[0],id:'c',stage:'Saved'}}
assert.equal(outcomes(records()).converted,1)
assert(insights().includes('1 confirmed submissions'))
assert(briefing().includes('Example'))
feedData.jobs=[{company:'Other',role:'Engineer',location:'TX',notes:'Java and SQL',url:'https://example.org'}]
assert(discover().includes('100% skill coverage'))
assert(briefing().includes('Other'))
`,ctx)
console.log('Passed skill matching, brief, stage conversion and cohort checks')
vm.runInNewContext(`
feedData.jobs=[{notes:'Docker Docker Docker and Java',url:'https://example.org'}]
assert.equal(pathway()[0].k,'docker')
assert.equal(pathway()[0].count,1)
assert.equal(pathway().length,6)
assert.equal(inspectFile(0,0).line,12)
scans[0]={sha:'a'.repeat(40),files:[{lines:['changed']},null,null]}
assert(portfolioAudit().includes('Manual review needed'))
delete scans[0]
auditTask();auditTask()
assert.equal(s.tasks.filter(t=>t[0].includes('snapshot latency')).length,1)
s.applications={};inbox=['A','B','A',''].map((cv,i)=>({id:String(i),cv,company:'Test',role:'SWE',stage:i===0?'Interview':'Applied',updated:ymd(),applied:ymd()}))
assert.equal(versionGroups().missing.length,1)
assert.equal(versionGroups().groups[0].interviews,1)
assert(performanceView().includes('50%'))
s.journal=[{day:ymd(),area:'Tooling',work:'I built a dashboard',result:'Two teams tested it'}]
assert(journal().includes('Built a dashboard. Two teams tested it.'))
storyMode=true
assert(journal().includes('Situation'))
const before=JSON.stringify(s.drafts[0])
$('#basedOn').value='0';$('#newBullet').value='Built a dashboard.'
createFromNote(0)
assert.equal(JSON.stringify(s.drafts[0]),before)
assert.equal(win(current().items[0].id).text,'Built a dashboard.')
`,ctx)
