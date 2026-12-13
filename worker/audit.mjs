// Read only fixed public source paths. No user data travels to GitHub.
const paths=[
 [
  "src/main/java/com/example/banker/BranchReads.java",
  "src/main/java/com/example/banker/BankService.java",
  "src/test/java/com/example/banker/BranchReadsTest.java"
 ],
 [
  "src/main/java/io/github/example/worldtemps/service/DashboardQuery.java",
  "src/main/java/io/github/example/worldtemps/service/TemperatureAnalysis.java",
  "src/test/java/io/github/example/worldtemps/service/LocationIdentityTest.java"
 ],
 [
  "src/main/java/war/Simulation.java",
  "src/main/java/war/Replay.java",
  "src/test/java/war/ReplaySimulationTest.java"
 ]
]
for(const list of paths)list.push("README.md")
export async function audit(url,repos,reply){
 const id=url.searchParams.get('repo')
 if(!/^[012]$/.test(id||''))return reply({},400)
 const base='https://api.github.com/repos/example-owner/'+repos[id]
 const read=async path=>{
  const res=await fetch(base+path,{headers:{'User-Agent':'OrbitStudio','Accept':'application/vnd.github+json'},redirect:'error',signal:AbortSignal.timeout(8500)})
  if(!res.ok)throw Error('Source unavailable')
  return res.json()
 }
 const {sha}=await read('/commits/main')
 if(!/^[a-f0-9]{40}$/.test(sha))throw Error('Missing commit')
 const files=await Promise.all(paths[id].map(async path=>{
  try{
   const file=await read('/contents/'+path+'?ref='+sha)
   if(file.encoding!=='base64'||file.size>150000)return null
   return {path,sha:file.sha,lines:new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))).split('\n')}
  }catch{return null}
 }))
 if(!files.some(Boolean))return reply({},503)
 return reply({sha,files})
}
