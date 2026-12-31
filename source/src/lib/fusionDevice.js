import * as THREE from 'three'
import {geometryPoint} from './fusionGeometry.js'
// Educational assembly shells: illustrative envelopes, never machine/fabrication geometry.
// In particular, no current, field, coil optimization or equilibrium is calculated.
const angle=2*Math.PI
function material(color,opacity=1){return new THREE.MeshStandardMaterial({color,metalness:.55,roughness:.38,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1})}
function mesh(group,geometry,mat,name){const m=new THREE.Mesh(geometry,mat);m.name=name;group.add(m);return m}
function ring(group,radius,y,thickness,mat,name){
 const m=mesh(group,new THREE.TorusGeometry(radius,thickness,10,96),mat,name);m.rotation.x=Math.PI/2;m.position.y=y;return m
}
function tube(group,points,mat,name,thickness){
 const curve=new THREE.CatmullRomCurve3(points,true,'centripetal')
 return mesh(group,new THREE.TubeGeometry(curve,80,thickness,9,true),mat,name)
}
function shellGeometry(id,p,cut){
 const U=96,V=40,points=[],indices=[]
 const start=cut?Math.PI*.60:0,span=cut?Math.PI*1.52:angle
 for(let i=0;i<=U;i++)for(let j=0;j<=V;j++)points.push(...geometryPoint(id,p,start+i/U*span,j/V*angle))
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){const a=i*(V+1)+j,b=a+V+1;indices.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();return g
}
export function buildConceptDevice(id,p,mode='assembly'){
 const root=new THREE.Group(),vessel=new THREE.Group(),coils=new THREE.Group(),support=new THREE.Group()
 root.name='concept-device';vessel.name='vacuum-vessel';coils.name='magnetic-coils';support.name='support-structure';root.add(vessel,coils,support)
 const cut=mode==='cutaway',devonly=mode==='device'
 // Display-only colors and envelopes, deliberately not dimensions of a real device.
 const steel=()=>material('#a7bdce',devonly?.86:.36),metal=()=>material('#869aaf',.95),copper=()=>material('#d6a365'),dark=()=>material('#394c62'),edge=()=>material('#b3c9df')
 if(id==='frc'){
  const radius=p.a*1.28,len=p.L+1.20,thick=.09
  const start=cut?Math.PI*.55:0,span=cut?Math.PI*1.50:angle
  mesh(vessel,new THREE.CylinderGeometry(radius,radius,len,96,1,true,start,span),steel(),'cylindrical vessel shell')
  for(const side of [-1,1]){
   ring(vessel,radius,side*len/2,thick,metal(),'end flange')
   const neck=mesh(vessel,new THREE.CylinderGeometry(radius*.65,radius*.65,.55,64,1,true),steel(),'end chamber')
   neck.position.y=side*(len/2+.27)
   ring(vessel,radius*.65,side*(len/2+.55),.08,edge(),'end ring')
  }
  const slots=8
  for(let i=0;i<slots;i++){if(cut&&i%3===0)continue;ring(coils,radius+.16,-len*.41+i*len*.82/(slots-1),.10,copper(),'external magnet ring')}
  for(const y of [-len*.33,len*.33]){ring(support,radius+.33,y,.095,dark(),'support ring')}
  // The entire assembly is turned horizontally by the viewport, like a laboratory vessel.
 }else{
  const a=p.a+.23,deviceP={...p,a}
  mesh(vessel,shellGeometry(id,deviceP,cut),steel(),'toroidal vessel shell')
  const count=id==='tokamak'?12:15
  for(let i=0;i<count;i++){
   const phi=i/count*angle
   if(cut&&phi>0.30&&phi<1.70)continue
   const pts=[]
   for(let j=0;j<48;j++){
    const th=j/48*angle
    if(id==='tokamak'){
     const rho=p.R+(a+.22)*Math.cos(th),z=(p.k*p.a+.48)*Math.sin(th)
     pts.push(new THREE.Vector3(rho*Math.cos(phi),z,rho*Math.sin(phi)))
    }else{
     // Schematic non-planar loop around the twisted vessel, not an engineered stellarator winding.
     const f=phi+.10*Math.sin(th+p.n*phi)
     pts.push(new THREE.Vector3(...geometryPoint(id,{...p,a:a+.23,e:Math.max(p.e,.55)},f,th)))
    }
   }
   tube(coils,pts,copper(),id==='tokamak'?'toroidal coil representation':'non-planar coil representation',.10)
  }
  const radius=p.R+a+.40
  for(const sign of [-1,1]){
   const y=sign*(id==='tokamak'?p.k*p.a+.55:p.a+.52)
   ring(support,radius,y,.085,dark(),'outer support ring')
  }
  if(id==='tokamak'){
   const cr=Math.max(.18,p.R-p.a-.68),h=2*(p.a*p.k+.62)
   const core=mesh(coils,new THREE.CylinderGeometry(cr,cr,h,48),metal(),'central solenoid representation')
   for(let i=0;i<5;i++){ring(coils,cr+.02,-h*.42+i*h*.84/4,.06,copper(),'central solenoid band')}
   for(const sign of [-1,1])ring(coils,p.R+a*.80,sign*(p.k*p.a+.82),.095,copper(),'poloidal coil representation')
  }
 }
 return root
}
export const deviceLegend={
 tokamak:[['vessel','环形真空室'],['coil','环向磁体 / 极向磁体 / 中心螺线管'],['support','支撑环']],
 frc:[['vessel','直筒约束室及端腔'],['coil','外部轴向磁场线圈示意'],['support','支撑环']],
 stellarator:[['vessel','扭转真空室'],['coil','非平面外部磁体示意'],['support','支撑环']]
}
export const deviceSource={
 tokamak:{label:'ITER 装置结构（官方）',url:'https://www.iter.org/project/tokamak-assembly'},
 frc:{label:'美国能源部 FRC 概念综述',url:'https://science.osti.gov/-/media/fes/fesac/pdf/2008/Toroidal_alternates_panel_report.pdf'},
 stellarator:{label:'IPP Wendelstein 7-X 结构（官方）',url:'https://www.ipp.mpg.de/1471940/wendelstein_7_x'}
}
