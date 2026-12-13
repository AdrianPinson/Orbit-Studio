let url=''
const field=id=>document.getElementById(id)
async function capture(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 if(!/^https?:/.test(tab.url))return
 const source=new URL(tab.url)
 url=(source.origin+source.pathname).slice(0,1000)
 const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{
 let job={}
 for(const node of document.querySelectorAll('script[type="application/ld+json"]')){
  try{const d=JSON.parse(node.textContent),j=[].concat(d['@graph']||d).find(x=>x['@type']==='JobPosting');if(j){job=j;break}}catch{}
 }
 const t=document.createElement('template');t.innerHTML=job.description||''
 const pay=job.baseSalary?.value
 return {company:job.hiringOrganization?.name||document.querySelector('[class*="company-name"]')?.innerText||'',role:job.title||document.querySelector('h1')?.innerText||document.title,notes:getSelection().toString()||t.content.textContent||document.querySelector('#jobDescriptionText,#job-details,[data-automation-id="jobPostingDescription"],.job__description')?.innerText||'',pay:pay?[job.baseSalary.currency,pay.minValue,pay.maxValue,pay.unitText].filter(Boolean).join(' '):''}
 }})
 for(const [id,value] of Object.entries(result))field(id).value=String(value).slice(0,field(id).maxLength)
}
capture().catch(()=>{})
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const data={url}
 for(const id of ['company','role','pay','notes'])data[id]=field(id).value
 chrome.tabs.create({url:'https://example.invalid/#job='+encodeURIComponent(JSON.stringify(data))})
}
