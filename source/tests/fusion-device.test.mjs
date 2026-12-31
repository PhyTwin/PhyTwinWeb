import assert from 'node:assert/strict'
import * as THREE from 'three'
import {models} from '../src/lib/fusionGeometry.js'
import {buildConceptDevice} from '../src/lib/fusionDevice.js'
const meshSignature=g=>{
 let sum=0,count=0
 g.traverse(m=>{if(m.isMesh){count++;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=13)sum+=Math.abs(p.getX(i))+Math.abs(p.getY(i))+Math.abs(p.getZ(i));sum+=m.position.length()}})
 return [count,sum]
}
for(const [id,model] of Object.entries(models)){
 const p=Object.fromEntries(model.fields.map(f=>[f.key,f.value])),base=buildConceptDevice(id,p,'assembly')
 assert.ok(base.getObjectByName('vacuum-vessel'));assert.ok(base.getObjectByName('magnetic-coils'));assert.ok(base.getObjectByName('support-structure'))
 const a=meshSignature(base);assert.ok(a[0]>=5)
 for(const f of model.fields){
  assert.notDeepEqual(meshSignature(buildConceptDevice(id,{...p,[f.key]:f.max},'assembly')),a,id+' device responds to '+f.key)
 }
 assert.ok(meshSignature(buildConceptDevice(id,p,'cutaway'))[0]<a[0],id+' cutaway hides device elements')
}
console.log('PASS device layers and all parameter dependencies; cutaway removes front pieces.')
