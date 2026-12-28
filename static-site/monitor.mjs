import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
export async function verify(origin='https://mauri-results.pages.dev',version){
  const url=new URL(origin)
  assert.match(url.origin,/^https:\/\/(?:[a-z0-9-]+\.)?mauri-results\.pages\.dev$/)
  async function get(path,json=true){
    const response=await fetch(new URL(path,url),{signal:AbortSignal.timeout(12000),redirect:'error',cache:'no-store'})
    assert.ok(response.ok,'Unavailable: '+path.split('/').slice(0,2).join('/'))
    return json?response.json():response.text()
  }
  const catalog=await get('/catalog.json')
  if(version)assert.equal(catalog.version,version)
  assert.ok(catalog.exams.length>0)
  const html=await get('/',false)
  assert.ok(html.includes('/site.js'))
  for(const file of ['/site.js','/site.css','/brand.svg',...(html.includes('lookup.js')?['/lookup.js']:[])]){
    assert.ok((await get(file,false)).length>200)
  }
  for(const e of catalog.exams){
    assert.match(e.id,/^[\w]+$/)
    assert.ok(e.count>0 && e.top?.length>0,e.id+': empty exam')
    const [id,score,centre]=e.top[0]
    if(e.centre){
      const centres=await get('/d/'+e.id+'/centres.json')
      assert.equal(centres[centre]?.length,3)
    }
    const rows=await get('/d/'+e.id+'/'+(e.centre?centre:id%256)+'.json')
    assert.ok(rows.some(row=>row[0]===id&&row[1]===score),e.id+': lookup mismatch')
  }
  return {version:catalog.version,exams:catalog.exams.length,records:catalog.exams.reduce((n,e)=>n+e.count,0)}
}
export async function checkLive(url,version){
  for(let i=0;i<3;i++){
    try{return await verify(url,version)}
    catch(err){if(i===2) throw err; await sleep(5000*(i+1))}
  }
}
if(import.meta.main) console.log(await checkLive(process.argv[2]))
