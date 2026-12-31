import assert from 'node:assert/strict'
import { models, dimensions, geometryPoint } from '../src/lib/fusionGeometry.js'
assert.deepEqual(Object.keys(models), ['tokamak','frc','stellarator'])
for (const [id,m] of Object.entries(models)){
 const p=Object.fromEntries(m.fields.map(f=>[f.key,f.value]))
 const b=dimensions(id,p)
 assert.ok(Number.isFinite(b.volume)&&b.volume>0)
 for(const f of m.fields){
  const q={...p,[f.key]:f.max}
  const points=(v)=>Array.from({length:17},(_,i)=>geometryPoint(id,v,i*Math.PI/8, Math.PI/3))
  assert.notDeepEqual(points(p),points(q),id+': '+f.key+' should change mesh')
 }
}
const p={R:3,a:1,k:2}
assert.ok(Math.abs(dimensions('tokamak',p).volume-12*Math.PI**2)<1e-10)
assert.ok(Math.abs(dimensions('frc',{a:1,L:6}).volume-4*Math.PI)<1e-10)
console.log('All three models: every parameter changes actual geometry; analytic volumes verified.')
