const pipeline=['Saved','Applied','Assessment','Interview','Offer','Accepted','Rejected','Withdrawn','Review']
const closed=['Accepted','Rejected','Withdrawn'],ymd=(d=new Date())=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
let inbox=JSON.parse(localStorage.getItem(key+'.mail')||'[]'),mailState='Checking imports…',layout='Board',filterStage='Open',searchTerm='',cards=[],dragId
const settingsForApps=()=>s.applications??={}
function records(){
 const merged=new Map(inbox.map(a=>[a.id,a]))
 for(const [id,a] of Object.entries(s.applications||{})){
  const incoming=merged.get(id)
  const fresh=incoming&&incoming.updated>a.updated&&!closed.includes(a.stage)
  merged.set(id,{...incoming,...a,id,seen:fresh?stagesSeen(a,incoming):stagesSeen(incoming,a),...fresh?{updated:incoming.updated,stage:incoming.stage,source:incoming.source}:{}})
 }
 return [...merged.values()].filter(r=>!r.hidden).sort((a,b)=>b.updated.localeCompare(a.updated))
}
async function loadMail(){
 try{
  const r=await fetch('/api/imports',{cache:'no-store'})
  if(!r.ok)throw Error()
  const previous=new Map(inbox.map(a=>[a.id,a]))
  inbox=(await r.json()).map(a=>({...a,seen:stagesSeen(previous.get(a.id),a)}));localStorage.setItem(key+'.mail',JSON.stringify(inbox))
  mailState=inbox.length+' Gmail records · Daily check'
 }catch{mailState='Showing saved imports · Retry'}
 if([13,18].includes(page)&&!modal.open)render()
 if(page===8&&!modal.open){$('#mailstate').textContent=mailState;paintBoard()}
 if(page===0&&$('#brief'))$('#brief').innerHTML=briefing();if(page===0&&$('#due'))$('#due').innerHTML=dueLine()
}
function reminder(a){
 if(closed.includes(a.stage)||a.stage==='Review')return ''
 if(a.due)return (a.due<=ymd()?'Due · ':'Next · ')+a.due
 if(a.stage!=='Applied')return ''
 const days=Math.floor((Date.parse(ymd())-Date.parse(a.updated))/86400000)
 return days>=30?'Possibly inactive':days>=14?'Check status':days>=7?'Follow up':''
}
function dueLine(){
 const next=records().filter(a=>reminder(a)&&reminder(a)!=='Possibly inactive').sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))[0]
 return next?'<small>Up next</small>'+btn(esc(next.company+' · '+reminder(next))+' →','openById(\''+(String(next.id).replace(/[^a-f0-9-]/gi,""))+'\')','link'):'<small>Applications</small>'+link('View all applications →','go(8)')
}
function banner(n,title,graphic){return '<div class="mast"><div><div class="tag">'+n+'</div><h1>'+title+'</h1></div>'+graphic+'</div>'}
function applications(){
 setTimeout(()=>{if(page===8)paintBoard()},0)
 return banner('09　Career', 'Applications',art(8,280,70,494,108,61))+
 '<section><div class="bar"><div class="flex">'+['Board','List'].map((l,i)=>btn(l,'switchLayout('+i+')',l===layout?'on':'')).join('')+'</div><input class="find" aria-label="Search applications" placeholder="Company or role" value="'+esc(searchTerm)+'" oninput="searchTerm=this.value;paintBoard()"><select class="find" aria-label="Filter stage" onchange="filterStage=this.value;paintBoard()">'+['Open','All',...pipeline].map(l=>'<option '+(filterStage===l?'selected':'')+'>'+l+'</option>').join('')+'</select>'+primary('+ Add application','applicationForm()')+'</div></section><div class="bar sub"><button id="mailstate" onclick="loadMail()">'+esc(mailState)+'</button><span id="totals"></span></div><div id="board"></div><div class="row">'+dueLine()+'</div><br>'+link('Browser extension ↓','extensionInfo()')
}
function switchLayout(i){layout=i?'List':'Board';render()}
function paintBoard(){
 if(!$('#board'))return
 const all=records()
 cards=all.filter(a=>(filterStage==='All'||(filterStage==='Open'?!closed.includes(a.stage):a.stage===filterStage))&&(a.company+' '+a.role).toLowerCase().includes(searchTerm.toLowerCase()))
 $('#totals').textContent=cards.length+' shown  /  '+all.length+' total · '+all.filter(a=>a.stage==='Review').length+' to review'
 function card(a){
  const i=cards.indexOf(a)
  return '<button class="ticket" draggable="true" ondragstart="dragId='+i+';event.dataTransfer.setData(\'text/plain\',dragId)" ondragend="dragId=null" onclick="applicationForm(cards['+i+'])"><span class="monogram">'+esc(a.company[0])+'</span><span><strong>'+esc(a.company)+'</strong><span>'+esc(a.role)+'</span><span class="sub">'+esc([a.location,a.pay].filter(Boolean).join(' · '))+'</span><em class="'+(reminder(a)?'red':'')+'">'+esc(reminder(a)||a.updated)+'</em></span><small>'+(layout==='List'?a.stage:'⠿')+'</small></button>'
 }
 let stages=filterStage==='All'?pipeline:filterStage==='Open'?pipeline.filter(v=>!closed.includes(v)&&(v!=='Review'||cards.some(r=>r.stage==='Review'))):[filterStage]
 $('#board').innerHTML=layout==='List'?cards.map(card).join('')||'<p>No applications match.</p>':'<div class="lanes">'+stages.map(v=>{
  let rows=cards.filter(a=>a.stage===v)
  return '<div class="lane" ondragover="event.preventDefault()" ondrop="event.preventDefault();moveCard('+pipeline.indexOf(v)+')"><h3>'+v+' <b>'+rows.length+'</b></h3>'+rows.map(card).join('')+'</div>'
 }).join('')+'</div>'
}
function moveCard(index){
 let a=cards[dragId];if(!a||a.stage===pipeline[index])return
 settingsForApps()[a.id]={...a,seen:stagesSeen(a),stage:pipeline[index],updated:ymd(),due:''};dragId=null;save();render()
}
function openById(id){applicationForm(records().find(a=>a.id===id))}
function applicationForm(a={}){
 const fields=[['company','Company'],['role','Position'],['location','Location'],['pay','Salary range'],['applied','Application date','date'],['due','Next reminder or interview','date'],['url','Posting URL','url'],['cv','Résumé version']]
 pop(a.id?'Application details':'New application','<form class="stack" id="jobForm"><label>Stage<select name="stage">'+pipeline.map(v=>'<option '+(v===a.stage?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+fields.map(([k,l,t])=>'<label>'+l+'<input '+(k==='cv'?'list="versions" ':'')+'name="'+k+'" type="'+(t||'text')+'" maxlength="250" value="'+esc(a[k]??'')+'" '+(['company','role'].includes(k)?'required':'')+'></label>').join('')+'<datalist id="versions">'+s.drafts.map((d,i)=>'<option value="'+esc(cvName(i))+'"></option>').join('')+'</datalist><label>Job description and notes<textarea maxlength="10000" name="notes">'+esc(a.notes)+'</textarea></label><button class="primary" type="submit">Save application</button></form><div class="flex" id="jobActions"></div>')
 $('#jobForm').onsubmit=event=>{
  event.preventDefault()
  const data=Object.fromEntries(new FormData(event.target))
  if(!data.company.trim()||!data.role.trim())return
  const id=a.id||crypto.randomUUID()
  settingsForApps()[id]={...a,...data,id,seen:stagesSeen(a),updated:a.stage===data.stage?a.updated:ymd()}
  if(page!==8||filterStage!=='Open'||closed.includes(data.stage))filterStage='All'
  searchTerm='';save();go(8)
 }
 const actions=$('#jobActions')
 if(a.source&&/^[a-f0-9]+$/.test(a.source))actions.innerHTML='<a class="link" target="_blank" rel="noopener" href="https://mail.google.com/mail/u/0/#all/'+a.source+'">Source email ↗</a>'
 if(/^https?:\/\//i.test(a.url))actions.insertAdjacentHTML('beforeend','<a class="link" target="_blank" rel="noopener" href="'+esc(a.url)+'">Posting ↗</a>')
 if(a.id){
  const action=(t,f)=>{let b=document.createElement('button');b.textContent=t;b.onclick=f;actions.append(b)}
  action('Job match',()=>inspectRole(a))
  action('Prepare interview',()=>prep(a))
  action('Optimize résumé',()=>{go(9);targetListing(a)})
  action('Remove',()=>{if(confirm('Remove this application from the tracker?')){settingsForApps()[a.id]={...a,hidden:true};finish()}})
 }
}
function prep(a){
 const hit=recommend(a.role+' '+(a.notes||''))
 let i=projects.findIndex((_,i)=>hit?.id==='p'+i);if(i<0)i=0
 pop('Interview prep','<small>'+esc(a.company+' / '+a.role)+'</small><p>Why this role at '+esc(a.company)+'? Connect one product decision to your work on '+projects[i][0]+'.</p><p>'+projects[i][6]+'</p><p>What would you measure after shipping that change?</p><label>Practice notes<textarea id="prep">'+esc(a.prep)+'</textarea></label>'+primary('Save notes','savePrep()')+' '+link('Practice '+projects[i][0],'q='+i+';go(5)'))
 window.savePrep=()=>{settingsForApps()[a.id]={...a,prep:$('#prep').value};finish()}
}


// The optimizer creates a separate draft. Only stored evidence can supply a bullet.

function targetListing(a){
 pop('Target job','<label>Company and role<input id="target" value="'+esc(a?a.company+' · '+a.role:s.role)+'"></label><label>Job description<textarea id="posting" maxlength="8000">'+esc(a?.notes||(!a?s.req.map(r=>r[0]).join('\n'):''))+'</textarea></label>'+primary('Review suggestions','startReview()'))
}
const vocabulary=['java','javascript','typescript','python','csharp','dotnet','sql','postgresql','rest','api','kubernetes','docker','aws','githubactions','react','javafx','automation','test','concurrency','redis','azure','linux','git','terraform','agile','backend','frontend','ci','spring','graphql','microservices','go','angular','azure','kafka']
function analyze(listing){
 const terms=words(listing),skills=[...new Set(vocabulary.filter(t=>terms.includes(t)))]
 const lines=listing.split(/[\n.;]+/).map(x=>x.trim()).filter(Boolean).slice(0,80)
 const candidates=[...skills,...lines].map(x=>[x,recommend(x)]).filter(([_,r])=>r)
 const ranked=[]
 for(const [term,r] of candidates){
  const w=win(r.id)
  if(!w.source)continue
  let found=ranked.find(x=>x.id===r.id)
  if(!found){found={id:r.id,reasons:[]};ranked.push(found)}
  found.reasons.push(...r.common)
 }
 ranked.sort((a,b)=>new Set(b.reasons).size-new Set(a.reasons).size);return {skills,ranked}
}
function startReview(){
 let listing=$('#posting').value.trim(),role=$('#target').value.trim()
 if(!listing||!role)return alert('Enter the role and description.')
 const {skills,ranked}=analyze(listing)
 const d=structuredClone(current())
 d.name=role+' · tailored '+(s.drafts.length+1)
 d.review={role,listing,skills,ranked,decisions:{}}
 s.drafts.push(d);draft=s.drafts.length-1;finish()
}
function optimizePreview(d,r){
 return ['Internship','Projects','Other'].map(t=>{
 const list=d.items.filter(x=>win(x.id).type===t)
 if(r&&win(r.id).type===t&&!list.some(x=>x.id===r.id))list.push({id:r.id,text:''})
 return list.length?'<small>'+(t==='Internship'?'Experience':t)+'</small>'+list.map(x=>{
 const w=win(x.id),old=x.text??w.text
 return '<p><strong>'+esc(w.name)+'</strong></p><p>'+(x.id===r?.id?(old&&old!==suggestion(w)?'<del>'+esc(old)+'</del><br>':'')+'<mark>'+esc(suggestion(w))+'</mark>':esc(old))+'</p>'
 }).join(''):''
 }).join('')
}
function optimizer(){
 let d=current(),v=d.review,rs=v?.ranked.filter(r=>win(r.id)&&!v.decisions[r.id])||[],r=rs[0],w=r&&win(r.id)
 let covered=words(d.items.map(x=>win(x.id).name+' '+(x.text??win(x.id).text)).join(' '))
 const names={csharp:'C#',dotnet:'.NET',githubactions:'GitHub Actions'}
 const keywords=v?.skills.map(t=>'<p>'+(covered.includes(t)?'✓ ':'<b>○ </b>')+esc(names[t]||t.toUpperCase())+(covered.includes(t)?'':' · Missing from draft')+'</p>').join('')
 return banner('10　Résumé optimizer','Résumé optimizer',art(9,419,68,239,94,30))+
 '<div class="bar"><em>'+esc(v?.role||d.name)+'</em>'+primary('Paste job listing','targetListing()')+'</div><div class="split proof"><article class="paper"><h2>Alex Morgan</h2>'+optimizePreview(d,r)+'<small>Education</small>'+esc(s.education)+'</article><div class="stack"><h2>Evidence review</h2>'+
 (w?'<small>'+rs.length+' remaining</small><h3>'+esc(w.name)+'</h3><p>Matches '+esc([...new Set(r.reasons)].join(', '))+'. '+(d.items.some(x=>x.id===r.id)?'Lead this section with the supported result.':'Add this example to the draft.')+'</p><p class="sub">Confirm the wording and test conditions against the source before export.</p><p>'+(/^https:\/\/github\.com\//.test(w.source)?'<a class="link" href="'+esc(w.source)+'" target="_blank" rel="noopener">Check source ↗</a>':esc(w.source))+'</p><div class="flex">'+primary('Accept edit','decision(true)')+link('Skip','decision(false)')+'</div>':
 '<p>'+(v?(v.ranked.length?'Review complete. Verify your draft before exporting.':'No close evidence found. Add a documented achievement or try another listing.'):'Paste a job listing to create a tailored copy. Orbit ranks your recorded achievements locally and offers edits based on recorded evidence.')+'</p>')+
 '<div class="top stack"><br>'+link('Open résumé editor →','go(2)')+(v?'<small>Keyword coverage</small>'+(keywords||'No recognized keywords.')+'<p class="sub">Coverage checks the draft text. Only add skills you can demonstrate.</p>'+v.skills.filter(t=>!covered.includes(t)).slice(0,3).map((t,i)=>'<p>'+link('＋ Study '+esc(names[t]||t),'studyGap('+v.skills.indexOf(t)+')')+'</p>').join(''):'')+'</div></div></div>'
}
function decision(accept){
 const d=current(),v=d.review,r=v.ranked.find(x=>win(x.id)&&!v.decisions[x.id])
 if(accept){d.items=[{id:r.id,text:suggestion(win(r.id))},...d.items.filter(a=>a.id!==r.id)];editing=r.id}
 v.decisions[r.id]=accept?'accepted':'skipped';save();render()
}
function studyGap(i){
 const t=current().review.skills[i]
 const task=({kubernetes:'Deploy Banker to a local Kubernetes cluster',docker:'Containerize Banker and document startup checks',githubactions:'Add a GitHub Actions regression check for WorldTemps',sql:'Compare query plans for Banker history reads'})[t]||'Build and test a small '+t+' example for '+current().name
 if(!s.tasks.some(a=>a[0]===task))s.tasks.push([task,45,7,0])
 save();toast('Added to Learning plan')
}

let stats=JSON.parse(localStorage.getItem(key+'.stats')||'[]'),fetching=false,months=12,unavailable=[]
stats=historySnapshot.map((item,i)=>stats[i]||item)
async function loadStats(force=false){
 if(fetching||(!force&&stats.filter(a=>a&&!a.snapshot&&Date.now()-a.at<1800000).length===3))return
 fetching=true;unavailable=[];if(page===10)main.innerHTML=analytics()
 await Promise.all(projects.map(async(p,i)=>{
 try{
  const res=await fetch('/api/analytics?repo='+i,{signal:AbortSignal.timeout(15000)}).catch(()=>null)
  const data=res?.ok?await res.json():await publicHistory(i)
  if(!Array.isArray(data.commits)||!Array.isArray(data.merges))throw Error()
  stats[i]={...data,at:Date.now()}
 }catch{unavailable.push(p[0])}
 }))
 fetching=false
 try{localStorage.setItem(key+'.stats',JSON.stringify(stats))}catch{}
 if(page===10)main.innerHTML=analytics()
}
function analytics(){
 const dt=new Date(),end=dt.toISOString().slice(0,10),start=new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()-months+1,1)),first=start.toISOString().slice(0,10)
 const series=Array.from({length:months},(_,i)=>new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+i,1)).toISOString().slice(0,7))
 const count={},pr=[]
 const rows=projects.map((p,i)=>{
  const a=stats[i];if(!a)return null
  const c=a.commits.filter(t=>t>=first&&t<=end),m=a.merges.filter(([t])=>t>=first&&t<=end)
  c.forEach(t=>count[t]=(count[t]||0)+1);m.forEach(([date,n,title])=>pr.push({date,n,title,i}))
  return {c:c.length,m:m.length,partial:a.partial}
 })
 const max=Math.max(1,...rows.map(a=>a?.c||0)),merges=series.map(k=>pr.filter(a=>a.date.startsWith(k)).length)
 const month=k=>new Date(k+'-01T00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'})
 let cells='<i style="grid-row:span '+start.getUTCDay()+'"></i>'
 if(!start.getUTCDay())cells=''
 for(let d=new Date(start);d<=dt;d.setUTCDate(d.getUTCDate()+1)){
 const k=d.toISOString().slice(0,10),n=count[k]||0
 cells+='<button aria-label="'+k+' · '+n+' commits" title="'+k+' · '+n+' commits" style="background:'+['#f4dfd0','#ffb29b','#ff795b','#ee4222','#ae1b0a'][Math.min(n,4)]+'" onclick="toast(this.title)"></button>'
 }
 const points=merges.map((n,i)=>[30+i*440/(months-1),122-100*n/Math.max(1,...merges)])
 return banner('11　GitHub analytics','Engineering activity',art(10,407,68,247,88,32))+
 '<div class="bar"><div class="flex">'+[3,6,12].map(n=>btn(n+' months','months='+n+';render()',months===n?'on':'')).join('')+'</div>'+primary(fetching?'Checking…':'Refresh GitHub','loadStats(true)')+'</div><p class="sub">Default branch commits by all contributors · UTC · '+first+' through '+end+'</p>'+
 (unavailable.length?'<p class="red">Could not refresh '+esc(unavailable.join(', '))+'. Showing saved history.</p>':'')+
 (rows.some(Boolean)?'<div class="calendar"><div class="bar">'+series.map(k=>'<small>'+month(k)+'</small>').join('')+'</div><div class="heat">'+cells+'</div></div><p class="sub">Select a day to see commits. Darkest red means 4 or more.</p><div class="split"><div class="stack"><h3>Repository comparison</h3><small class="bar">Repository <span>Commits / Merged PRs</span></small>'+rows.map((r,i)=>'<div class="row">'+btn(projects[i][0],'project='+i+';go(1)')+'<div class="grow"><div style="height:8px;background:var(--red);width:'+(r?r.c/max*100:0)+'%"></div></div>'+(r?r.c+' / '+r.m:'Unavailable')+'</div>').join('')+'</div><div><h3>Merge trend</h3><svg viewBox="0 0 500 165" width="100%" role="img" aria-label="Monthly merges"><polyline fill="none" stroke="#d52e12" stroke-width="2" points="'+points.join(' ')+'"/>'+points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#d52e12"/><text x="'+x+'" y="'+(y-9)+'" text-anchor="middle" font-size="13">'+merges[i]+'</text><text x="'+x+'" y="148" text-anchor="middle" font-size="12">'+month(series[i])+'</text>').join('')+'</svg></div></div><p class="sub">'+(rows.some(r=>!r||r.partial)?'Partial totals · up to 300 commits and 300 recently updated closed PRs per repository. ':'')+(stats.some(x=>x?.snapshot)?'Includes GitHub snapshot · ':'Oldest refresh · ')+new Date(Math.min(...stats.filter(Boolean).map(a=>a.at))).toLocaleString()+'</p><details><summary>View '+pr.length+' merged pull requests</summary>'+pr.sort((a,b)=>b.date.localeCompare(a.date)).map(a=>'<a class="row" target="_blank" rel="noopener" href="'+url(a.i).replace(/\d+$/,Number(a.n))+'">'+esc(a.date+' · '+projects[a.i][0]+' #'+a.n+' '+a.title)+'</a>').join('')+'</details>':'<br><p>'+(fetching?'Loading repository history…':'Refresh to load GitHub history.')+'</p>')
}

function extensionInfo(){
 pop('Save a job from Chrome','<p>On desktop, unzip the download. Open chrome://extensions, enable Developer mode and choose Load unpacked. Select the folder containing manifest.json.</p><p>While signed into Orbit, click the extension on a job posting. Review the fields before saving. Highlight text first to capture a specific excerpt. The posting URL omits query parameters, so check the link.</p><a class="primary" download href="OrbitClip.zip">Download OrbitClip.zip</a>')
}
function receivePosting(){
 if(!location.hash.startsWith('#job='))return
 try{
 const data=JSON.parse(decodeURIComponent(location.hash.slice(5)))
 history.replaceState(null,'','/')
 const text=k=>String(data[k]||'').slice(0,1600)
 go(8);applicationForm({company:text('company'),role:text('role'),url:text('url'),pay:text('pay'),notes:text('notes'),stage:'Saved'})
 }catch{toast('Could not read posting')}
}
async function publicHistory(i){
 const repo=['Banker','WorldTemps','Card-War-Game-Simulation'][i]
 async function read(type,query){
  const response=await fetch('https://api.github.com/repos/example-owner/'+repo+'/'+type+'?per_page=100&'+query,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error()
  return response.json()
 }
 const [c,p]=await Promise.all([read('commits','page=1'),read('pulls','state=closed&sort=updated&direction=desc')])
 return {commits:c.map(x=>x.commit.committer.date.slice(0,10)),merges:p.filter(x=>x.merged_at).map(x=>[x.merged_at.slice(0,10),x.number,x.title]),partial:c.length===100||p.length===100}
}
function suggestion(w){
 const i=initial.wins.findIndex(entry=>entry.id===w.id&&entry.text===w.text&&entry.source===w.source)
 return [
 'Cut dashboard refreshes from 103 requests to 1 in a 100-account mock test using a branch snapshot and on-demand transaction history.',
 'Benchmarked filter reset through layout at 222 ms across 500,000 readings in a headless test.',
 'Benchmarked 10,000 simulated games and measured a 6.66× speedup with eight workers.',
 'Developed a GitHub branch dashboard that other QA teams adopted.',
 'Automated C# API tests for create and delete workflows.'
 ][i]||w.text
}
