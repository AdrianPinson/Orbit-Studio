// Portfolio review. Show a finding only while its source marker is present.
const checks=[
 [
 ['Read isolation','Snapshot reads use serializable isolation. Contention can delay the response.','Measure snapshot latency during concurrent deposits and record retries.'],
 ['Workflow contention','Commands acquire a workflow lock. Independent requests may wait behind one another.','Compare queue times for unrelated accounts and for one account under load.'],
 ['Concurrent snapshots','A concurrent test checks consistency between revision and balance.','Repeat the test with a barrier before writes and assert that both reader and writer made progress.']
 ],[
 ['Comparison filters','The query explicitly handles comparisons with no primary location.','Test clearing the primary location while a comparison is selected and verify the UI and query agree.'],
 ['Location ordering','Aggregation groups by location using a custom sorted map. Comparator equality controls which readings merge.','Check case variants, identical city names in different states and input order permutations.'],
 ['Missing observations','The suite separates gaps from additional observations.','Add leap-day and year-boundary cases to the observation counts.']
 ],[
 ['Worker cancellation','The result loop polls every 100 ms. A slow game can delay progress feedback.','Cancel during a long game and measure time until all workers stop.'],
 ['Replay size limit','Replay loading checks file size before opening the reader.','Test files exactly at and just over the 96 MiB limit and assert the error type.'],
 ['Replay integrity','The tests cover modified seeds and round hashes.','Check that a truncated replay fails with a useful message and no partial success.']
 ]]
for(const group of checks)group.push(['Reproduce the setup','The README includes a build section. A clean checkout can reveal missing local prerequisites.','Follow the README in a clean environment. Record the Java version, exact command and expected output, then compare with CI.'])
let repoTab=0,fileTab=0
const scans={},busyScan={},scanErrors={}
function inspectFile(repo,index){
 const ref=samplesByRepo[repo][index],scan=scans[repo],file=scan?.files[index]
 if(!scan)return ref
 if(!file)return null
 const pos=file.lines.findIndex(l=>l.includes(ref.anchor)),start=Math.max(0,pos-4)
 return {...file,changed:file.sha!==ref.sha,line:pos+1,start:start+1,code:file.lines.slice(start,start+10)}
}
async function runAudit(){
 const i=repoTab
 if(busyScan[i])return
 busyScan[i]=true;scanErrors[i]='';render()
 try{
  const scan=await careerApi('audit?repo='+i)
  if(!scan.files?.some(Boolean))throw Error()
  scans[i]=scan
 }catch{scanErrors[i]='Refresh failed. Showing prior excerpts. '}
 finally{busyScan[i]=false;if(page===17&&!modal.open)render()}
}
function addLab(task,minutes=45){
 if(!s.tasks.some(t=>t[0]===task)){s.tasks.push([task,minutes,7,0]);save();toast('Added to study agenda')}
 else toast('Already on your agenda')
}
function auditTask(){
 addLab(projects[repoTab][0]+' · '+checks[repoTab][fileTab][2]);go(7)
 setTimeout(()=>$('#studyList')?.scrollIntoView(),0)
}
function portfolioAudit(){
 const i=repoTab,j=fileTab,f=inspectFile(i,j),scan=scans[i],repo=['Banker','WorldTemps','Card-War-Game-Simulation'][i]
 const [title,detail,task]=checks[i][j]
 const source='https://github.com/example-owner/'+repo+'/blob/'+(scan?.sha||'main')+'/'+samplesByRepo[i][j].path
 const status=scan?'GitHub · '+scan.sha.slice(0,8)+' · '+scan.files.filter(Boolean).length+'/4 files loaded':'Saved GitHub excerpts · Dec 13, 2026'
 return area('18','Portfolio audit','Four targeted checks per project. Test results require a separate run.')+
 '<div class="bar tools"><div class="tabs">'+projects.map((p,n)=>btn(p[0],'repoTab='+n+';fileTab=0;render()',n===i?'active':'')).join('')+'</div>'+primary(busyScan[i]?'Reading GitHub…':'Run audit','runAudit()')+'</div>'+
 '<p class="sub">'+esc((scanErrors[i]||'')+status)+'</p><div class="auditGrid"><div class="sourcePane"><div class="codeTitle">'+esc(repo+' / '+samplesByRepo[i][j].path.split('/').pop())+'</div><pre>'+
 (f?f.code.map((l,k)=>'<span class="'+(f.start+k===f.line?'focusLine':'')+'"><i>'+String(f.start+k).padStart(3)+'</i>'+esc(l).replace(/\b(public|private|new|class|if|return|void|throw|static|final|int|long|boolean)\b/g,'<b>$1</b>')+'</span>').join(''):'File unavailable')+'</pre>'+
 samplesByRepo[i].map((r,n)=>btn('▤　'+esc(r.path.split('/').pop()),'fileTab='+n+';render()',n===j?'picked':'')).join('')+'</div>'+
 '<div class="stack"><small>0'+(j+1)+'　/　04　 ·　'+['Architecture','Maintainability','Testing','Documentation'][j]+'</small>'+
 (f?.line?(f.changed?'<p class="sub">File changed since review. Recheck the highlighted pattern in context.</p>':'')+'<h2>'+title+'</h2><p>'+detail+'</p><small class="red">Suggested test</small><p>'+task+'</p>'+link('Add to roadmap →','auditTask()'):'<h3>Manual review needed</h3><p>The expected code could not be located.</p>')+
 '<p><a class="link" href="'+esc(source+(f?.line?'#L'+f.line:''))+'" target="_blank" rel="noopener">Open GitHub source ↗</a></p></div></div>'
}

const labs={
 docker:'Containerize Banker',sql:'Inspect a Banker query plan',api:'Test the Banker ledger API',aws:'Design an AWS deployment for WorldTemps',ci:'Run the War test suite in CI',java:'Profile the War simulation',automation:'Automate a Banker regression',test:'Test WorldTemps date boundaries',python:'Validate WorldTemps CSV rows in Python',csharp:'Build a C# API test harness',javascript:'Chart War results in JavaScript',concurrency:'Measure parallel War simulations'
}
let activeSkill=''
function pathway(){
 const postings=new Map()
 for(const a of [...feedData.jobs,...records().filter(x=>x.stage==='Saved')])if(a.notes)postings.set(a.url||a.company+' '+a.role,a.notes)
 const counts=new Map()
 for(const raw of postings.values())for(const t of techTerms(raw))counts.set(t,(counts.get(t)||0)+1)
 const path=coverage([...counts.keys(),'sql','api','docker','ci','aws','concurrency'].map(k=>skillNames[k]||k).join(' ')).rows
 return path.map(r=>({...r,total:postings.size,count:counts.get(r.k)||0,lab:labs[r.k]||'Prototype a '+r.label+' feature for WorldTemps'}))
 .sort((a,b)=>(b.count*(2-b.points))-(a.count*(2-a.points))).slice(0,6)
}
function learning(){
 const route=pathway(),index=Math.max(0,route.findIndex(x=>x.k===(activeSkill||route.find(y=>!s.completedLabs?.[y.k])?.k))),a=route[index]
 const curve='M0 115 C110 115 110 190 220 190 S330 115 440 115 S550 145 660 145 S770 50 880 50 S990 90 1100 90'
 return area('08','Learning roadmap','Backend engineering · '+route.filter(x=>s.completedLabs?.[x.k]).length+' of '+route.length+' complete')+
 '<div class="terrain"><svg aria-hidden="true" viewBox="0 0 1100 250" preserveAspectRatio="none">'+Array.from({length:28},(_,n)=>'<path d="'+curve+'" transform="translate(0 '+(n*15-200)+')" stroke="#dfc6b0" stroke-width=".7" fill="none"/>').join('')+'<path d="'+curve+'" stroke="var(--red)" stroke-width="6" fill="none"/></svg>'+
 route.map((x,n)=>'<button class="stop '+(n===index?'chosen ':'')+(s.completedLabs?.[x.k]?'passed':'')+'" style="left:'+(7+17.2*n)+'%;top:'+([46,76,46,58,20,36][n])+'%" onclick="activeSkill=pathway()['+n+'].k;render()"><i>'+(s.completedLabs?.[x.k]?'✓':'')+'</i><strong>0'+(n+1)+' '+esc(x.label)+'</strong></button>').join('')+'</div>'+
 '<div class="daily lab">'+line('Selected lab','<h3>'+esc(a.lab)+'</h3>')+line('Why this skill','<p>'+esc(a.count?a.count+' of '+a.total+' saved or discovered roles mention '+a.label:'Core backend practice')+'</p><p>'+['Evidence gap','Related experience','Direct evidence'][a.points*2]+'</p>')+line('45 min · Hands-on lab',primary(s.completedLabs?.[a.k]?'Review lesson':'Start lesson','lesson('+index+')'))+'</div>'+
 '<p class="sub">Ranked by posting frequency, with extra weight for gaps. Completed lessons stay in your history as the list changes.</p><section id="studyList"><div class="bar"><h2>Study agenda</h2>'+primary('＋ Add task','newTask()')+'</div>'+tasks()+'</section>'+
 '<details class="past"><summary>Completed lessons · '+Object.keys(s.completedLabs||{}).length+'</summary>'+Object.values(s.completedLabs||{}).map(r=>'<p>'+esc(r.date+' · '+r.lab)+'</p>').join('')+'</details>'+
 studyLibrary()
}
function lesson(index){
 const a=pathway()[index],key=a.k,done=s.completedLabs?.[key]
 const step=({docker:'Write a Dockerfile, configure database settings at runtime and start from a clean image.',sql:'Run EXPLAIN before and after indexing a filtered ledger query.',ci:'Define a clean Java build job that reports test failures.',aws:'Diagram the runtime, permissions and storage. Document the cost and rollback plan without deploying.',api:'Request two ledger pages, then repeat with an outdated revision.',concurrency:'Run identical seeds with one and four workers. Compare results and elapsed time.'})[key]||'Choose one small input and write the expected output. Implement the smallest working example using '+a.label+'.'
 pop(esc(a.lab),'<small>10 min · Plan</small><p>Define the behavior you want to prove and one failure case.</p><small>25 min · Build</small><p>'+esc(step)+'</p><small>10 min · Verify</small><p>Compare expected and actual results. Record the command or diagram and one limitation.</p>'+link('Add to agenda','queueLab()')+primary(done?'Reopen lesson':'Mark complete','completeLab()'))
 window.queueLab=()=>addLab(a.lab)
 window.completeLab=()=>{s.completedLabs??={};if(done)delete s.completedLabs[key];else s.completedLabs[key]={date:ymd(),lab:a.lab};for(const t of s.tasks)if(t[0]===a.lab)t[4]=!done;activeSkill='';finish()}
}

let noteIndex=0,storyMode=false
const sentence=t=>/[.!?]$/.test(t.trim())?t.trim():t.trim()+'.'
function bulletFor(r){
 const action=r.work.trim().replace(/^I\s+([a-z])/i,(_,c)=>c.toUpperCase())
 return sentence(action)+' '+sentence(r.result)
}
function journal(){
 const rows=s.journal||[],i=rows[noteIndex]?noteIndex:0,r=rows[i]
 const timeline=rows.map((x,n)=>btn('<small>'+esc(x.day)+'</small><h3>'+esc(x.area)+'</h3>','noteIndex='+n+';storyMode=false;render()',n===i?'selected':'')).join('')
 const detail=r?'<div class="stack"><small>Example Labs　/　QA intern</small><h2>'+esc(r.area)+'</h2><div class="bar">'+link('Edit entry','editEntry('+i+')')+btn('Remove','removeNote('+i+')')+'</div><hr>'+line('What I built or investigated','<p>'+esc(r.work)+'</p>')+line('Impact','<p>'+esc(r.result)+'</p>')+
 '<div class="paper stack"><div class="tabs">'+btn('Résumé bullet','storyMode=false;render()',!storyMode?'active':'')+btn('Interview story','storyMode=true;render()',storyMode?'active':'')+'</div>'+
 (storyMode?['Situation','Task','Action','Result'].map((label,k)=>line(label,'<p>'+esc([r.situation||'Add the context in Edit entry.',r.task||'Describe your responsibility in Edit entry.',r.work,r.result][k])+'</p>')).join('')+link('Practice this story →','storyPractice('+i+')'):
 '<p>'+esc(bulletFor(r))+'</p>'+primary('Send to résumé →','sendBullet('+i+')'))+'</div>'+link('Draft achievement','promote('+i+')')+'</div>':
 '<div class="stack"><h2>What changed because of your work?</h2><p>Record one problem, the action you took and how you verified the result. Turn the entry into a résumé bullet or an interview story.</p></div>'
 return area('15','Internship journal')+'<div class="journalGrid"><div>'+primary('＋ Log a win','editEntry()')+'<div class="timeline">'+timeline+'</div>'+link('All achievements →','go(3)')+'</div>'+detail+'</div>'
}
function editEntry(i=-1){
 const r=s.journal?.[i]||{}
 pop(i<0?'Log a win':'Edit entry','<p class="sub">Omit credentials, customer data and internal links.</p><form class="stack" id="entryForm"><label>Date<input name="day" type="date" required value="'+esc(r.day||ymd())+'"></label><label>Title<input name="area" required maxlength="100" value="'+esc(r.area)+'"></label>'+[['work','What did you do?'],['result','What changed? How did you verify it?'],['situation','Situation · optional'],['task','Your responsibility · optional']].map(([k,label],j)=>'<label>'+label+'<textarea name="'+k+'" maxlength="1200" '+(j<2?'required':'')+'>'+esc(r[k])+'</textarea></label>').join('')+'<button type="submit" class="primary">Save entry</button></form>')
 $('#entryForm').onsubmit=e=>{
  e.preventDefault()
  const entry=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]))
  if(!entry.area||!entry.work||!entry.result)return toast('Complete the title, action and result')
  const rows=s.journal??=[]
  rows[i<0?rows.length:i]=entry
  rows.sort((a,b)=>b.day.localeCompare(a.day));noteIndex=rows.indexOf(entry);finish()
 }
}
function sendBullet(i){
 const r=s.journal[i]
 pop('Review résumé bullet','<label>New draft based on<select id="basedOn">'+s.drafts.map((d,j)=>'<option value="'+j+'" '+(j===draft?'selected':'')+'>'+esc(cvName(j))+'</option>').join('')+'</select></label><textarea aria-label="Bullet" id="newBullet" maxlength="2500">'+esc(bulletFor(r))+'</textarea><p>Creates a new draft and a linked achievement. Your original stays unchanged.</p>'+primary('Create draft','createFromNote('+i+')'))
}
function createFromNote(i){
 const r=s.journal[i],text=$('#newBullet').value.trim(),d=s.drafts[Number($('#basedOn').value)]
 if(!text)return toast('Enter a bullet')
 const w=s.wins.find(a=>a.source==='Journal · '+r.day&&a.text===text)||{id:crypto.randomUUID(),name:r.area,type:'Internship',date:r.day.slice(0,7),source:'Journal · '+r.day,text}
 if(!win(w.id))s.wins.push(w)
 s.drafts.push({name:d.name+' · '+r.area,items:[{id:w.id},...structuredClone(d.items.filter(a=>a.id!==w.id))]})
 draft=s.drafts.length-1;editing=w.id;save();go(2)
}
function storyPractice(i){
 const r=s.journal[i]
 if(s.mock?.answer&&!confirm('Replace your current mock answer with this story?'))return
 s.mock={title:r.area,question:'Tell me about your work on '+r.area+'. What did you own and how did you verify the impact?',answer:[r.situation,r.task,r.work,r.result].filter(Boolean).join('\n\n')}
 save();go(12)
}

let period=0,pair=['','']
function cvName(i){
 const name=s.drafts[i].name
 return s.drafts.filter(d=>d.name===name).length>1?name+' · #'+(i+1):name
}
function versionGroups(){
 const map=new Map(),missing=[]
 for(const a of records()){
  if(!a.applied||a.applied>ymd()||['Saved','Review'].includes(a.stage))continue
  if(period&&Date.parse(a.applied)<Date.parse(ymd())-(period-1)*86400000)continue
  const label=a.cv?.trim()
  if(!label){missing.push(a);continue}
  if(!map.has(label))map.set(label,[])
  map.get(label).push(a)
 }
 return {groups:[...map].map(([label,items])=>({label,items,...outcomes(items)})).sort((a,b)=>b.total-a.total),missing}
}
function assignCV(id){
 const a=records().find(x=>x.id===id)
 if(!a)return
 pop('Link submitted résumé','<p>'+esc(a.company+' · '+a.role)+'</p><label>Version used<input id="usedCV" maxlength="250" list="cvChoices" value="'+esc(a.cv)+'"></label><datalist id="cvChoices">'+s.drafts.map((d,i)=>'<option value="'+esc(cvName(i))+'"></option>').join('')+'</datalist><p>Use a distinct label for each submitted version. Leave blank if unknown.</p>'+primary('Save version','recordVersion()'))
 window.recordVersion=()=>{
  const live=records().find(x=>x.id===id)
  if(!live)return toast('Application unavailable')
  settingsForApps()[id]={...live,cv:$('#usedCV').value.trim()};finish()
 }
}
function performanceView(){
 const {groups,missing}=versionGroups()
 const one=groups.find(g=>g.label===pair[0])||groups[0]
 const two=groups.find(g=>g!==one&&g.label===pair[1])||groups.find(g=>g!==one)
 const picks=[one,two].filter(Boolean)
 const picker=(g,i)=>'<label><i></i><select aria-label="Version '+(i+1)+'" onchange="pair['+i+']=this.value;render()">'+groups.map(x=>'<option '+(x===g?'selected ':'')+(x===picks[1-i]?'disabled':'')+'>'+esc(x.label)+'</option>').join('')+'</select></label>'
 const chart=[['Response rate','replies'],['Assessment rate','assessed'],['Interview rate','interviews']].map(([title,k])=>'<div class="comparison"><small>'+title+'</small><div>'+picks.map(g=>'<div class="barTrack"><div style="width:'+100*g[k]/g.total+'%"></div><strong>'+ratio(g[k],g.total)+'</strong></div>').join('')+'</div></div>').join('')
 const list=items=>items.map(a=>'<div class="bar"><span>'+esc(a.company+' · '+a.role+' · '+a.applied)+'</span>'+link(a.cv?'Change version':'Link version','assignCV('+esc(JSON.stringify(a.id))+')')+'</div>').join('')
 return area('19','Résumé performance')+'<div class="bar tools"><h2>Compare versions</h2><select class="find" aria-label="Application period" onchange="period=Number(this.value);render()">'+[0,30,90].map(n=>'<option value="'+n+'" '+(n===period?'selected':'')+'>'+(n?'Last '+n+' days':'All time')+'</option>').join('')+'</select></div>'+
 (groups.length?'<div class="legend">'+picks.map(picker).join('')+'</div>'+chart+'<div class="scrollTable"><table class="cvTable"><thead><tr><th>Version</th><th>Applied</th><th>Responses</th><th>Assessments</th><th>Interviews</th></tr></thead><tbody>'+groups.map(g=>'<tr><td>'+esc(g.label)+'</td><td>'+g.total+'</td><td>'+g.replies+'</td><td>'+g.assessed+'</td><td>'+g.interviews+'</td></tr>').join('')+'</tbody></table></div><p class="sub">Rates use dated applications per version. Responses include rejections. Only observed stages count. Small samples and role mix can change the results.</p>':'<p>Link a submitted version below to see performance. Add a second version for comparison.</p>')+
 '<details class="past" '+(!groups.length?'open':'')+'><summary>Unlinked applications · '+missing.length+'</summary>'+list(missing)+'</details>'+groups.map(g=>'<details class="past"><summary>'+esc(g.label)+' · '+g.total+'</summary>'+list(g.items)+'</details>').join('')+link('Application analytics →','go(13)')
}
