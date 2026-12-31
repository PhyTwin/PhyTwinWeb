import React, {useEffect,useRef,useState,useMemo} from 'react'
import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {models,geometryPoint,dimensions} from '../lib/fusionGeometry.js'
import {buildConceptDevice,deviceLegend,deviceSource} from '../lib/fusionDevice.js'
import './fusion-lab.css'
const defaults=id=>Object.fromEntries(models[id].fields.map(f=>[f.key,f.value]))
const fmt=x=>Number(x).toFixed(3).replace(/\.?0+$/,'')
function surfaceGeometry(id,p){
 const U=120,V=64,positions=[],indices=[]
 for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){positions.push(...geometryPoint(id,p,i/U*Math.PI*2,j/V*(id==='frc'?Math.PI:Math.PI*2)))}
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){const a=i*(V+1)+j,b=a+V+1;indices.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();return g
}
function Stage({id,p,mode,viewKey,cameraView}){
 const host=useRef(null),world=useRef(null),[error,setError]=useState('')
 useEffect(()=>{
  const el=host.current;let renderer
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})}catch(e){setError('本浏览器未能初始化 WebGL；数值几何计算仍可使用。');return}
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0c141e')
  const camera=new THREE.PerspectiveCamera(40,1,.05,160);camera.position.set(10,8,13)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace
  el.appendChild(renderer.domElement)
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=2;controls.maxDistance=65
  scene.add(new THREE.HemisphereLight(0xc2e6ff,0x28303d,2.4))
  const key=new THREE.DirectionalLight(0xe9f9ff,3);key.position.set(7,13,9);scene.add(key)
  const rim=new THREE.DirectionalLight(0x82b7dd,2);rim.position.set(-9,4,-7);scene.add(rim)
  const grid=new THREE.GridHelper(18,18,0x4b6c85,0x243647);grid.position.y=-4.1;scene.add(grid)
  const obj=new THREE.Group();scene.add(obj);const render=()=>renderer.render(scene,camera);world.current={renderer,scene,camera,controls,obj,render};controls.addEventListener('change',render)
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render()}
  const observer=new ResizeObserver(resize);observer.observe(el);resize()
  render()
  return()=>{observer.disconnect();controls.removeEventListener('change',render);controls.dispose();scene.traverse(x=>{x.geometry?.dispose();if(x.material) x.material.dispose?.()});renderer.dispose();renderer.domElement.remove();world.current=null}
 },[])
 useEffect(()=>{
  const w=world.current;if(!w)return
  for(const item of [...w.obj.children]){w.obj.remove(item);item.traverse(x=>{x.geometry?.dispose();x.material?.dispose?.()})}
  w.obj.rotation.set(0,0,id==='frc'?Math.PI/2:0)
  const g=surfaceGeometry(id,p),color=models[id].color
  const plasma=new THREE.Group();plasma.name='plasma-boundary'
  const material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.16,metalness:.06,roughness:.34,side:THREE.DoubleSide,transparent:mode==='assembly',opacity:mode==='assembly'?.82:1})
  plasma.add(new THREE.Mesh(g,material))
  if(mode!=='device'){
   const count=id==='frc'?12:24
   for(let i=0;i<count;i++){
    const phi=i/count*2*Math.PI,pts=[];for(let j=0;j<=64;j++)pts.push(new THREE.Vector3(...geometryPoint(id,p,phi,j/64*(id==='frc'?Math.PI:2*Math.PI))))
    const geo=new THREE.BufferGeometry().setFromPoints(pts);plasma.add(new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xe6f6ff,transparent:true,opacity:.22})))
   }
   w.obj.add(plasma)
  }else{g.dispose();material.dispose()}
  if(mode!=='plasma'){
   const device=buildConceptDevice(id,p,mode);w.obj.add(device);w.obj.updateMatrixWorld(true)
   const b=new THREE.Box3().setFromObject(device);let parts=0;device.traverse(x=>{if(x.isMesh)parts++})
   host.current.dataset.deviceBounds=[...b.min.toArray(),...b.max.toArray()].map(x=>x.toFixed(4)).join(',')
   host.current.dataset.deviceParts=String(parts)
  }else{host.current.dataset.deviceBounds='';host.current.dataset.deviceParts='0'}
  host.current.dataset.viewMode=mode
  const b=g.boundingBox;host.current.dataset.geometryBounds=[...b.min.toArray(),...b.max.toArray()].map(x=>x.toFixed(4)).join(',');w.render()
 },[id,p,mode])
 useEffect(()=>{
  const w=world.current;if(!w)return
  const poses={iso:[10,8,13],top:[0,20,.001],front:[0,0,20],side:[20,0,0]}
  w.camera.position.set(...poses[cameraView]);w.controls.target.set(0,0,0);w.controls.update();w.render()
 },[id,viewKey,cameraView])
 return <div className="fusion-stage"><div ref={host} className="fusion-gl" aria-label="随参数实时变化的三维装置和等离子体边界"/><div className="fusion-stage-label">结构与边界联动示意 · 非工程尺寸/磁平衡求解</div>{error&&<p className="fusion-error">{error}</p>}<div className="fusion-stage-hint">拖动旋转 · 滚轮缩放 · 右键平移</div></div>
}
export default function RealtimeLab(){
 const [id,setId]=useState('tokamak'),[p,setP]=useState(defaults('tokamak')),[mode,setMode]=useState('assembly'),[view,setView]=useState('iso'),[viewKey,setViewKey]=useState(0)
 const m=models[id],d=useMemo(()=>dimensions(id,p),[id,p])
 const select=k=>{setId(k);setP(defaults(k));setView('iso');setMode('assembly');setViewKey(n=>n+1)}
 const adjust=(f,v)=>{const n=Number(v);if(Number.isFinite(n))setP(q=>({...q,[f.key]:Math.min(f.max,Math.max(f.min,n))}))}
 return <main className="fusion-console" style={{'--fc-accent':m.color}}>
  <header className="fusion-head"><div><div className="fusion-kicker">PHY TWIN / GEOMETRY LAB</div><h1>仿真实验室</h1><p>三种磁约束装置 · 分层结构与参数化几何演示</p></div><span className="fusion-status"><i/> 实时几何联动</span></header>
  <nav className="fusion-models" aria-label="选择模型">{Object.entries(models).map(([k,x],i)=><button key={k} aria-pressed={id===k} onClick={()=>select(k)}><span className="fusion-number">0{i+1}</span><div><strong>{x.name}</strong><small>{x.en}</small></div></button>)}</nav>
  <section className="fusion-panel fusion-view">
   <div className="fusion-toolbar"><div><strong>{m.name}</strong><small>{m.summary}</small></div><div className="fusion-tools">{[['assembly','装置＋等离子体'],['cutaway','剖视'],['device','仅装置'],['plasma','仅等离子体']].map(([k,v])=><button key={k} aria-pressed={mode===k} onClick={()=>setMode(k)}>{v}</button>)}<span className="fusion-separator"/>{[['iso','等轴'],['front','正视'],['side','侧视'],['top','俯视']].map(([k,v])=><button key={k} aria-pressed={view===k} onClick={()=>{setView(k);setViewKey(n=>n+1)}}>{v}</button>)}</div></div>
   <Stage id={id} p={p} mode={mode} viewKey={viewKey} cameraView={view}/>
   <div className="fusion-legend"><span><i className="fusion-swatch plasma"/>等离子体边界</span>{deviceLegend[id].map(([k,v])=><span key={k}><i className={'fusion-swatch '+k}/>{v}</span>)}<a href={deviceSource[id].url} target="_blank" rel="noreferrer">{deviceSource[id].label} ↗</a></div>
   <div className="fusion-readout"><span><i/>设备示意包络与边界随几何参数同步变更</span><span>等离子体尺寸单位：m　|　装置部件为结构示意，非实际尺寸</span></div>
  </section>
  <div className="fusion-bottom">
   <section className="fusion-panel fusion-block"><div className="fusion-title"><h2>模型参数</h2><button className="fusion-reset" onClick={()=>setP(defaults(id))}>恢复默认</button></div>
    {m.fields.map(f=><label className="fusion-field" key={id+f.key}><div><strong>{f.label}</strong><span><input aria-label={f.label+'数值'} type="number" min={f.min} max={f.max} step={f.step} value={p[f.key]} onChange={e=>adjust(f,e.target.value)}/> {f.unit}</span></div><input aria-label={f.label} type="range" min={f.min} max={f.max} step={f.step} value={p[f.key]} onChange={e=>adjust(f,e.target.value)}/><small>{f.desc}</small></label>)}
   </section>
   <section className="fusion-panel fusion-block"><div className="fusion-title"><h2>公式与假设</h2></div><div className="fusion-formula">{m.formula.map(f=><div key={f}>{f}</div>)}</div><p className="fusion-assumption">{m.assumptions} 装置部件使用概念性包络随动，而非根据线圈和放电条件反求等离子体形状；不用于加工或性能计算。</p><small>φ：环向角；θ：截面角；ρ：柱坐标径向距离；V：解析几何体积。</small></section>
   <section className="fusion-panel fusion-block"><div className="fusion-title"><h2>计算结果</h2><span className="fusion-tag">解析值</span></div><dl className="fusion-results">{[['几何体积 V',d.volume,'m³'],['最大径向宽度',d.radial,'m'],['最大轴向高度',d.axial,'m'],[id==='frc'?'长径比 L/(2a)':'大纵横比 R/a',d.ratio,'–']].map(([n,v,u])=><div key={n}><dt>{n}</dt><dd>{fmt(v)} <small>{u}</small></dd></div>)}</dl><p className="fusion-assumption">由上方公式实时重算，无拟合数据。实际磁场、等离子体输运、稳定性及聚变功率均未计算。</p></section>
  </div>
 </main>
}
