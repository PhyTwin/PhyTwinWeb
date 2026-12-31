const field = (key,label,unit,min,max,step,value,desc)=>({key,label,unit,min,max,step,value,desc})
export const models = {
 tokamak:{name:'托卡马克核聚变',en:'Tokamak',color:'#6ccfde',summary:'轴对称环形等离子体边界的几何演示。',fields:[
 field('R','大半径 R','m',2.5,5,.1,3.4,'旋转轴到截面中心的距离'),
 field('a','小半径 a','m',.5,1.5,.05,1,'截面的水平半径'),
 field('k','截面拉长比 κ','–',1,2.3,.05,1.65,'垂直半径与水平半径之比')],
 formula:['ρ(θ) = R + a cos θ','z(θ) = κ a sin θ','x = ρ cos φ,  y = ρ sin φ','V = 2π² R κ a²'],
 assumptions:'椭圆截面绕轴完整旋转，R > a。只计算几何体积，不代表磁流体平衡、温度、推力或聚变增益。'},
 frc:{name:'场反向位形聚变',en:'FRC',color:'#efb96e',summary:'用旋转椭球展示典型细长闭合边界的外形，不展示磁场。',fields:[
 field('a','边界半径 a','m',.45,1.65,.05,.9,'旋转椭球赤道半径'),
 field('L','轴向总长度 L','m',2,7,.1,4.6,'椭球两端之间轴向距离')],
 formula:['ρ(θ) = a sin θ','z(θ) = (L/2) cos θ','x = ρ cos φ,  y = ρ sin φ','V = (4π/3) a² (L/2)'],
 assumptions:'理想旋转椭球近似，仅为边界形状与几何计算；无法凭外形判定磁场反转、磁通、稳定性或约束性能。'},
 stellarator:{name:'仿星器三维平衡',en:'Stellarator',color:'#b6a2f0',summary:'展示扭转椭圆环形边界。非真实三维MHD平衡求解。',fields:[
 field('R','大半径 R','m',2.5,5,.1,3.7,'中心圆半径'),
 field('a','截面半径 a','m',.45,1.25,.05,.85,'截面长半轴'),
 field('e','截面短长轴比 ε','–',.4,.9,.05,.6,'截面短半轴 b = εa'),
 field('n','几何扭转周期 N','–',1,5,1,3,'一周内椭圆截面的几何旋转次数')],
 formula:['u = a cos θ, v = εa sin θ','α = Nφ','ρ = R + u cos α − v sin α','z = u sin α + v cos α','x = ρ cos φ,  y = ρ sin φ','V = 2π² R ε a²'],
 assumptions:'等截面椭圆沿中心圆旋转，R > a。N仅表示几何扭转次数，不是磁力线旋转变换。没有VMEC或其他平衡解输入，不能标注为已计算磁平衡。'}
}
export function geometryPoint(id,p,phi,theta){
 const c=Math.cos, s=Math.sin;let rho,z
 if(id==='frc'){rho=p.a*s(theta);z=p.L/2*c(theta)}
 else if(id==='tokamak'){rho=p.R+p.a*c(theta);z=p.k*p.a*s(theta)}
 else{const u=p.a*c(theta),v=p.e*p.a*s(theta),al=p.n*phi;rho=p.R+u*c(al)-v*s(al);z=u*s(al)+v*c(al)}
 return [rho*c(phi),z,rho*s(phi)]
}
export function dimensions(id,p){
 if(id==='frc')return {volume:2*Math.PI/3*p.a**2*p.L,radial:2*p.a,axial:p.L,ratio:p.L/(2*p.a)}
 if(id==='tokamak')return {volume:2*Math.PI**2*p.R*p.k*p.a**2,radial:2*(p.R+p.a),axial:2*p.k*p.a,ratio:p.R/p.a}
 return {volume:2*Math.PI**2*p.R*p.e*p.a**2,radial:2*(p.R+p.a),axial:2*p.a,ratio:p.R/p.a}
}
