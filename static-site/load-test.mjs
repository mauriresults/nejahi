// Local only. Use synthetic records to exercise the same JSON parsing and search as the browser.
import {resolveResult} from './web/lookup.js'
const files=Array.from({length:256},(_,p)=>JSON.stringify(Array.from({length:300},(_,i)=>[i*256+p,'11.50',1,i+1,'SN',''])))
const n=100000, start=performance.now()
let errors=0
for(let i=0;i<n;i++){
  const num=(i*179)%76800
  const result=resolveResult(JSON.parse(files[num%256]),num)
  if(result.row?.[0]!==num||result.row[1]!=='11.50')errors++
}
console.log({lookups:n,errors,seconds:(performance.now()-start)/1000})
process.exitCode=errors?1:0
