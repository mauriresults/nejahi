import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {known,assemble,sqlFor} from './core.mjs'
import {checkLive} from './monitor.mjs'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('.',import.meta.url))
const project='/accounts/'+process.env.CLOUDFLARE_ACCOUNT_ID+'/pages/projects/mauri-results'
const origin='https://api.cloudflare.com/client/v4'
async function api(path,token,body){
  const headers={Authorization:'Bearer '+token}
  if(body && !(body instanceof FormData)){
    headers['Content-Type']='application/json'
    body=JSON.stringify(body)
  }
  const response=await fetch(origin+path,{method:body?'POST':'GET',headers,body,cache:'no-store',signal:AbortSignal.timeout(45000)})
  if(!response.ok) throw Error('Pages HTTP '+response.status)
  const data=await response.json()
  if(!data.success)throw Error('Pages API')
  return data.result
}
const types={json:'application/json',html:'text/html',css:'text/css',js:'application/javascript',xml:'application/xml',svg:'image/svg+xml',txt:'text/plain',webmanifest:'application/manifest+json'}

export async function makeSnapshot(query){
  const files={},exams=[]
  const catalog=async()=>query('SELECT table_name,year,title_ar,title_fr,search_mode,number_column,score_column,decision_column,track_column,wilaya_column,moughataa_column,centre_column,total_rows,created_at FROM public.published_exams WHERE is_active=true ORDER BY table_name')
  const active=await catalog()
  const sources=known.filter(x=>x.year==='2025')
  for(const record of active){
    const preset=known.find(x=>x.table_name===record.table_name)
    // Only reviewed tables and fields are eligible for a public snapshot.
    if(!preset || preset.year!=='2026' || preset.year!==String(record.year) ||
       preset.number_column!==record.number_column || preset.score_column!==record.score_column ||
       preset.search_mode!==record.search_mode || !Number.isSafeInteger(+record.total_rows) || +record.total_rows<1)
      throw Error('Review the active exam schema before publishing')
    sources.push({...preset,total_rows:record.total_rows})
  }
  if(!active.length)throw Error('No active exams. Refusing to silently remove a year.')
  for(const t of sources.sort((a,b)=>b.year.localeCompare(a.year)||known.findIndex(i=>i.id===a.id)-known.findIndex(i=>i.id===b.id))){
    const parts=Math.max(1,Math.ceil(Number(t.total_rows)/45000))
    const groups=[]
    for(let j=0;j<parts;j++)groups.push(...await query(sqlFor(t,j,parts)))
    let input=groups
    if(t.search_mode!=='concours'){
      const shards=new Map()
      for(const {p,batch} of groups){
        if(!shards.has(p))shards.set(p,[])
        for(const row of JSON.parse(batch))shards.get(p).push(row)
      }
      input=Array.from(shards,([p,rows])=>({p,batch:JSON.stringify(rows.sort((a,b)=>a[0]-b[0]))}))
    }
    const out=assemble(t,input)
    if(exams.some(e=>e.id===t.id))throw Error('Duplicate exam')
    exams.push(out.stats)
    Object.assign(files,out.files)
  }
  const signature=JSON.stringify(active)
  const check=async()=>{if(JSON.stringify(await catalog())!==signature)throw Error('Catalog changed during snapshot')}
  await check()
  const order=['bac26','bepc26','c26','e126','e426','s26','bac25','bepc25','c25','e125','s25']
  exams.sort((a,b)=>b.year.localeCompare(a.year)||order.indexOf(a.id)-order.indexOf(b.id))
  const version=new Date().toISOString()
  files['catalog.json']=JSON.stringify({version,exams})
  for(const f of await readdir(root+'/web')){
    if(!/^[\w.-]+$/.test(f)||!Object.hasOwn(types,f.split('.').pop()))throw Error('Unexpected asset')
    files[f]=await readFile(root+'/web/'+f,'utf8')
  }
  if(Object.keys(files).length>20000)throw Error('Pages file limit')
  return {files,check,version}
}

export async function deploy({files,check,version},token,branch='main'){
  if(!token || !/^[0-9a-f]{32}$/.test(process.env.CLOUDFLARE_ACCOUNT_ID||''))throw Error('Missing Pages configuration')
  const {jwt}=await api(project+'/upload-token',token)
  const manifest={},assets=new Map()
  for(const [file,value] of Object.entries(files)){
    const ext=file.split('.').pop()
    const key=createHash('sha256').update(ext+':'+value).digest('hex').slice(0,32)
    manifest['/'+file]=key
    const bytes=Buffer.from(value)
    if(bytes.length>25*1024*1024)throw Error('Oversized file')
    assets.set(key,{key,value:bytes.toString('base64'),base64:true,metadata:{contentType:types[ext]+'; charset=utf-8'}})
  }
  const keys=[...assets.keys()]
  for(let i=0;i<keys.length;i+=1000){
    const hashes=keys.slice(i,i+1000)
    const missing=await api('/pages/assets/check-missing',jwt,{hashes})
    for(let j=0;j<missing.length;j+=200)await api('/pages/assets/upload',jwt,missing.slice(j,j+200).map(k=>assets.get(k)))
    await api('/pages/assets/upsert-hashes',jwt,{hashes})
  }
  await check()
  const form=new FormData()
  form.append('manifest',JSON.stringify(manifest))
  form.append('branch',branch)
  form.append('commit_message','Results '+version)
  form.append('_headers',new Blob([await readFile(root+'/headers.txt','utf8')]),'_headers')
  const deployment=await api(project+'/deployments',token,form)
  for(let i=0;i<25;i++){
    await new Promise(resolve=>setTimeout(resolve,2000))
    const d=await api(project+'/deployments/'+deployment.id,token)
    if(d.latest_stage.status==='failure')throw Error('Deployment failed')
    if(d.latest_stage.name==='deploy'&&d.latest_stage.status==='success'){
      if(d.uses_functions)throw Error('Expected static deployment')
      await checkLive(d.url,version)
      return {id:d.id,url:d.url,version,ok:true}
    }
  }
  return {id:deployment.id,version,pending:true}
}


export async function syncPages(production=false){
  const token=process.env.CLOUDFLARE_API_TOKEN
  if(!token||!process.env.NEON_DATABASE_URL)throw Error('Missing publishing credentials')
  const {neon}=await import('@neondatabase/serverless')
  const db=neon(process.env.NEON_DATABASE_URL)
  const built=await makeSnapshot(sql=>db.query(sql,[],{fetchOptions:{cache:'no-store'}}))
  const preview=await deploy(built,token,'verify')
  if(!preview.ok)throw Error('Preview pending. No production change.')
  if(!production)return preview
  const before=await api(project,token)
  const previous=before.canonical_deployment?.id
  if(!previous||before.production_branch!=='main')throw Error('Check production project')
  try{
    const live=await deploy(built,token,'main')
    if(!live.ok)throw Error('Deployment pending. Check Pages before retrying.')
    await checkLive('https://mauri-results.pages.dev',built.version)
    return {...live,previous}
  }catch(err){
    const current=(await api(project,token)).canonical_deployment
    if(current?.id!==previous&&current?.deployment_trigger?.metadata?.commit_message==='Results '+built.version){
      await api(project+'/deployments/'+previous+'/rollback',token,{})
      await checkLive('https://mauri-results.pages.dev')
    }
    throw err
  }
}
if(import.meta.main){
  const mode=process.argv[2]
  if(!['preview','publish'].includes(mode))throw Error('Choose preview or publish')
  try{console.log(await syncPages(mode==='publish'))}
  catch{console.error('Publication did not finish. Inspect Pages and verify the current deployment.');process.exitCode=1}
}
