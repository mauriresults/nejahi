import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolveResult} from './web/lookup.js'
import {assemble,known,sqlFor} from './core.mjs'
const sample=[5,'15.50',1,3,'M','A']
test('duplicate resolution never guesses a rank or result',()=>{
  assert.equal(resolveResult([],5).row,undefined)
  assert.deepEqual(resolveResult([sample],5).row,sample)
  const second=[5,'15.50',1,4,'M','A']
  const common=resolveResult([sample,second],5)
  assert.ok(common.shared)
  assert.equal(common.row[3],0)
  assert.equal(sample[3],3)
  second[1]='17.50'
  assert.ok(resolveResult([sample,second],5).ambiguous)
  second[5]='B'
  assert.deepEqual(resolveResult([sample,second],5).choices,['A','B'])
})
test('public export omits identity columns, validates totals and partitions',()=>{
  for (const t of known) assert.doesNotMatch(sqlFor(t),/"(?:Nom|DATEN|NNI|Lieu|NOM_AR)"/i)
  const t={...known[0],total_rows:2}
  const group={p:5,batch:JSON.stringify([[5,'15٫50','Admis',3,'M','A'],[5,'15.5','Admis',4,'M','B']])}
  const out=assemble(t,[group])
  assert.equal(out.stats.duplicates,1)
  assert.equal(out.stats.passed,2)
  assert.equal(out.stats.top.length,0)
  assert.equal(Object.keys(out.files).length,256)
  assert.deepEqual(JSON.parse(out.files['d/bepc26/5.json'])[0],sample)
  assert.throws(()=>assemble(t,[]))
  assert.throws(()=>assemble(t,[{...group,p:6}]))
  assert.throws(()=>sqlFor({...t,table_name:'bad"table'}))
})
test('concours numbers are unique by centre, not globally',()=>{
  const groups=['A','B'].map(z=>({z,w:'W',m:'M',batch:'[[1,"171.5",null,null,null,null]]'}))
  const {stats,files}=assemble({...known[1],total_rows:2},groups)
  assert.equal(stats.duplicates,0)
  assert.equal(JSON.parse(files['d/c26/centres.json']).length,2)
  assert.throws(()=>assemble(known[1],[{...groups[0],z:''}]))
})
