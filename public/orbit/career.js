// Discovery and coaching data stay separate from private workspace drafts.
let feedData={jobs:[]},queue=[],careerError='',coachError='',roleFilter='',mockIndex=0
const area=(num,title,detail='')=>'<div class="careerTitle"><div class="tag">'+num+'　 /　 Orbit Studio</div><h1>'+title+'</h1><p>'+esc(detail)+'</p></div>'
const line=(heading,content)=>'<div class="stack"><small>'+esc(heading)+'</small>'+content+'</div>'
async function careerApi(path,body){
 const response=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 if(!response.ok)throw Error('Could not connect. Check your sign-in and retry.')
 return response.json()
}
async function refreshCareer(){
 await Promise.all([careerApi('discovery').then(v=>{feedData=v;careerError=''}).catch(e=>careerError=e.message),careerApi('coaching').then(v=>{queue=v.reviews;coachError=''}).catch(e=>coachError=e.message)])
 if(page===0&&$('#brief'))$('#brief').innerHTML=briefing()
 if([7,11,15,16].includes(page)&&!modal.open)render()
}
function careerNav(){
 if(page===0)$('.hero').insertAdjacentHTML('afterend','<section id="brief">'+briefing()+'</section>')
 const shortcuts={1:[[17,'Portfolio audit']],2:[[18,'Résumé performance']],13:[[18,'Résumé performance']],8:[[11,'Find jobs'],[13,'Application analytics']],5:[[12,'Mock interview'],[16,'AI reviews']],9:[[15,'View skills'],[16,'AI reviews']],3:[[14,'Internship journal']],2:[[16,'AI reviews']]}
 if(shortcuts[page])main.insertAdjacentHTML('afterbegin','<div class="flex tools">'+shortcuts[page].map(([n,t])=>link(t+' →','go('+n+')')).join('')+'</div>')
 if(page===9&&current().review){
  let d=current(),r=d.review.ranked.find(x=>win(x.id)&&!d.review.decisions[x.id])
  const panel=main.querySelector('.proof>.stack')
  if(r&&panel)panel.insertAdjacentHTML('beforeend','<div>'+primary('Request AI rewrite','askRewrite()')+'</div>')
 }
}
function hasJob(j){return records().some(a=>a.url===j.url||(a.company.toLowerCase()===j.company.toLowerCase()&&a.role.toLowerCase()===j.role.toLowerCase()))}
function rankedJobs(){
 const seen=s.hiddenLeads||[]
 return feedData.jobs.map((j,i)=>({j,i,fit:coverage(j.notes).score,local:/Austin|Dallas|Texas|Remote|TX\b/i.test(j.location)})).filter(a=>!seen.includes(a.j.url)).sort((a,b)=>(b.fit??-1)-(a.fit??-1)||b.local-a.local)
}
function discover(){
 let data=rankedJobs().filter(({j})=>!roleFilter||j.location.toLowerCase().includes(roleFilter.toLowerCase()))
 return area('12','Discover','Software engineering, backend and test automation internships · US')+
 '<div class="bar tools">'+link('Refresh results','refreshCareer()')+'<span class="sub">'+esc(careerError||(feedData.checked?'Last search · '+new Date(feedData.checked).toLocaleString():'Waiting for the first search'))+'</span>'+link('Skill gaps →','go(15)')+'</div>'+
 '<div class="bar tools"><div class="flex">'+['','Austin','Remote'].map((t,i)=>btn(t||'All locations','locationFilter('+i+')',roleFilter===t?'on':'')).join('')+((s.hiddenLeads||[]).length?link('Restore hidden roles','s.hiddenLeads=[];save();render()'):'')+'</div>'+
 (data.map(({j,i,fit})=>'<article class="listing"><div><small class="red">'+esc(j.location)+'</small><h3>'+esc(j.company)+'</h3><em>'+esc(j.role)+'</em><div class="fitlink">'+link(fitLabel(fit)+' →','inspectRole(feedData.jobs['+i+'])')+'</div></div><div><p>'+esc(j.notes)+'</p><p class="sub">Interview example · '+esc(j.project)+'</p><div class="flex">'+link('Tailor résumé','targetJob('+i+')')+link('Practice','startMock('+i+')')+btn('Hide','hideJob('+i+')')+'</div></div><div class="stack"><a class="primary" target="_blank" rel="noopener noreferrer" href="'+esc(j.url)+'">View posting ↗</a><div>'+(hasJob(j)?link('In tracker','go(8)'):link('+ Save role','saveRole('+i+')'))+'</div></div></article>').join('')||'<p>No matching opportunities. Try all locations or refresh.</p>')+'<br><p class="sub">Verify availability and eligibility on the employer’s page. Saving a role never submits an application.</p>'
}
function locationFilter(i){roleFilter=['','Austin','Remote'][i];render()}
function hideJob(i){(s.hiddenLeads??=[]).push(feedData.jobs[i].url);save();render()}
function saveRole(i){
 const a=feedData.jobs[i];if(hasJob(a))return
 const id=crypto.randomUUID();settingsForApps()[id]={...a,id,stage:'Saved',updated:ymd()}
 save();render();toast('Added to Saved')
}
function targetJob(i){go(9);targetListing(feedData.jobs[i])}
function startMock(i){
 let j=feedData.jobs[i];s.mock={title:j.company+' · '+j.role,question:j.question,answer:''};save();go(12)
}
function interviewState(){return s.mock||{title:projects[0][0],question:projects[0][6],answer:''}}
function practiceOn(i){const p=projects[i];s.mock={title:p[0],question:p[6],answer:''};save();render()}
function assess(answer){
 const checks=[['Context',/when|problem|issue|needed|goal|before|because|while/i,'Explain what first went wrong.'],['Your contribution',/\bi\s+(?:\w+\s+){0,3}(?:built|tested|changed|designed|implemented|added|measured|used|would|chose|fixed|wrote)/i,'Name a decision you made personally.'],['Evidence',/\d|benchmark|assert|measur|verified|test case/i,'Explain how you verified the outcome.'],['Trade-off',/trade.?off|alternative|instead|downside|cost|however|risk|limit/i,'Describe an alternative and its cost.']]
 return checks.map(([label,re,hint])=>({label,hit:re.test(answer),hint}))
}
function mock(){
 const a=interviewState()
 return area('13','Mock interview',a.title)+'<div class="flex tools">'+projects.map((p,i)=>link(p[0],'practiceOn('+i+')')).join('')+link('AI reviews','go(16)')+'</div><div class="split"><div class="stack"><small>Interview question</small><h2>'+esc(a.question)+'</h2><p class="sub">Changing questions replaces the current response. Submitted answers stay in AI reviews.</p></div><div class="stack"><label>Your answer<textarea id="responseText" rows="7" maxlength="4000" oninput="recordAnswer(this.value)">'+esc(a.answer)+'</textarea></label><div class="flex">'+primary('Check structure','feedback()')+link('Request AI feedback','askInterview()')+'</div><div id="hints" class="stack"></div></div></div>'
}
function recordAnswer(v){s.mock={...interviewState(),answer:v};save();$('#hints').innerHTML=''}
function feedback(){
 const a=interviewState()
 if(!a.answer.trim())return toast('Write an answer first.')
 const scores=assess(a.answer)
 const f=scores.find(x=>!x.hit)?.hint||'What changes if the workload grows tenfold?'
 $('#hints').innerHTML='<small>Local wording check · verify accuracy separately</small>'+scores.map(x=>'<p>'+esc((x.hit?'✓ ':'○ ')+x.label+(x.hit?'':' · '+x.hint))+'</p>').join('')+'<em>'+esc(f)+'</em>'+link('Practice follow-up','followQuestion()')
}
function followQuestion(){const a=interviewState();s.mock={title:a.title,question:assess(a.answer).find(x=>!x.hit)?.hint||'What changes if the workload grows tenfold?',answer:''};save();render()}
function metric(title,value,total,pct=false){
 const percent=total?Math.round(value/total*100):0
 return '<div><div class="bar"><span>'+esc(title)+'</span><strong>'+value+(pct&&total?' · '+percent+'%':'')+'</strong></div><div class="meter"><div style="width:'+percent+'%"></div></div></div>'
}
function removeNote(i){if(confirm('Remove this journal entry?')){s.journal.splice(i,1);save();render()}}
function promote(i){
 let r=s.journal[i];logWin();$('#type').value='Internship';$('#name').value=r.area;$('#month').value=r.day.slice(0,7);$('#result').value=r.work+' '+r.result;$('#source').value='Journal · '+r.day
}


function skillReport(){
 const jobs=new Map()
 for(const a of [...feedData.jobs,...records()])if(a.notes)jobs.set(a.url||a.company+a.role,a.notes)
 const evidence=words(s.wins.map(w=>w.name+' '+w.text).join(' ')+' '+projects.map(p=>p[2]).join(' '))
 const tags=[...new Set([...vocabulary,'redis','kafka','testing','documentation','performance','cplus','automation','maintainability'])]
 const terms=[...jobs.values()].map(n=>words(n.replace(/c\+\+/gi,'cplus')))
 return {n:jobs.size,rows:tags.map(t=>({t,count:terms.filter(w=>w.includes(t)).length,hit:evidence.includes(t)})).filter(r=>r.count).sort((a,b)=>b.count-a.count)}
}
function skillsView(){
 const {n,rows}=skillReport()
 return area('16','Skills','Keywords across '+n+' unique opportunity summaries and application notes. Mentions can include optional skills.')+
 '<div class="split">'+[false,true].map(hit=>'<div class="stack"><h3>'+(hit?'In your evidence':'Worth reviewing')+'</h3>'+rows.map((r,i)=>r.hit!==hit?'':'<div>'+metric(({cplus:'C++',csharp:'C#',dotnet:'.NET',githubactions:'GitHub Actions'})[r.t]||r.t.toUpperCase(),r.count,n)+(!hit?link('Add exercise','exercise('+i+')'):'')+'</div>').join('')+'</div>').join('')+'</div><p class="sub">Matches use your logged achievements and project stacks. A missing keyword does not establish a skill deficit.</p><br>'+link('Open learning plan →','go(7)')
}
function exercise(i){
 const t=skillReport().rows[i].t,work=({go:'Rebuild one Banker read endpoint in Go and compare its response with Java.',python:'Write a Python regression test for malformed WorldTemps rows.',docker:'Package Banker in Docker and verify a clean startup.',react:'Create a React view for WorldTemps filters and test empty results.',cplus:'Compare a C++ simulation loop with the Java War benchmark.'})[t]||'Build a small '+t+' example and document one passing and one failing test.'
 if(!s.tasks.some(a=>a[0]===work))s.tasks.push([work,40,7,0]);save();toast('Exercise added to your agenda.')
}
let pendingReview
function askRewrite(){
 const v=current().review,w=win(v.ranked.find(x=>win(x.id)&&!v.decisions[x.id]).id)
 confirmReview({kind:'Résumé',title:v.role.slice(0,220),text:w.text.slice(0,4000),context:(w.name+' · '+v.listing).slice(0,2500)})
}
function askInterview(){
 const a=interviewState();if(!a.answer.trim())return toast('Enter an answer first.')
 confirmReview({kind:'Interview',title:a.title.slice(0,220),context:a.question.slice(0,2500),text:a.answer})
}
function confirmReview(payload){
 pendingReview=payload
 pop('AI review','<p>Only the text below goes to the scheduled ChatGPT reviewer. Remove private information first. Results appear in AI reviews after the next run.</p><small>'+esc(payload.title)+'</small><label>Context<textarea maxlength="2500" id="coachContext">'+esc(payload.context)+'</textarea></label><label>Text to review<textarea maxlength="4000" id="coachText">'+esc(payload.text)+'</textarea></label>'+primary('Queue for review','enqueue(this)')+'<p id="coachAlert"></p>')
}
async function enqueue(button){
 const request={...pendingReview,text:$('#coachText').value.trim(),context:$('#coachContext').value.trim()}
 if(!request.text||!request.context)return $('#coachAlert').textContent='Both fields are required.'
 button.disabled=true
 try{await careerApi('coaching',request);await refreshCareer();go(16)}
 catch(e){if($('#coachAlert'))$('#coachAlert').textContent=e.message;button.disabled=false}
}
function reviews(){
 return area('17','AI reviews','Scheduled ChatGPT feedback · 8:30 am and 6:30 pm Central')+
 '<div class="bar tools">'+link('Refresh reviews','refreshCareer()')+link('Practice →','go(12)')+link('Résumé optimizer →','go(9)')+'</div>'+
 (coachError?'<p>'+esc(coachError)+'</p>':'')+
 (queue.map(({request:r,result:v,created},i)=>'<section class="split"><div class="stack"><small>'+esc(r.kind+' / '+new Date(created).toLocaleDateString())+'</small><h3>'+esc(r.title)+'</h3><details><summary>Original submission</summary><p>'+esc(r.context)+'</p><p>'+esc(r.text)+'</p></details>'+btn(v?'Delete review':'Cancel request','cancelReview('+i+')')+'</div><div class="stack">'+(v?'<p>'+esc(v.feedback)+'</p><em>'+esc(v.suggestion)+'</em>'+(r.kind==='Interview'?link('Practice follow-up','useFeedback('+i+')'):link('Review in editor','useFeedback('+i+')')):'<small class="red">Queued</small>')+'</div></section>').join('')||'<p>Request a review from Mock interview or from a matched achievement in Résumé optimizer.</p>')
}
function useFeedback(i){
 let {request:r,result:v}=queue[i]
 if(r.kind==='Interview'){s.mock={title:r.title,question:v.suggestion,answer:''};save();go(12);return}
 let w=s.wins.find(x=>x.text===r.text)
 if(!w)return pop('Source changed','<p>Compare the suggested text with your current evidence before copying it.</p><textarea readonly>'+esc(v.suggestion)+'</textarea>')
 if(!confirm('Create a new résumé version with this unapproved suggestion? Verify the evidence before export.'))return
 const copy=structuredClone(current());delete copy.review;copy.name=r.title+' · AI draft'
 copy.items=[{id:w.id,text:v.suggestion},...copy.items.filter(a=>a.id!==w.id)]
 s.drafts.push(copy);draft=s.drafts.length-1;editing=w.id;save();go(2)
}
async function cancelReview(i){
 if(!confirm('Remove this submission and any associated feedback?'))return
 try{await careerApi('coaching',{remove:queue[i].id});await refreshCareer()}catch(e){toast(e.message)}
}


// Skill coverage is deliberately independent of location and eligibility.
const skillNames={csharp:'C#',cpp:'C++',dotnet:'.NET',githubactions:'GitHub Actions',sql:'SQL',postgresql:'PostgreSQL',rest:'REST',api:'API',aws:'AWS',ci:'CI',javascript:'JavaScript',typescript:'TypeScript',javafx:'JavaFX',nodejs:'Node.js',qa:'QA',sdet:'SDET',html:'HTML',css:'CSS',go:'Go',gcp:'GCP'}
const adjacent={postgresql:['sql'],rest:['api'],githubactions:['ci'],ci:['githubactions'],sdet:['automation','test'],automation:['test'],backend:['api','rest'],frontend:['react','angular'],cloud:['aws','azure','gcp'],microservices:['backend'],qa:['test']}
function techTerms(raw){
 const tokens=words(String(raw).replace(/\bc\+\+/gi,' cpp ').replace(/node\.js/gi,'nodejs').replace(/\bgo\b/g,'').replace(/golang/gi,'go').replace(/\bautomated\b/gi,'automation').replace(/\bRESTful\b/gi,'rest').replace(/\bquality assurance\b/gi,'qa'))
 const keys=new Set([...vocabulary,...Object.keys(skillNames),'cloud','selenium','playwright','postman','jira','rust','swift','kotlin','mysql','mongodb','snowflake','junit','cypress','pytest','jmeter','pandas','scala','ruby','bash','jenkins','android','ios','html','css'])
 return tokens.filter(t=>keys.has(t)&&!(t==='sql'&&tokens.includes('postgresql')&&!/\bsql\b/i.test(raw)))
}
function coverage(raw){
 const keys=techTerms(raw)
 const proof=s.wins.map(w=>{
  const p=projects.find((_,i)=>w.id==='p'+i)
  return {w:{...w,stack:p?.[2]},terms:techTerms([w.name,w.text,p?.[2]].join(' ')).concat(p?.[2].includes('PostgreSQL')?['sql']:[])}
 })
 for(const d of s.drafts)for(const a of d.items){
  if(a.text&&win(a.id)&&a.ok===signature(a))proof.push({w:{name:d.name,text:a.text},terms:techTerms(a.text)})
 }
 const rows=keys.map(k=>{
  const direct=proof.find(p=>p.terms.includes(k))
  const near=proof.find(p=>p.terms.some(t=>adjacent[k]?.includes(t)))
  return {k,label:skillNames[k]||k[0].toUpperCase()+k.slice(1),w:(direct||near)?.w,points:direct?1:near?.w?0.5:0}
 })
 const score=rows.length?Math.round(100*rows.reduce((a,b)=>a+b.points,0)/rows.length):null
 const versions=s.drafts.map((d,index)=>{
  const terms=techTerms(d.items.map(a=>a.text??win(a.id)?.text??'').join(' '))
  return {index,name:d.name,n:keys.filter(k=>terms.includes(k)).length}
 }).sort((a,b)=>b.n-a.n)
 return {rows,score,best:versions[0]}
}
function fitLabel(score){return score===null?'Review manually':score+'% skill coverage'}
function evidencePanel(raw){
 const {rows,score,best}=coverage(raw)
 if(!rows.length)return '<p class="sub">No recognized technical skills. Review the requirements manually.</p>'
 const gaps=rows.filter(x=>x.points<1),lead=rows.find(x=>x.points===1)
 const priority=score>=75?'Prioritize review':score>=45?'Check gaps first':'Gather more evidence'
 const cv=best?.n?link(esc(best.name)+' · '+best.n+' of '+rows.length+' skills in bullets →','draft='+best.index+';editing=current().items[0]?.id;go(2)'):'No version mentions these skills yet.'
 return '<section class="evidence"><div class="bar"><h3>'+fitLabel(score)+'</h3><small>'+priority+'</small></div>'+
 '<div class="meter"><div style="width:'+score+'%"></div></div>'+
 '<p class="sub">Technical terms only. Direct evidence earns one point, related work earns half. Check eligibility separately. This does not predict an offer.</p>'+
 rows.map(r=>'<div class="proofrow"><strong>'+esc(r.label)+'</strong><span>'+(r.w?'<details><summary>'+esc(r.w.name)+'</summary><p class="sub">'+esc([r.w.stack,r.w.text].filter(Boolean).join(' · '))+'</p></details>':'No documented example')+'</span><small class="'+(r.points===1?'verified':'red')+'">'+(r.points===1?'Direct':r.points?'Related':'Gap')+'</small></div>').join('')+
 '<div class="stack"><p>Closest résumé · '+cv+'</p>'+
 (lead?'<p>Lead with '+esc(lead.w.name)+'. Explain your contribution and how you verified it.</p>':'')+
 (gaps.length?'<p>Study first · '+esc(gaps.map(x=>x.label).slice(0,3).join(', '))+'</p>':'')+'</div></section>'
}
function inspectRole(j){
 const raw=j.notes||''
 pop('Job match','<h3>'+esc(j.company)+' · '+esc(j.role)+'</h3><p>'+esc(raw||'Add a job description in the tracker to compare skills.')+'</p>'+evidencePanel(raw)+'<div id="fitActions"></div>')
 const b=document.createElement('button')
 b.className='primary';b.textContent='Review bullet edits →';b.onclick=()=>{go(9);targetListing(j)}
 $('#fitActions').append(b)
}
function briefing(){
 const all=records().filter(a=>!closed.includes(a.stage)&&a.stage!=='Review')
 const dates=all.filter(a=>a.due).sort((a,b)=>a.due.localeCompare(b.due))
 const follows=all.filter(a=>['Check status','Follow up'].includes(reminder(a)))
 const interview=[...dates,...all].find(a=>['Interview','Assessment'].includes(a.stage))
 const lead=rankedJobs().find(x=>!hasJob(x.j))
 const first=dates[0]||follows[0],done=queue.filter(r=>r.result).length
 const action=(a,fn)=>fn+'(records().find(a=>a.id==='+esc(JSON.stringify(a.id))+'))'
 const when=a=>a.due<ymd()?'Overdue':a.due===ymd()?'Today':'Upcoming'
 return '<div class="bar"><h2>Morning brief</h2>'+link('Application analytics →','go(13)')+'</div><div class="daily">'+
 line('01　 '+(dates.length?when(first):'Follow-ups'),btn(esc(first?.company||'Open tracker')+' →',first?action(first,'applicationForm'):'go(8)','headline')+'<p>'+esc(first?[first.role,first.due||reminder(first)].join(' · '):'No reminders due')+'</p>'+link(dates.length+' reminders · '+follows.length+' follow-ups','go(8)'))+
 line(lead?.fit>0?'02　 Top skill match':'02　 Explore a role',btn(esc(lead?.j.company||'Discover roles')+' →',lead?'inspectRole(feedData.jobs['+lead.i+'])':'go(11)','headline')+'<p>'+esc(lead?lead.j.role+' · '+lead.j.location:careerError||'Check current listings')+'</p>'+(lead?'<small>'+fitLabel(lead.fit)+'</small>':''))+
 line('03　 Interview practice',btn(esc(interview?.company||lead?.j.project||'Practice now')+' →',interview?action(interview,'prep'):lead?'startMock('+lead.i+')':'go(12)','headline')+'<p>'+esc(interview?interview.stage+' · '+interview.role:lead?.j.question||'Practice explaining an engineering decision.')+'</p>')+
 '</div><div class="bar">'+link('Internship journal','go(14)')+link('Skills','go(15)')+link('AI reviews · '+done+' ready','go(16)')+'</div>'
}

function stagesSeen(...items){
 return [...new Set(items.flatMap(a=>a?[...(a.seen||[]),a.stage]:[]).filter(v=>pipeline.includes(v)))]
}
function outcomes(items){
 const reached=(a,...stages)=>stages.some(t=>stagesSeen(a).includes(t))
 const assessed=items.filter(a=>reached(a,'Assessment'))
 return {
  total:items.length,
  replies:items.filter(a=>reached(a,'Assessment','Interview','Offer','Accepted','Rejected')).length,
  rejected:items.filter(a=>a.stage==='Rejected').length,
  interviews:items.filter(a=>reached(a,'Interview')).length,
  offers:items.filter(a=>reached(a,'Offer','Accepted')).length,
  assessed:assessed.length,
  converted:assessed.filter(a=>stagesSeen(a).indexOf('Interview')>stagesSeen(a).indexOf('Assessment')).length
 }
}
let cohort=0
const ratio=(n,d)=>d?Math.round(n*100/d)+'%':'—'
function insights(){
 const cutoff=Date.parse(ymd())-(cohort-1)*86400000
 const all=records().filter(a=>!['Saved','Review'].includes(a.stage)&&a.applied&&a.applied<=ymd())
 const items=all.filter(a=>!cohort||Date.parse(a.applied)>=cutoff)
 const o=outcomes(items)
 const measures=[['Response',o.replies,o.total],['Rejected',o.rejected,o.total],['Assessment → interview',o.converted,o.assessed],['Offer',o.offers,o.total]]
 const months=new Map(),companies=new Map()
 for(const a of items){
  const m=a.applied.slice(0,7),k=a.company.trim().toLowerCase()
  if(!months.has(m))months.set(m,[])
  if(!companies.has(k))companies.set(k,[])
  months.get(m).push(a);companies.get(k).push(a)
 }
 const peak=Math.max(1,...[...months.values()].map(x=>x.length))
 return area('14','Application analytics','By application date · '+items.length+' confirmed submissions')+
 '<div class="bar tools"><div class="flex">'+[0,30,90].map(n=>btn(n?n+' days':'All time','cohort='+n+';render()',cohort===n?'on':'')).join('')+'</div>'+link('Open tracker →','go(8)')+'</div>'+
 (items.length?'<div class="outcomes">'+measures.map(([title,n,d])=>'<div><small>'+title+'</small><strong>'+ratio(n,d)+'</strong><span>'+n+' of '+d+'</span></div>').join('')+'</div>'+
 '<p class="sub">Responses include assessments, interviews, offers and rejections. Conversion counts recorded assessments followed by an interview. Earlier stages may be missing, especially before tracking began or on another device.</p>'+
 '<div class="split"><section class="stack"><h3>Submissions by month</h3>'+[...months].sort(([a],[b])=>b.localeCompare(a)).map(([m,list])=>metric(m+' · '+ratio(outcomes(list).replies,list.length)+' response',list.length,peak)).join('')+'</section>'+
 '<section class="stack"><h3>Current stage</h3>'+pipeline.slice(1,-1).map(v=>metric(v,items.filter(a=>a.stage===v).length,items.length,true)).join('')+'</section></div>'+
 '<section><h3>By company</h3><p class="sub">Select a company to see individual roles and dates.</p>'+
 [...companies.values()].sort((a,b)=>b.length-a.length||a[0].company.localeCompare(b[0].company)).map(list=>{
  const r=outcomes(list)
  return '<details class="employer"><summary>'+esc(list[0].company)+' <span>'+r.total+' submitted · '+ratio(r.replies,r.total)+' response · '+r.interviews+' interviewed</span></summary>'+list.map(a=>'<div class="bar">'+link(esc(a.role),'openById('+esc(JSON.stringify(a.id))+')')+'<small>'+esc(a.applied+' · '+a.stage)+'</small></div>').join('')+'</details>'
 }).join('')+'</section>':'<p>No dated submissions in this period.</p>')+
 '<p class="sub">Saved, Review and undated roles are excluded. '+esc(mailState)+'</p>'
}
