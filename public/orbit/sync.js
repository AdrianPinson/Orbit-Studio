// Compare-and-swap storage. Unsent changes survive a reload.
const endpoint='/api/workspace',metaKey=key+'.cloud'
let meta=JSON.parse(localStorage.getItem(metaKey)||'null')||{revision:0,dirty:!!localStorage.getItem(key)}
let statusText='Connecting…',busy=false,conflict=null,delay,changeCount=0,connected=false
const remember=()=>localStorage.setItem(metaKey,JSON.stringify(meta))
function cloudStatus(t){statusText=t;if($('#sync'))$('#sync').textContent=t}
function scheduleCloud(){
 changeCount++;meta.dirty=true;remember()
 if(conflict)return
 cloudStatus('Saving…');clearTimeout(delay);delay=setTimeout(sync,650)
}
function syncOptions(){
 return '<div class="stack"><small>'+esc(statusText)+'</small>'+(conflict?'<p>Another device has a different version. Download a backup before choosing which copy to use.</p>'+primary('Use cloud copy','resolveCopy(false)')+' '+link('Keep this device','resolveCopy(true)'):link('Sync now','sync()'))+'</div>'
}
function installCopy(remote){
 s=remote.state;draft=0;editing='p0'
 localStorage.setItem(key,JSON.stringify(s))
 meta={revision:remote.revision,dirty:false};remember()
 render()
}
function resolveCopy(local){
 if(!conflict||!confirm(local?'Replace the cloud workspace with this device’s version?':'Replace this device’s workspace with the cloud version?'))return
 const remote=conflict;conflict=null;modal.close()
 if(local){meta.revision=remote.revision;scheduleCloud()}
 else{installCopy(remote);cloudStatus('Synced')}
}
async function sync(){
 if(busy||conflict)return
 busy=true;clearTimeout(delay)
 try{
  const res=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error()
  const remote=await res.json()
  connected=true
  if(remote.revision && remote.revision!==meta.revision){
   if(meta.dirty&&JSON.stringify(remote.state)!==JSON.stringify(s)){
    conflict=remote;cloudStatus('Resolve copies');if(!modal.open)settings();return
   }
   if(modal.open||$('main :focus:is(input,textarea,select)')){cloudStatus('Update pending');return}
   installCopy(remote)
  }
  if(meta.dirty||!remote.revision){
   const count=changeCount
   const result=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:s,revision:remote.revision}),signal:AbortSignal.timeout(10000)})
   if(result.status===409){delay=setTimeout(sync,200);return}
   if(result.status===413){cloudStatus('Too large · local only');return}
   if(!result.ok)throw Error()
   meta={revision:(await result.json()).revision,dirty:count!==changeCount};remember()
   if(meta.dirty){delay=setTimeout(sync,150);return}
  }
  cloudStatus('Synced')
 }catch{cloudStatus('Local only · Retry')}finally{busy=false}
}
window.addEventListener('online',sync)
document.addEventListener('visibilitychange',()=>{if(!document.hidden||meta.dirty)sync()})
setInterval(()=>{if(!document.hidden)sync()},45000)

// Recent merged pull requests. Only explicitly selected entries become achievements.
const cacheKey=key+'.activity'
let activity=JSON.parse(localStorage.getItem(cacheKey)||'[]'),loading=false,failed=[]
async function refreshPRs(){
 if(loading)return
 loading=true;showPRs()
 try{
  let res=await fetch('/api/activity',{cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error()
  const updates=await res.json()
  updates.forEach((items,i)=>{failed[i]=!items;if(items)activity[i]={items,at:Date.now()}})
  localStorage.setItem(cacheKey,JSON.stringify(activity))
 }catch{failed=[true,true,true]}finally{loading=false;showPRs()}
}
function showPRs(){
 const panel=$('#feed');if(!panel)return
 const data=activity[project]
 panel.innerHTML='<div class="bar"><h3>Recent merges</h3>'+link(loading?'Checking…':'Refresh GitHub','refreshPRs()')+'</div><p class="sub">'+(failed[project]?'GitHub unavailable. ':'')+(data?'Last checked '+new Date(data.at).toLocaleString():loading?'Checking public activity…':'No recent data.')+'</p>'+(data?.items||[]).map((pr,j)=>{
 let href=url(project).replace(/\d+$/,Number(pr.number))
 return '<div class="row"><div class="grow"><small>'+esc(pr.date)+'　/　'+esc(pr.author)+'</small><a target="_blank" rel="noopener" href="'+href+'">#'+Number(pr.number)+' · '+esc(pr.title)+'</a></div>'+(s.wins.some(w=>w.source===href)?'<small>Logged</small>':link('Log win','fromPR('+j+')'))+'</div>'
 }).join('')
}
function fromPR(j){
 let pr=activity[project].items[j]
 logWin();$('#name').value=pr.title;$('#month').value=pr.date.slice(0,7);$('#type').value='Projects';$('#source').value=url(project).replace(/\d+$/,Number(pr.number));$('#result').placeholder='Describe your own contribution and the outcome.'
}
setInterval(()=>{if(!document.hidden)refreshPRs()},1800000)

// Local nearest-neighbor recommender. Confirmed pairings become examples.
function words(text){
 const normalized=String(text).toLowerCase().replace(/github +actions?/g,'githubactions').replace(/postgres(?:ql)?/g,'postgresql sql').replace(/c#/g,'csharp').replace(/\.net/g,'dotnet').replace(/\bapis\b/g,'api').replace(/\btesting\b|\btests\b/g,'test')
 return [...new Set((normalized.match(/[a-z][a-z0-9]+/g)||[]).filter(x=>!('and with the are that this from for has your our you ability experience required preferred work knowledge using strong years must skills have into one'.split(' ').includes(x))))]
}
function learn(i){
 const [requirement,id]=s.req[i]
 s.training=(s.training||[]).filter(a=>a[0]!==requirement)
 if(id)s.training.push([requirement,id])
 s.training=s.training.slice(-100)
}
function recommend(query){
 const samples=s.wins.map(w=>[w.name+' '+w.text+' '+(projects.find(p=>w.id==='p'+projects.indexOf(p))?.[2]||''),w.id]).concat(s.training||[])
 const docs=samples.map(([text])=>words(text)),terms=words(query)
 const weight=t=>Math.log((1+docs.length)/(1+docs.filter(d=>d.includes(t)).length))+1
 const norm=d=>Math.sqrt(d.reduce((n,t)=>n+weight(t)**2,0))||1
 return docs.map((doc,i)=>{
  const common=terms.filter(t=>doc.includes(t))
  return {id:samples[i][1],common,score:common.reduce((n,t)=>n+weight(t)**2,0)/(norm(terms)*norm(doc))}
 }).filter(a=>a.score>.12&&win(a.id)).sort((a,b)=>b.score-a.score)[0]
}
function suggested(i){
 let rec=recommend(s.req[i][0])
 if(!rec)return '<p class="sub">No close example yet. Consider a study task.</p>'
 return '<p class="sub">Suggested · '+esc(win(rec.id).name)+'<br>Shared terms · '+esc(rec.common.join(', '))+'</p>'
}
function decorate(){
 globalThis.careerNav?.()
 if(page===10)setTimeout(()=>loadStats(),0)
 if(page===0)main.insertAdjacentHTML("beforeend",'<div id="due" class="row">'+dueLine()+'</div>')
 if(page===1)main.insertAdjacentHTML("afterbegin",link("Engineering activity →","go(10)"))
 if(page===2)main.insertAdjacentHTML("afterbegin",link("Open résumé optimizer →","go(9)"))
 const bar=$('header small')
 bar.insertAdjacentHTML('beforeend','<button id="sync" onclick="settings()"></button>')
 cloudStatus(statusText)
 if(page===1){main.insertAdjacentHTML('beforeend','<section id="feed"></section>');showPRs()}
 if(page===4){
  main.querySelectorAll('div.match').forEach((row,i)=>{
   if(!s.req[i][1])row.children[1].innerHTML=suggested(i)
  })
  main.insertAdjacentHTML('beforeend','<br><p class="sub">Suggestions compare project descriptions and previous matches on this device. Review each suggestion before linking it.</p>')
 }
 if(page===0){
  let i=s.req.findIndex(([t,id])=>!id&&recommend(t))
  let gap=s.req.find(([t,id])=>!id&&!recommend(t))
  let action=i>=0?'Review '+win(recommend(s.req[i][0]).id).name+' for “'+s.req[i][0]+'”':gap?'Plan a study task for “'+gap[0]+'”':'Build a tailored résumé'
  main.insertAdjacentHTML('beforeend','<section class="next"><small class="red">Recommended　 /　 '+esc(s.role)+'</small>'+btn(esc(action)+' →','go(4)','grow')+'</section>')
 }
}
render();sync();refreshPRs()
loadMail();receivePosting()
setInterval(()=>{if(!document.hidden)loadMail()},900000)
refreshCareer()
setInterval(()=>{if(!document.hidden&&!modal.open)refreshCareer()},900000)
