// Fungal biosorption on loofah — interactive 3D scene (Three.js r170)
// Scale: 1 scene unit = 120 mm in the physical exhibit.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------------- utilities ---------------- */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rand = mulberry32(20261217);
const rr = (a,b)=>a+(b-a)*rand();
const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>t*t*(3-2*t);
const easeOut=t=>1-(1-t)*(1-t);
function rv(s){let v;do{v=V(rr(-1,1),rr(-1,1),rr(-1,1))}while(v.lengthSq()>1);return v.multiplyScalar(s)}
function perpBasis(t){const a=Math.abs(t.y)<0.9?V(0,1,0):V(1,0,0);const n1=V().crossVectors(t,a).normalize();const n2=V().crossVectors(t,n1).normalize();return[n1,n2]}
function randPerp(t){const[n1,n2]=perpBasis(t);const a=rand()*Math.PI*2;return n1.multiplyScalar(Math.cos(a)).add(n2.multiplyScalar(Math.sin(a)))}
function colorize(geo,col,vary=0.08){const n=geo.attributes.position.count;const c=new Float32Array(n*3);const k=1+rr(-vary,vary);for(let i=0;i<n;i++){c[i*3]=col.r*k;c[i*3+1]=col.g*k;c[i*3+2]=col.b*k}geo.setAttribute('color',new THREE.BufferAttribute(c,3));return geo}

/* ---------------- renderer, scene ---------------- */
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
scene.environmentIntensity=0.55;
const camera=new THREE.PerspectiveCamera(34,1,0.02,200);
const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true;controls.dampingFactor=0.08;

function gradTex(inner,outer){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');const gr=g.createRadialGradient(256,230,20,256,256,360);gr.addColorStop(0,inner);gr.addColorStop(1,outer);g.fillStyle=gr;g.fillRect(0,0,512,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
const BG={overview:gradTex('#3a3e44','#121315'),closeup:gradTex('#2c4046','#0c1215'),cellwall:gradTex('#2a3b42','#0b1013')};

const key=new THREE.DirectionalLight(0xfff1de,2.6);key.position.set(-4,8,6);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:1,far:30});key.shadow.bias=-0.0004;key.shadow.normalBias=0.02;
scene.add(key);
const rim=new THREE.DirectionalLight(0xbfd8ff,1.5);rim.position.set(5,3,-6);scene.add(rim);
scene.add(new THREE.HemisphereLight(0xdfe6ee,0x22201c,0.5));

/* ---------------- textures ---------------- */
function streakCanvas(base,dark,light,n=900,lmin=60){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);for(let i=0;i<n;i++){const y=rand()*256,h=rr(.6,2.6),l=rr(lmin,lmin+260);g.globalAlpha=rr(.12,.45);g.fillStyle=rand()<.55?dark:light;g.fillRect(rand()*256-l/2,y,l,h);g.fillRect(rand()*256-l/2+256,y,l,h)}return c}
function tex(c,rx=1,ry=1,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const fibCol=tex(streakCanvas('#e3cb98','#8a6c3e','#fff1cf',1400),1,3);
const fibBump=tex(streakCanvas('#808080','#303030','#d0d0d0'),1,2,false);
function noiseCanvas(n=4000){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,256,256);for(let i=0;i<n;i++){const v=Math.floor(rr(40,220));g.fillStyle=`rgb(${v},${v},${v})`;g.globalAlpha=.5;const s=rr(1,4);g.beginPath();g.arc(rand()*256,rand()*256,s,0,7);g.fill()}return c}
const bioBump=tex(noiseCanvas(),3,3,false);

/* ---------------- materials ---------------- */
const M={
  fiber:new THREE.MeshStandardMaterial({vertexColors:true,map:fibCol,bumpMap:fibBump,bumpScale:4,roughness:.88,metalness:0}),
  node:new THREE.MeshStandardMaterial({color:0xd8c193,roughness:.85,map:fibCol}),
  bio:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.92,sheen:1,sheenColor:new THREE.Color(0xfff8ea),sheenRoughness:.6,bumpMap:bioBump,bumpScale:2}),
  hypha:new THREE.MeshPhysicalMaterial({color:0xe4d8bf,roughness:.7,sheen:.8,sheenColor:new THREE.Color(0xffffff),sheenRoughness:.5,bumpMap:bioBump,bumpScale:.6}),
  fuzz:new THREE.MeshStandardMaterial({color:0xe9e0cc,roughness:1,transparent:true,opacity:.75}),
  dye:new THREE.MeshPhysicalMaterial({color:0xe0287d,roughness:.22,clearcoat:1,clearcoatRoughness:.1,emissive:0x4a0526,emissiveIntensity:.6}),
  metal:new THREE.MeshStandardMaterial({color:0xc4d0dc,metalness:1,roughness:.16,envMapIntensity:1.6}),
  acrylic:new THREE.MeshPhysicalMaterial({color:0xffffff,transmission:1,roughness:.03,thickness:.05,ior:1.49,metalness:0,transparent:true,opacity:1,envMapIntensity:1.2}),
  edge:new THREE.LineBasicMaterial({color:0xdff3ff,transparent:true,opacity:.42}),
  plinth:new THREE.MeshStandardMaterial({color:0x2a2c30,roughness:.6}),
  printed:new THREE.MeshStandardMaterial({color:0x34373b,roughness:.55}),
  led:new THREE.MeshBasicMaterial({color:0xfff4dc}),
  proton:new THREE.MeshBasicMaterial({color:0xfff7c2}),
};

/* ---------------- flow (particles) ---------------- */
// Deterministic timeline: position of every particle is a function of progress p∈[0,1].
// Captured particles are assigned to binding sites in order of arrival, cheapest site first
// (upstream sites fill first → mass-transfer zone moves downstream).
class Flow{
  constructor(o){
    this.o=o;const P=this.P=[];
    const dyeGeo=new THREE.SphereGeometry(1,18,12);dyeGeo.scale(1,.42,.72);
    const metGeo=new THREE.SphereGeometry(1,20,14);
    this.mesh={dye:new THREE.InstancedMesh(dyeGeo,M.dye,o.n.dye),metal:new THREE.InstancedMesh(metGeo,M.metal,o.n.metal)};
    for(const k in this.mesh){const m=this.mesh[k];m.castShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;o.parent.add(m);for(let i=0;i<m.count;i++)m.setColorAt(i,new THREE.Color(1,1,1))}
    const sites=o.sites.map(s=>({...s,used:false}));
    for(const type of['dye','metal'])for(let i=0;i<o.n[type];i++){
      let s;do{s=V(rr(...o.box.x),rr(...o.box.y),rr(...o.box.z))}while(o.reject&&o.reject(s));
      P.push({type,idx:i,s,v:rr(...o.speed),d:rr(...o.delay),xe:rr(...o.xEnd),ph:rand()*6.28,
        axis:rv(1).normalize(),q0:new THREE.Quaternion().setFromEuler(new THREE.Euler(rand()*6,rand()*6,rand()*6)),
        cap:rand()<o.cap[type],site:null});
    }
    const order=[...P].sort((a,b)=>a.d-b.d);
    for(const p of order){if(!p.cap)continue;let best=null,bc=1e9;
      for(const s of sites){if(s.used||(s.accept&&!s.accept.includes(p.type)))continue;const c=o.cost(p.s,s)+rand()*.15;if(c<bc){bc=c;best=s}}
      if(best){best.used=true;p.site=best;p.dist=Math.max(.3,best.p.distanceTo(p.s));p.pd=p.d+p.dist/p.v}else p.cap=false}
    this.protons=null;
    if(o.release){const pm=new THREE.InstancedMesh(new THREE.SphereGeometry(o.release.r,10,8),M.proton,o.n.metal);pm.frustumCulled=false;o.parent.add(pm);this.protons=pm}
    this.m4=new THREE.Matrix4();this.q=new THREE.Quaternion();this.sc=V();this.pos=V();this.col=new THREE.Color();
  }
  update(p,time){
    const o=this.o,{m4,q,sc,pos,col}=this;let out={dye:0,metal:0},bound=0;
    for(const P of this.P){
      const tau=Math.max(0,p-P.d);let flash=0,docked=false;
      if(P.cap){const u=clamp(P.v*tau/P.dist,0,1);const e=easeOut(u);
        pos.copy(P.s).lerp(P.site.p,e);const w=(1-u)*o.wob;pos.y+=Math.sin(u*9+P.ph)*w;pos.z+=Math.cos(u*7+P.ph)*w;
        if(u>=1){docked=true;bound++;flash=p>=P.pd?Math.exp(-(p-P.pd)/.02):0}
      }else{const dist=P.xe-P.s.x;const u=clamp(P.v*tau/dist,0,1);pos.copy(P.s);pos.x+=dist*easeOut(u);pos.y+=Math.sin(u*8+P.ph)*o.wob*.6;
        if(pos.x>o.outX)out[P.type]++}
      if(!docked){pos.x+=Math.sin(time*.9+P.ph)*o.jit;pos.y+=Math.sin(time*.7+P.ph*2)*o.jit;pos.z+=Math.cos(time*.8+P.ph)*o.jit;
        q.setFromAxisAngle(P.axis,time*.6+P.ph).multiply(P.q0)}else q.copy(P.q0);
      const r=o.r[P.type]*(1+flash*.6);sc.set(r,r,r);m4.compose(pos,q,sc);
      const m=this.mesh[P.type];m.setMatrixAt(P.idx,m4);col.setScalar(1+flash*2.2);m.setColorAt(P.idx,col);
      if(this.protons&&P.type==='metal'){let s=0;if(docked&&P.site.rel){const k=clamp((p-P.pd)/.22,0,1);if(k<1){s=1-smooth(k);pos.copy(P.site.head).addScaledVector(P.site.n,.08+k*1.6).add(V(k*1.4,k*.6,0))}}
        sc.setScalar(s);m4.compose(pos,q.identity(),sc);this.protons.setMatrixAt(P.idx,m4)}
    }
    for(const k in this.mesh){this.mesh[k].instanceMatrix.needsUpdate=true;this.mesh[k].instanceColor.needsUpdate=true}
    if(this.protons)this.protons.instanceMatrix.needsUpdate=true;
    this.stats={out,bound,total:this.P.length,n:o.n};
  }
  set visible(v){for(const k in this.mesh)this.mesh[k].visible=v;if(this.protons)this.protons.visible=v}
}

/* water tracers: tiny luminous specks that show the flow direction */
const dotTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.4,'rgba(220,245,255,.5)');gr.addColorStop(1,'rgba(220,245,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
class Tracers{
  constructor(parent,n,box,size,speed,slow){this.box=box;this.speed=speed;this.slow=slow||(()=>1);const a=new Float32Array(n*3);
    for(let i=0;i<n;i++){a[i*3]=rr(...box.x);a[i*3+1]=rr(...box.y);a[i*3+2]=rr(...box.z)}
    this.g=new THREE.BufferGeometry();this.g.setAttribute('position',new THREE.BufferAttribute(a,3));
    this.pts=new THREE.Points(this.g,new THREE.PointsMaterial({map:dotTex,size,transparent:true,opacity:.55,depthWrite:false,color:0xcfefff,blending:THREE.AdditiveBlending}));
    parent.add(this.pts)}
  update(dt,k){const a=this.g.attributes.position.array,b=this.box;for(let i=0;i<a.length;i+=3){a[i]+=dt*this.speed*k*this.slow(a[i],a[i+1],a[i+2]);if(a[i]>b.x[1])a[i]=b.x[0]}this.g.attributes.position.needsUpdate=true}
}

/* ---------------- labels ---------------- */
const labels=[];
function label(view,anchor,title,sub,dx,dy,opt={}){labels.push({view,anchor,title,sub,dx,dy,...opt})}

/* ======================================================================
   1. OVERVIEW — exhibit: loofah segment in a clear acrylic flow channel
   ====================================================================== */
const ov=new THREE.Group();scene.add(ov);
const LEN=2.6,CY=-.15,SEC=[-LEN/6,LEN/6],CUTZ=.42;
const secGroups=[0,1,2].map(()=>{const g=new THREE.Group();ov.add(g);return g});
const front=[];// meshes removed by cutaway
const loofahData={edges:[],nodes:null};

function buildLoofah(){
  const septa=[Math.PI/2,Math.PI/2+2*Math.PI/3,Math.PI/2+4*Math.PI/3];
  const region=(r,th)=>{if(r>.74)return'wall';if(r<.2)return'core';for(const s of septa){const d=Math.abs(((th-s)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);if(d*r<.075)return'septum'}return'cavity'};
  const dens={wall:1,core:.8,septum:.95,cavity:.045};
  const nodes=[];let guard=0;
  while(nodes.length<1350&&guard++<300000){const x=rr(-LEN/2,LEN/2),r=Math.sqrt(rand()),th=rand()*Math.PI*2;const reg=region(r,th);if(rand()>dens[reg])continue;
    nodes.push({p:V(x,CY+r*Math.sin(th),r*Math.cos(th)),reg,sec:x<SEC[0]?0:x<SEC[1]?1:2,rad:0})}
  const n=nodes.length,edges=new Map();
  for(let i=0;i<n;i++){const a=nodes[i],k=a.reg==='cavity'?1:3,maxD=a.reg==='cavity'?.3:.12;const best=[];
    for(let j=0;j<n;j++){if(j===i)continue;const b=nodes[j];if(b.sec!==a.sec)continue;const dx=(a.p.x-b.p.x)*(a.reg==='wall'?.55:.8),dy=a.p.y-b.p.y,dz=a.p.z-b.p.z;const d=dx*dx+dy*dy+dz*dz;if(d>maxD)continue;
      if(best.length<k||d<best[best.length-1][0]){best.push([d,j]);best.sort((x,y)=>x[0]-y[0]);if(best.length>k)best.pop()}}
    for(const[,j]of best){const key=i<j?i+'_'+j:j+'_'+i;if(!edges.has(key))edges.set(key,[Math.min(i,j),Math.max(i,j)])}}
  const straw=new THREE.Color(0xe6cf9f);
  const sets=[0,1,2].map(()=>({fb:[],ff:[],sb:[],sf:[],fzb:[],fzf:[]}));
  const sites=[];const fuzzGeo=new THREE.CylinderGeometry(.0022,.0012,1,3,1);fuzzGeo.translate(0,.5,0);
  for(const[i,j]of edges.values()){const A=nodes[i],B=nodes[j];const a=A.p,b=B.p,len=a.distanceTo(b),d=b.clone().sub(a);
    const curve=new THREE.CatmullRomCurve3([a.clone(),a.clone().addScaledVector(d,.33).add(rv(.12*len)),a.clone().addScaledVector(d,.66).add(rv(.12*len)),b.clone()]);
    const base=(A.reg==='wall'&&B.reg==='wall')?.019:(A.reg==='cavity'||B.reg==='cavity')?.013:.016;const rad=base*rr(.85,1.15);
    A.rad=Math.max(A.rad,rad);B.rad=Math.max(B.rad,rad);
    const isFront=curve.getPoint(.5).z>CUTZ;const S=sets[A.sec];
    const g=colorize(new THREE.TubeGeometry(curve,6,rad,5,false),straw,.1);(isFront?S.ff:S.fb).push(g);
    loofahData.edges.push({curve,rad,sec:A.sec});
    // dead fungal biomass sleeve (partial coverage, lumpy)
    if(rand()<(A.reg==='wall'&&B.reg==='wall'?.3:.5)){
      const t0=rr(0,.3),t1=rr(.6,1),pts=[];for(let k=0;k<=6;k++)pts.push(curve.getPoint(t0+(t1-t0)*k/6));
      const sub=new THREE.CatmullRomCurve3(pts),R2=rad*1.9,TS=12,RS=7;const sg=new THREE.TubeGeometry(sub,TS,R2,RS,false);
      const pa=sg.attributes.position,c=V(),seed=rand()*50;
      for(let ti=0;ti<=TS;ti++){sub.getPointAt(ti/TS,c);const taper=.45+.55*Math.sin(Math.PI*ti/TS);
        for(let rj=0;rj<=RS;rj++){const vi=ti*(RS+1)+rj;const f=taper*(1+.3*(Math.sin(ti*1.7+rj*2.3+seed)*.5+Math.sin(ti*.9-rj*1.3+seed*2)*.5));
          pa.setXYZ(vi,c.x+(pa.getX(vi)-c.x)*f,c.y+(pa.getY(vi)-c.y)*f,c.z+(pa.getZ(vi)-c.z)*f)}}
      sg.computeVertexNormals();colorize(sg,new THREE.Color(0xe3d9c3),.07);(isFront?S.sf:S.sb).push(sg);
      for(let k=0;k<3;k++){const t=rr(.1,.9),p=sub.getPointAt(t),tg=sub.getTangentAt(t),nn=randPerp(tg);
        const dir=nn.clone().multiplyScalar(.7).addScaledVector(tg,rr(-.7,.7)).add(rv(.3)).normalize();
        const m4=new THREE.Matrix4().compose(p.clone().addScaledVector(nn,R2*.8),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),dir),V(.8,rr(.018,.04),.8));
        (isFront?S.fzf:S.fzb).push(m4)}
      if(!isFront)for(let k=0;k<2;k++){const t=rr(.2,.8),p=sub.getPointAt(t),tg=sub.getTangentAt(t),nn=randPerp(tg);
        sites.push({p:p.clone().addScaledVector(nn,R2*1.15+.03),n:nn,sec:A.sec})}
    }
  }
  loofahData.nodes=nodes;
  const ico=new THREE.IcosahedronGeometry(1,1);
  sets.forEach((S,si)=>{const G=secGroups[si];
    const add=(arr,mat,isF)=>{if(!arr.length)return;const m=new THREE.Mesh(mergeGeometries(arr),mat);m.castShadow=m.receiveShadow=true;G.add(m);if(isF)front.push(m)};
    add(S.fb,M.fiber,0);add(S.ff,M.fiber,1);add(S.sb,M.bio,0);add(S.sf,M.bio,1);
    for(const[arr,isF]of[[S.fzb,0],[S.fzf,1]]){const im=new THREE.InstancedMesh(fuzzGeo,M.fuzz,arr.length);arr.forEach((m,i)=>im.setMatrixAt(i,m));G.add(im);if(isF)front.push(im)}
    for(const isF of[0,1]){const ns=nodes.filter(nd=>nd.sec===si&&nd.rad>0&&((nd.p.z>CUTZ)===!!isF));const im=new THREE.InstancedMesh(ico,M.node,ns.length);
      ns.forEach((nd,i)=>im.setMatrixAt(i,new THREE.Matrix4().compose(nd.p,new THREE.Quaternion(),V(1,1,1).multiplyScalar(nd.rad*1.12))));im.castShadow=true;G.add(im);if(isF)front.push(im)}
  });
  return sites;
}
const ovSites=buildLoofah();

// channel + exhibit hardware
const parts={};
function part(name,obj,off){obj.userData.base=obj.position.clone();obj.userData.off=off;parts[name]=obj;ov.add(obj);return obj}
function box(w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m}
function acrylicBox(w,h,d,x,y,z){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M.acrylic);g.add(m);g.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),M.edge));g.position.set(x,y,z);return g}
const CH={x:3.05,yb:-1.25,yt:1.3,z:1.25};
const plMain=new THREE.Group();plMain.add(box(6.9,.4,3.2,M.plinth,0,-1.45,0));plMain.add(box(6.7,.025,.02,M.led,0,-1.33,1.61));part('plinth',plMain,V(0,-1.1,0));
const plSide=new THREE.Group();plSide.add(box(1.9,.4,3.2,M.plinth,4.47,-1.45,0));plSide.add(box(1.7,.025,.02,M.led,4.47,-1.33,1.61));part('plinthSide',plSide,V(1.6,-1.1,0));
part('base',acrylicBox(6.1,.05,2.5,0,-1.225,0),V(0,-.55,0));
part('wallBack',acrylicBox(6.1,2.5,.05,0,.05,-1.225),V(0,0,-1.7));
part('wallFront',acrylicBox(6.1,2.5,.05,0,.05,1.225),V(0,-.3,2.3));
// perforated end frames (open slots = water passes)
function endFrame(x){const g=new THREE.Group();const s=new THREE.Shape();s.moveTo(-1.2,-1.2);s.lineTo(1.2,-1.2);s.lineTo(1.2,1.25);s.lineTo(-1.2,1.25);s.lineTo(-1.2,-1.2);
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){const h=new THREE.Path();h.absarc(-.88+i*.44,-.86+j*.44,.13,0,Math.PI*2,true);s.holes.push(h)}
  const geo=new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false,curveSegments:20});geo.rotateY(Math.PI/2);const m=new THREE.Mesh(geo,M.acrylic);g.add(m);g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,30),M.edge));g.position.set(x,.05,0);return g}
part('endIn',endFrame(-3.075),V(-1.3,0,0));part('endOut',endFrame(3.025),V(.95,0,0));
// cradles
const cradleMat=new THREE.MeshStandardMaterial({color:0x6b6f75,roughness:.5});const cradles=new THREE.Group();for(const x of[-.9,.9]){const s=new THREE.Shape();s.moveTo(-1.05,0);s.lineTo(1.05,0);s.lineTo(1.05,.32);s.absarc(0,1,1.02,-.2,-Math.PI+.2,true);s.lineTo(-1.05,.32);s.lineTo(-1.05,0);
  const geo=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false,curveSegments:40});geo.rotateY(Math.PI/2);const m=new THREE.Mesh(geo,cradleMat);m.position.set(x-.08,-1.2,0);m.scale.set(1,1,1);m.castShadow=m.receiveShadow=true;cradles.add(m)}
cradles.children.forEach(m=>{m.position.y=-1.2;m.position.x-=0});part('cradles',cradles,V(0,-.25,0));
// lattice sections as parts
secGroups.forEach((g,i)=>part('sec'+i,g,V((i-1)*.75,1.15,0)));
// title plaque
function textTex(lines,w=1400,h=300,bg='#15171a'){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);
  lines.forEach(([t,font,col,y])=>{g.font=font;g.fillStyle=col;g.fillText(t,48,y)});const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;return tx}
const plaqueMat=new THREE.MeshStandardMaterial({roughness:.5});
function plaqueTex(){return textTex([['Biosorption by dead fungal biomass','600 76px "Inter Tight", sans-serif','#f1ede4',120],['Phanerochaete chrysosporium immobilized on Luffa cylindrica','italic 400 44px Inter, sans-serif','#cbb688',200],['Dyes and heavy-metal ions bind to the cell walls of heat-inactivated hyphae','400 34px Inter, sans-serif','#9ea3a9',262]])}
function makePlaque(){plaqueMat.map=plaqueTex();
  const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(2.8,.6,.03),[M.printed,M.printed,M.printed,M.printed,plaqueMat,M.printed]);
  g.add(m);g.position.set(-1.2,-1.06,1.43);g.rotation.x=-1.05;m.castShadow=true;return g}
part('plaque',makePlaque(),V(0,.2,.8));
// side module: magnification dome with a ×200 fibre insert
const domeG=new THREE.Group();domeG.position.set(4.35,-1.25,-.55);
const ped=new THREE.Mesh(new THREE.CylinderGeometry(.62,.66,.5,64),M.printed);ped.position.y=.25;ped.castShadow=ped.receiveShadow=true;domeG.add(ped);
const insert=new THREE.Group();insert.position.y=.5;domeG.add(insert);
const glass=new THREE.Group();const dm=new THREE.Mesh(new THREE.SphereGeometry(.6,64,32,0,Math.PI*2,0,Math.PI/2),M.acrylic);glass.add(dm);glass.position.y=.5;domeG.add(glass);
part('dome',domeG,V(1.6,.25,0));
glass.userData.base=glass.position.clone();glass.userData.off=V(0,.75,0);parts.domeGlass=glass;
// cell-wall hand-held cutaway (filled later from the cell-wall model)
const cwMini=new THREE.Group();cwMini.position.set(4.25,-1.05,.95);part('cwMini',cwMini,V(1.6,.55,.6));
// token tray
const tray=new THREE.Group();tray.position.set(4.2,-1.25,1.25);tray.add(box(1.1,.08,.5,M.printed,0,.04,0));
for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,16,12),M.metal);m.position.set(.1+(i%5)*.09,.12,-.08+Math.floor(i/5)*.15);tray.add(m)}
for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),M.dye);m.scale.set(.06,.025,.045);m.position.set(-.45+(i%5)*.09,.11,-.08+Math.floor(i/5)*.15);tray.add(m)}
part('tray',tray,V(1.6,.1,1));
// floor shadow catcher
const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.ShadowMaterial({opacity:.35}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.65;floor.receiveShadow=true;ov.add(floor);
// water volume: contamination haze graded along the flow (dirty in → clear out), surface, tracers
const waterG=new THREE.Group();ov.add(waterG);
const hazeMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uK:{value:1}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uK;varying vec3 vP;void main(){float d=1.-smoothstep(-1.5,1.4,vP.x);float a=mix(.05,.24,d)*uK;vec3 c=mix(vec3(.62,.82,.9),vec3(.62,.36,.44),d);gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}'});
const haze=new THREE.Mesh(new THREE.BoxGeometry(5.98,2.27,2.38),hazeMat);haze.position.y=-.06;haze.renderOrder=2;waterG.add(haze);
const surf=new THREE.Mesh(new THREE.PlaneGeometry(5.98,2.38),new THREE.MeshPhysicalMaterial({color:0xcbeaf5,roughness:.08,transparent:true,opacity:.16,metalness:0,clearcoat:1}));surf.rotation.x=-Math.PI/2;surf.position.y=1.07;waterG.add(surf);
const ovTr=new Tracers(waterG,700,{x:[-3,3],y:[-1.15,1.05],z:[-1.15,1.15]},.035,.55,(x,y,z)=>Math.abs(x)<1.3&&((y-CY)**2+z*z)<1?.35:1);
// flow arrows outside the channel
function chevron(x){const s=new THREE.Shape();s.moveTo(0,.32);s.lineTo(.34,0);s.lineTo(0,-.32);s.lineTo(-.12,-.32);s.lineTo(.2,0);s.lineTo(-.12,.32);
  const m=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,side:THREE.DoubleSide}));m.position.set(x,.05,0);m.rotation.y=-Math.PI/2;m.rotation.z=0;return m}
const arrows=new THREE.Group();for(const x of[-3.55,-3.3])arrows.add(chevron(x));for(const x of[3.35,3.6])arrows.add(chevron(x));
arrows.children.forEach(a=>{a.rotation.set(0,0,0);a.lookAt(a.position.x,a.position.y,a.position.z+1)});ov.add(arrows);

const ovFlow=new Flow({parent:ov,sites:ovSites,n:{dye:170,metal:130},r:{dye:.042,metal:.032},box:{x:[-2.95,-1.45],y:[-1.1,.95],z:[-1.12,1.12]},
  xEnd:[1.65,2.95],cap:{dye:.86,metal:.82},speed:[5.2,7],delay:[0,.38],wob:.06,jit:.012,outX:1.35,
  cost:(s,site)=>(site.p.x+1.3)*1.4+Math.abs(site.p.y-s.y)+Math.abs(site.p.z-s.z)*.8});

// labels — overview
const nodeTop=loofahData.nodes.filter(n=>n.reg==='wall'&&n.p.z<.2&&n.p.y>.6&&n.p.x>0).sort((a,b)=>b.p.y-a.p.y)[0];
label('overview',V(-2.9,.5,-.6),'Contaminated water in','dyes + heavy-metal ions',-50,-30);
label('overview',V(2.7,1.12,-.6),'Treated water out','fewer pollutants',30,-70);
label('overview',nodeTop.p.clone(),'Loofah fibre network','Luffa cylindrica · porous natural support',60,-120);
const cavC=V(1.3,CY+.45*Math.sin(Math.PI/2+Math.PI/3),.45*Math.cos(Math.PI/2+Math.PI/3));
label('overview',cavC,'Seed cavity','large interconnected pores',120,-20);
const bioSite=ovSites.filter(s=>s.p.x>.2&&s.p.x<1.1&&s.p.z>.15&&s.p.y<0).sort((a,b)=>b.p.z-a.p.z)[0]||ovSites[0];
label('overview',bioSite.p.clone(),'Dead fungal biomass','heat-inactivated P. chrysosporium on fibres',120,90);
const ring=new THREE.Mesh(new THREE.TorusGeometry(.13,.007,8,48),new THREE.MeshBasicMaterial({color:0x5fd0c4}));ring.position.copy(bioSite.p);ov.add(ring);
label('overview',bioSite.p.clone(),'Magnify ×200 ›','',-150,70,{go:'closeup'});
label('overview',V(4.35,-.15,-.55),'Close-up dome','×200 hyphae on a fibre',40,-60);
label('overview',V(4.25,-1.0,.95),'Cell-wall cutaway','hand-held model',60,40,{go:'cellwall'});

/* ======================================================================
   2. CLOSE-UP ×200 — one loofah fibre coated with dead hyphae
   ====================================================================== */
const cu=new THREE.Group();scene.add(cu);
const RF=.7;
function fiberMesh(curve,R,seg,col){const TS=seg,RS=48;const g=new THREE.TubeGeometry(curve,TS,R,RS,false);const pa=g.attributes.position,c=V();
  for(let i=0;i<=TS;i++){curve.getPointAt(i/TS,c);for(let j=0;j<=RS;j++){const vi=i*(RS+1)+j;const a=j/RS*Math.PI*2;
    const f=1+.035*Math.sin(a*16+Math.sin(i*.07)*1.5)+.018*Math.sin(a*37+i*.05);pa.setXYZ(vi,c.x+(pa.getX(vi)-c.x)*f,c.y+(pa.getY(vi)-c.y)*f,c.z+(pa.getZ(vi)-c.z)*f)}}
  g.computeVertexNormals();colorize(g,new THREE.Color(col),0);
  const mat=M.fiber.clone();mat.map=tex(streakCanvas('#e8d3a6','#8e7346','#fff3d6',1400,300),4,3);mat.bumpMap=tex(streakCanvas('#808080','#202020','#e0e0e0',1400,300),4,3,false);mat.bumpScale=3;
  const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
const mainCurve=new THREE.CatmullRomCurve3([V(-9,.1,0),V(-4,-.04,0),V(0,0,0),V(4,.06,0),V(9,-.04,0)]);
cu.add(fiberMesh(mainCurve,RF,260,0xffffff));
const backCurve=new THREE.CatmullRomCurve3([V(-6,-3.5,-4.5),V(0,-.6,-4),V(6,2.6,-3.6)]);cu.add(fiberMesh(backCurve,.55,120,0xb9b0a0));
const backCurve2=new THREE.CatmullRomCurve3([V(2,-4,-1.8),V(2.6,0,-2.6),V(3.4,4,-3.4)]);cu.add(fiberMesh(backCurve2,.38,80,0xc7bda9));
// hyphae: random walks over the fibre surface, branching (septate, ~ not to scale)
function genHyphae({R,xr,n,steps,step,rad,lift,center=x=>V(x,0,0)}){const geos=[],curves=[];
  const walk=(x,ph,ang,ns,depth)=>{const pts=[];const off=rand()*6;
    for(let s=0;s<ns;s++){x+=Math.cos(ang)*step;ph+=Math.sin(ang)*step/R;ang+=rr(-.2,.2);
      const r=R+rad*1.6+lift*Math.max(0,Math.sin(s*.55+off))**2;const c=center(x);pts.push(V(c.x,c.y+r*Math.sin(ph),c.z+r*Math.cos(ph)));
      if(depth<2&&s>2&&rand()<.09)walk(x,ph,ang+(rand()<.5?1:-1)*rr(.5,1),Math.floor(ns*.5),depth+1)}
    if(pts.length<3)return;const cv=new THREE.CatmullRomCurve3(pts);curves.push(cv);geos.push(new THREE.TubeGeometry(cv,pts.length*3,rad*rr(.85,1.1),6,false))};
  for(let i=0;i<n;i++)walk(rr(...xr),rand()*Math.PI*2,rand()*Math.PI*2,steps,0);
  return{geo:mergeGeometries(geos),curves}}
const H=genHyphae({R:RF,xr:[-6.5,6.5],n:85,steps:20,step:.24,rad:.036,lift:.14});
const hyMesh=new THREE.Mesh(H.geo,M.hypha);hyMesh.castShadow=hyMesh.receiveShadow=true;cu.add(hyMesh);
// translucent extracellular film on the fibre between hyphae
{const g=new THREE.TubeGeometry(mainCurve,200,RF+.035,48,false);const mat=new THREE.MeshPhysicalMaterial({color:0xefe6d2,roughness:.9,transparent:true,opacity:.28,depthWrite:false});cu.add(new THREE.Mesh(g,mat))}
// binding sites on hyphal surfaces facing the water
const cuSites=[];for(let k=0;k<520;k++){const cv=H.curves[Math.floor(rand()*H.curves.length)];const t=rr(.05,.95),p=cv.getPointAt(t),tg=cv.getTangentAt(t);
  const radial=V(0,p.y,p.z).normalize();let nn=randPerp(tg);if(nn.dot(radial)<.15)nn.addScaledVector(radial,.8).normalize();
  if(Math.abs(p.x)>6)continue;cuSites.push({p:p.clone().addScaledVector(nn,.034+.08),n:nn})}
const cuFlow=new Flow({parent:cu,sites:cuSites,n:{dye:80,metal:64},r:{dye:.1,metal:.075},box:{x:[-11,-6.5],y:[-2.6,3],z:[-2.4,3.2]},
  reject:s=>Math.hypot(s.y,s.z)<1.45,xEnd:[6.5,10],cap:{dye:.85,metal:.8},speed:[22,28],delay:[0,.4],wob:.25,jit:.03,outX:6.4,
  cost:(s,site)=>(site.p.x+6)*.45+Math.abs(Math.atan2(site.p.y,site.p.z)-Math.atan2(s.y,s.z))*1.6});
const cuTr=new Tracers(cu,900,{x:[-12,12],y:[-3.5,4],z:[-3.5,4.5]},.06,2.2,(x,y,z)=>Math.hypot(y,z)<RF+.2?0:1);
{const dyeL=cuFlow.P.find(p=>p.type==='dye'&&p.cap&&p.site.p.x>0&&p.site.p.x<2.2&&p.site.p.z>.3);const metL=cuFlow.P.find(p=>p.type==='metal'&&p.cap&&p.site.p.x>-1.6&&p.site.p.x<0&&p.site.p.z>.3);
  if(dyeL)label('closeup',dyeL.site.p,'Dye bound to hypha','surface attachment only',90,-80,{when:p=>p>=dyeL.pd});
  if(metL)label('closeup',metL.site.p,'Metal ion bound','captured, not degraded',-60,-110,{when:p=>p>=metL.pd})}
label('closeup',V(-3,-.62,.25),'Loofah fibre','cellulose · hemicellulose · lignin',-60,90);
const hyAnchor=H.curves.map(c=>c.getPointAt(.5)).filter(p=>p.z>.5&&p.x>2.5&&p.x<4.5)[0]||V(3,.5,.7);
label('closeup',hyAnchor,'Dead hyphae (biomass)','heat-inactivated, non-growing',-60,130);
label('closeup',hyAnchor,'Cell-wall view ›','',-60,200,{go:'cellwall'});

/* ======================================================================
   3. CELL WALL — cutaway of one hypha with binding groups
   ====================================================================== */
const cw=new THREE.Group();scene.add(cw);const cwStatic=new THREE.Group();cw.add(cwStatic);
const TH0=Math.PI/2+.3+.7,TH1=TH0+2*Math.PI-1.4;// wedge opening faces the viewer
const ptAt=(r,phi,x)=>V(x,r*Math.sin(phi),-r*Math.cos(phi));
function shell(rIn,rOut,len,x0,col,o={}){const s=new THREE.Shape();s.absarc(0,0,rOut,TH0,TH1,false);s.lineTo(rIn*Math.cos(TH1),rIn*Math.sin(TH1));if(rIn>0)s.absarc(0,0,rIn,TH1,TH0,true);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:110});g.rotateY(Math.PI/2);g.translate(x0,0,0);
  // ExtrudeGeometry shape (x,y) → after rotateY: (z=-x) ⇒ matches ptAt(r,phi)
  const m=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({color:col,roughness:o.rough??.7,sheen:o.sheen??0,sheenColor:new THREE.Color(0xffffff),transparent:!!o.op,opacity:o.op??1,clearcoat:o.cc??0}));
  m.castShadow=m.receiveShadow=true;cwStatic.add(m);return m}
const X0=-4.2;
const L={cyto:[0,.92,8.9,0x6b5a44,{op:.85}],mem:[.92,1,8.6,0xe9d27a,{cc:.6,rough:.35}],chitin:[1,1.22,8.0,0xf3eee2,{rough:.6}],glucan:[1.22,1.46,7.3,0xd9bf8c,{rough:.85,sheen:.4}],gp:[1.46,1.56,6.6,0xa88f6a,{rough:.75}]};
for(const k in L){const[a,b,len,col,o]=L[k];shell(a,b,len,X0,col,o)}
// surface detail: chitin microfibrils on exposed band, glucan mesh, glycoprotein knobs
function bandStrands(r,xa,xb,n,col,rad,mode){const geos=[];for(let i=0;i<n;i++){const pts=[];const ph0=rr(TH0,TH1);const turns=mode==='helix'?rr(.25,.4):0;
  for(let k=0;k<=24;k++){const t=k/24;const x=xa+(xb-xa)*t;let ph=ph0+turns*t*Math.PI*2+(mode==='mesh'?Math.sin(t*9+i)*.12:0);if(ph>TH1)continue;pts.push(ptAt(r+(mode==='mesh'?.02*Math.sin(t*20+i):0),ph,x))}
  if(pts.length>3)geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,rad,5,false))}
  const m=new THREE.Mesh(mergeGeometries(geos),new THREE.MeshStandardMaterial({color:col,roughness:.6}));m.castShadow=true;cwStatic.add(m)}
bandStrands(1.225,X0+7.3,X0+8.0,140,0xffffff,.012,'helix');
bandStrands(1.465,X0+6.6,X0+7.3,110,0xc7a86c,.014,'mesh');
{const kn=new THREE.InstancedMesh(new THREE.SphereGeometry(.05,10,8),new THREE.MeshStandardMaterial({color:0x8d7552,roughness:.8}),900);
  for(let i=0;i<900;i++){const p=ptAt(1.56,rr(TH0,TH1),rr(X0,X0+6.6));kn.setMatrixAt(i,new THREE.Matrix4().compose(p,new THREE.Quaternion(),V(1,1,1).multiplyScalar(rr(.6,1.2))))}cwStatic.add(kn)}
// functional groups
const FG=[{k:'carboxyl',col:0xff6a4d,acc:['metal'],w:.3,rel:true},{k:'phosphate',col:0xf2b134,acc:['metal'],w:.18,rel:true},{k:'amine',col:0x4aa3ff,acc:['dye'],w:.24},{k:'hydroxyl',col:0x39c6b0,acc:['dye'],w:.28}];
const cwSites=[];
{const stalkGeo=new THREE.CylinderGeometry(.018,.022,1,6);stalkGeo.translate(0,.5,0);const N=260;const stalk=new THREE.InstancedMesh(stalkGeo,new THREE.MeshStandardMaterial({color:0xcbb894,roughness:.7}),N);
  const heads=FG.map(f=>{const m=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,16,12),new THREE.MeshStandardMaterial({color:f.col,roughness:.35,emissive:f.col,emissiveIntensity:.15}),N);m.count=0;m.castShadow=true;cwStatic.add(m);return m});
  const lo=TH0,hi=TH1;let i=0;
  while(i<N){const phi=rr(lo,hi);const x=rr(X0+.3,X0+6.45);
    // keep groups on the viewer-facing surface
    const p=ptAt(1.56,phi,x);if(!(p.z>-.1||p.y>1.1))continue;
    const n=V(0,p.y,p.z).normalize();const h=rr(.12,.2);const head=p.clone().addScaledVector(n,h);
    stalk.setMatrixAt(i,new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromUnitVectors(V(0,1,0),n),V(1,h,1)));
    let u=rand(),fi=0;while(u>FG[fi].w&&fi<3){u-=FG[fi].w;fi++}const f=FG[fi];const hm=heads[fi];hm.setMatrixAt(hm.count++,new THREE.Matrix4().makeTranslation(head.x,head.y,head.z));
    cwSites.push({p:head.clone().addScaledVector(n,f.acc[0]==='metal'?.07+.12:.07+.1),head,n,accept:f.acc,rel:!!f.rel,k:f.k});i++}
  stalk.castShadow=true;cwStatic.add(stalk)}
const cwFlow=new Flow({parent:cw,sites:cwSites,n:{dye:44,metal:60},r:{dye:.15,metal:.12},box:{x:[-9,-4.6],y:[-.6,3.4],z:[-.4,3.6]},
  reject:s=>Math.hypot(s.y,s.z)<2.1,xEnd:[4,8],cap:{dye:.88,metal:.86},speed:[16,22],delay:[0,.42],wob:.18,jit:.025,outX:3.2,release:{r:.05},
  cost:(s,site)=>Math.abs(Math.atan2(site.p.y,site.p.z)-Math.atan2(s.y,s.z))*2.4});
const cwTr=new Tracers(cw,700,{x:[-10,10],y:[-3,4.5],z:[-3,5]},.06,2,(x,y,z)=>Math.hypot(y,z)<1.8?0:1);
// labels — cell wall
{const ph=TH0+.18;
  label('cellwall',ptAt(1.51,TH1-.02,X0+2.2),'Outer layer','glycoproteins, mannans',-80,-150);
  label('cellwall',ptAt(1.34,TH1-.1,X0+7.0),'β-glucan matrix','',100,-110);
  label('cellwall',ptAt(1.11,TH1-.15,X0+7.7),'Chitin microfibrils','',140,-50);
  label('cellwall',ptAt(.96,TH1-.02,X0+5.4),'Plasma membrane','inactive · no transport into the cell',40,-170);
  const sc=cwSites.find(s=>s.k==='carboxyl'&&s.p.x>-1&&s.p.x<1.5&&s.p.z>.4);if(sc)label('cellwall',sc.head,'Carboxyl / phosphate','bind metal cations',-120,-40);
  const sa=cwSites.find(s=>s.k==='amine'&&s.p.x>-2.5&&s.p.x<0&&s.p.y>1);if(sa)label('cellwall',sa.head,'Amine / hydroxyl','bind dye molecules',-60,-90);
  const firstRel=cwFlow.P.filter(p=>p.type==='metal'&&p.cap&&p.site.rel&&p.site.p.z>.5).sort((a,b)=>a.pd-b.pd)[3];
  if(firstRel)label('cellwall',firstRel.site.head.clone().addScaledVector(firstRel.site.n,.9).add(V(.7,.3,0)),'H⁺ released','ion exchange',70,-40,{when:p=>p>firstRel.pd&&p<firstRel.pd+.2})}
// mini copy of the cell-wall model for the exhibit (hand-held cutaway)
{const mini=cwStatic.clone();mini.scale.setScalar(.075);mini.rotation.y=-.5;cwMini.add(mini);
  const st=new THREE.Mesh(new THREE.BoxGeometry(.75,.08,.3),M.printed);st.position.y=-.18;st.castShadow=st.receiveShadow=true;cwMini.add(st)}
// mini fibre + hyphae for the dome insert
{const c=new THREE.CatmullRomCurve3([V(-.45,.18,0),V(0,.2,0),V(.45,.17,0)]);const f=fiberMesh(c,.09,60,0xffffff);insert.add(f);
  const h=genHyphae({R:.09,xr:[-.38,.38],n:40,steps:10,step:.035,rad:.006,lift:.04,center:x=>V(x,.19,0)});insert.add(new THREE.Mesh(h.geo,M.hypha));
  for(let i=0;i<9;i++){const isD=i%2===0;const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),isD?M.dye:M.metal);const a=rr(0,Math.PI*2),x=rr(-.35,.35);
    m.position.set(x,.19+.13*Math.sin(a),.13*Math.cos(a));m.scale.set(isD?.03:.02,isD?.013:.02,isD?.022:.02);insert.add(m)}
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.5,.55,.06,48),M.printed);base.position.y=.03;insert.add(base);
  for(const x of[-.4,.4]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.02,.03,.16,10),M.printed);p.position.set(x,.1,0);insert.add(p)}}
// exploded-view labels
const EX=[['plinth','1','Main plinth',V(-1.6,-1.3,1.6),-60,60],['plinthSide','2','Side module',V(4.9,-1.3,1.6),40,50],['base','3','Acrylic base plate',V(-2.6,-1.22,-.6),-70,20],
 ['wallBack','4','Rear wall + gradient film',V(2.4,1.2,-1.22),60,-40],['wallFront','4','Removable front wall',V(-1.8,1.1,1.22),40,-30],['endIn','5','Perforated end frames',V(-3.05,1.1,0),-40,-60],
 ['sec0','6A','Loofah lattice A',V(-.9,.85,0),-60,-70],['sec1','6B','Lattice B',V(0,.85,0),0,-110],['sec2','6C','Lattice C',V(.9,.85,0),60,-80],
 ['cradles','7','Lattice cradles',V(.9,-1.0,.8),70,30],['domeGlass','13','Acrylic dome',V(4.35,-.1,-.55),60,-40],['dome','13','×200 fibre insert',V(4.35,-1,-.55),80,10],
 ['cwMini','14','Cell-wall cutaway',V(4.25,-.9,.95),90,10],['tray','10–12','Pollutant tokens',V(4.2,-1.1,1.25),80,40],['plaque','15','Title plaque',V(-1.2,-1,1.5),-90,40]];
EX.forEach(([pn,num,name,pos,dx,dy])=>{const a=new THREE.Object3D();const obj=parts[pn];obj.updateMatrixWorld(true);a.position.copy(obj.worldToLocal(pos.clone()));obj.add(a);
  label('exploded',a,num+'  '+name,'',dx,dy,{num:1})});

/* ---------------- state, views ---------------- */
const CAM={overview:{p:[6.9,2.9,8.1],t:[1.35,-.45,0],min:2,max:16},closeup:{p:[4.2,2.4,8.4],t:[.2,.2,0],min:1.5,max:16},cellwall:{p:[6.6,3.8,7.4],t:[1.4,.7,.3],min:2,max:20},exploded:{p:[8.5,6.4,11.5],t:[.9,-.2,0],min:3,max:24},
  loofah:{p:[2.75,.55,2.6],t:[.7,-.15,0]}};
const S={view:'overview',p:0,playing:false,explode:0,labels:true,cut:true};
const fade=document.getElementById('fade');
function setCam(name){const c=CAM[name];camera.position.set(...c.p);controls.target.set(...c.t);controls.minDistance=c.min||1;controls.maxDistance=c.max||30;controls.update()}
function applyView(){const v=S.view,isOv=v==='overview'||v==='exploded';ov.visible=isOv;cu.visible=v==='closeup';cw.visible=v==='cellwall';
  scene.background=BG[isOv?'overview':v];scene.fog=isOv?null:new THREE.Fog(v==='closeup'?0x101a1d:0x0f171a,10,v==='closeup'?26:30);
  key.castShadow=true;document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));updInfo()}
function go(v,instant){if(!CAM[v])v='overview';if(v===S.view&&!instant)return;const doIt=()=>{S.view=v;applyView();setCam(v);if(location.hash!=='#'+v)history.replaceState(null,'','#'+v)};
  if(instant||matchMedia('(prefers-reduced-motion:reduce)').matches){doIt();return}
  fade.style.opacity=1;setTimeout(()=>{doIt();fade.style.opacity=0},290)}

/* ---------------- info panel ---------------- */
const TXT={
 overview:['Overview: the treatment zone',[
  'Contaminated water carries dissolved dye molecules and heavy-metal ions toward the loofah. Its open, interconnected fibre network gives water many paths and a large surface coated with dead fungal biomass.',
  'As water percolates through the pores, pollutants meet the biomass and bind to its cell walls. Upstream biomass fills first, so the binding zone moves downstream as sites are used up.',
  'Water leaving the loofah carries far fewer pollutants. They are held on the biomass, not destroyed: it can be regenerated by desorption or disposed of safely. When every site is full, removal stops (breakthrough).']],
 closeup:['Close-up ×200: dead hyphae on a fibre',[
  'Heat-inactivated hyphae of P. chrysosporium form a mat on each loofah fibre. The cells are dead: no growth, no metabolism and no enzyme production.',
  'Pollutants reach the hyphal surface and attach to it. Dead cells cannot take them up (no bioaccumulation) or break them down: removal happens at the cell surface (biosorption).',
  'Bound dyes and metal ions stay on the hyphae. Heavy metals are captured, not degraded: they can be recovered by desorption, for example with a dilute acid.']],
 cellwall:['Cell wall: where binding happens',[
  'The wall is a mesh of chitin, β-glucans and glycoproteins. Its surface carries carboxyl, phosphate, amine and hydroxyl groups: the binding sites.',
  'Metal cations bind carboxyl and phosphate groups by ion exchange (H⁺ or light metal ions are released) and complexation. Dyes bind by electrostatic attraction and hydrogen bonding.',
  'Which sites bind best depends on pH: low pH protonates amines (attracting anionic dyes); higher pH deprotonates carboxyls (attracting metal cations and cationic dyes).']],
 exploded:['Exhibit build: exploded view',[
  'Three 3D-printed loofah-lattice sections sit in a clear acrylic channel on a plinth, with a ×200 magnification dome and a hand-held cell-wall cutaway on the side module. Magnets under the biomass coating hold the detachable pollutant tokens. Numbers match the parts list.']]};
const it=document.getElementById('it'),ip=document.getElementById('ip'),lg=document.getElementById('lg'),cnt=document.getElementById('counts');
const LEG={base:[['#e0287d','Synthetic dye'],['#c4d0dc','Heavy-metal ion'],['#e6dcc6','Dead fungal biomass'],['#d9c08e','Loofah fibre']],
  cellwall:[['#e0287d','Dye'],['#c4d0dc','Metal ion'],['#ff6a4d','Carboxyl'],['#f2b134','Phosphate'],['#4aa3ff','Amine'],['#39c6b0','Hydroxyl'],['#fff7c2','H⁺ released']]};
function phaseIdx(){return S.p<=0?0:S.p>=1?2:1}
function updInfo(){const t=TXT[S.view];it.textContent=t[0];ip.textContent=t[1][Math.min(phaseIdx(),t[1].length-1)];
  lg.innerHTML=(LEG[S.view]||LEG.base).map(([c,n])=>`<span><i style="background:${c}"></i>${n}</span>`).join('');
  document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.p===phaseIdx()))}
function updCounts(){const f={overview:ovFlow,closeup:cuFlow,cellwall:cwFlow}[S.view];if(!f||!f.stats){cnt.innerHTML='';return}const s=f.stats;
  const outAll=s.out.dye+s.out.metal,totalIn=s.n.dye+s.n.metal;const rem=Math.round(100*s.bound/totalIn);
  cnt.innerHTML=`<div><b>${s.bound}</b><span>bound to biomass</span></div><div><b>${outAll}</b><span>in outlet water</span></div><div><b>${rem}%</b><span>removed (model)</span></div>`}

/* ---------------- labels rendering ---------------- */
const lblDiv=document.getElementById('labels'),svg=document.getElementById('lines');
labels.forEach(l=>{const d=document.createElement('div');d.className='lb'+(l.go?' go':'')+(l.num?' num':'');d.innerHTML=`<b></b>${l.sub?'<span></span>':''}`;d.querySelector('b').textContent=l.title;if(l.sub)d.querySelector('span').textContent=l.sub;
  if(l.go){d.setAttribute('role','button');d.tabIndex=0;d.onclick=()=>go(l.go);d.onkeydown=e=>{if(e.key==='Enter')go(l.go)}}lblDiv.appendChild(d);l.el=d});
const tmpV=V();
function labelLayout(w,h){const out=[];const view=S.view;
  for(const l of labels){let show=S.labels&&l.view===view;if(show&&l.when&&!l.when(S.p))show=false;if(show&&view==='exploded'&&S.explode<.95)show=false;
    if(show){if(l.anchor.isObject3D)l.anchor.getWorldPosition(tmpV);else tmpV.copy(l.anchor);tmpV.project(camera);if(tmpV.z>1)show=false}
    out.push(show?{l,x:(tmpV.x*.5+.5)*w,y:(-tmpV.y*.5+.5)*h}:{l,hide:1})}return out}
function drawLabelsDOM(){const w=innerWidth,h=innerHeight;let s='';
  for(const o of labelLayout(w,h)){const el=o.l.el;if(o.hide){el.style.display='none';continue}el.style.display='';
    const bx=o.x+o.l.dx,by=o.y+o.l.dy;el.style.left=bx+'px';el.style.top=by+'px';el.style.transform=`translate(${o.l.dx<0?'-100%':'0'},-50%)`;
    const col=o.l.go?'#5fd0c4':'#d9c08e';s+=`<line x1="${o.x}" y1="${o.y}" x2="${bx}" y2="${by}" stroke="${col}" stroke-opacity=".8" stroke-width="1.2"/><circle cx="${o.x}" cy="${o.y}" r="3.2" fill="${col}"/>`}
  svg.innerHTML=s}

/* ---------------- capture (for renders) ---------------- */
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x,y+h);g.closePath()}
window.capture=async function({view,p,cam,W=2400,H=1500,labels:withL=true,explode,cut=true,title}={}){
  if(view){S.view=view;applyView();setCam(view)}if(cam)setCam(cam);if(p!=null){S.p=p;S.playing=false}if(explode!=null)S.explode=explode;S.cut=cut;
  frameUpdate(0,true);const pr=renderer.getPixelRatio();renderer.setPixelRatio(1);renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix();
  for(let i=0;i<3;i++)renderer.render(scene,camera);
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(renderer.domElement,0,0);
  const k=W/1500;
  if(withL){for(const o of labelLayout(W,H)){if(o.hide)continue;const l=o.l;const bx=o.x+l.dx*k,by=o.y+l.dy*k;const col=l.go?'#5fd0c4':'#d9c08e';
    g.strokeStyle=col;g.globalAlpha=.85;g.lineWidth=1.6*k;g.beginPath();g.moveTo(o.x,o.y);g.lineTo(bx,by);g.stroke();g.globalAlpha=1;g.fillStyle=col;g.beginPath();g.arc(o.x,o.y,4*k,0,7);g.fill();
    g.font=`600 ${15*k}px "Inter Tight", Inter, sans-serif`;const tw=g.measureText(l.title).width;g.font=`400 ${13.5*k}px Inter, sans-serif`;const sw=l.sub?g.measureText(l.sub).width:0;
    const bw=Math.max(tw,sw)+22*k,bh=(l.sub?48:30)*k;const x0=l.dx<0?bx-bw:bx,y0=by-bh/2;
    g.fillStyle='rgba(16,18,20,.8)';rrect(g,x0,y0,bw,bh,6*k);g.fill();g.fillStyle=col;g.fillRect(x0,y0,2.5*k,bh);
    g.fillStyle='#eceae4';g.font=`600 ${15*k}px "Inter Tight", Inter, sans-serif`;g.fillText(l.title,x0+11*k,y0+(l.sub?20:20)*k);
    if(l.sub){g.fillStyle='#a3a7ad';g.font=`400 ${13.5*k}px Inter, sans-serif`;g.fillText(l.sub,x0+11*k,y0+39*k)}}}
  if(title){const gr=g.createLinearGradient(0,H-150*k,0,H);gr.addColorStop(0,'rgba(10,11,13,0)');gr.addColorStop(1,'rgba(10,11,13,.85)');g.fillStyle=gr;g.fillRect(0,H-150*k,W,150*k);g.fillStyle='#eceae4';g.font=`600 ${34*k}px "Inter Tight", sans-serif`;g.fillText(title[0],40*k,H-62*k);g.fillStyle='#b5b9be';g.font=`400 ${18*k}px Inter, sans-serif`;g.fillText(title[1],40*k,H-30*k)}
  renderer.setPixelRatio(pr);resize();return c.toDataURL('image/png')};
window.exportModel=async function(kind){
  if(kind==='glb'){const{GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const ex=new GLTFExporter();const res={};
    for(const[n,g]of[['overview_exhibit',ov],['closeup_hyphae',cu],['cellwall_cutaway',cw]]){const was=g.visible;g.visible=true;front.forEach(m=>m.visible=true);
      res[n]=await new Promise((ok,bad)=>ex.parse(g,ok,bad,{binary:true,onlyVisible:false}));g.visible=was}return res}
  if(kind==='stl'){const{STLExporter}=await import('three/addons/exporters/STLExporter.js');const ex=new STLExporter();const res={};const ico=new THREE.IcosahedronGeometry(1,1);
    for(let si=0;si<3;si++){const geos=[];for(const e of loofahData.edges.filter(e=>e.sec===si)){const g=new THREE.TubeGeometry(e.curve,8,Math.max(e.rad,.0125),6,false);g.deleteAttribute('uv');geos.push(g)}
      for(const nd of loofahData.nodes.filter(n=>n.sec===si&&n.rad>0)){const g=ico.clone();g.scale(nd.rad*1.3,nd.rad*1.3,nd.rad*1.3);g.translate(nd.p.x,nd.p.y,nd.p.z);g.deleteAttribute('uv');geos.push(g.index?g.toNonIndexed():g)}
      const ng=geos.map(g=>g.index?g.toNonIndexed():g);const m=mergeGeometries(ng);const cx=[(-LEN/2+SEC[0])/2,0,(SEC[1]+LEN/2)/2][si],hl=[SEC[0]+LEN/2,SEC[1]-SEC[0],LEN/2-SEC[1]][si]/2;
      m.translate(-cx+hl,-CY,0);m.rotateY(-Math.PI/2);// section axis → +Z (print bed)
      m.scale(120,120,120);res['loofah_lattice_section_'+'ABC'[si]]=ex.parse(new THREE.Mesh(m),{binary:true})}return res}};

/* ---------------- loop ---------------- */
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
const scrub=document.getElementById('scrub'),play=document.getElementById('play');
let last=performance.now(),time=0;const DUR=24;
function frameUpdate(dt,force){
  if(S.playing){S.p=Math.min(1,S.p+dt/DUR);if(S.p>=1)S.playing=false}
  const target=S.view==='exploded'?1:0;S.explode+=(target-S.explode)*Math.min(1,dt*4);if(force)S.explode=target;
  const e=smooth(clamp(S.explode,0,1));for(const n in parts){const o=parts[n];o.position.copy(o.userData.base).addScaledVector(o.userData.off,e)}
  const exp=S.explode>.02;waterG.visible=!exp;arrows.visible=!exp;ovFlow.visible=!exp;ring.visible=!exp;
  front.forEach(m=>m.visible=!S.cut||exp);
  const flowK=S.playing?1:S.p<=0?.35:.25;
  if(ov.visible){ovFlow.update(S.p,time);ovTr.update(dt,flowK)}if(cu.visible){cuFlow.update(S.p,time);cuTr.update(dt,flowK)}if(cw.visible){cwFlow.update(S.p,time);cwTr.update(dt,flowK)}
  scrub.value=Math.round(S.p*1000);play.textContent=S.playing?'❚❚':'▶';updInfo();updCounts()}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;frameUpdate(dt);controls.update();renderer.render(scene,camera);drawLabelsDOM();requestAnimationFrame(loop)}

/* ---------------- UI ---------------- */
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.v));
document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{const i=+b.dataset.p;if(i===0){S.p=0;S.playing=false}else if(i===1){if(S.p>=1)S.p=0;S.playing=true}else{S.p=1;S.playing=false}});
play.onclick=()=>{if(S.playing)S.playing=false;else{if(S.p>=1)S.p=0;S.playing=true}};
scrub.oninput=()=>{S.p=scrub.value/1000;S.playing=false};
document.getElementById('lbl').onchange=e=>S.labels=e.target.checked;
document.getElementById('cut').onchange=e=>S.cut=e.target.checked;
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.target.type!=='checkbox')return;const m={'1':'overview','2':'closeup','3':'cellwall','4':'exploded'};if(m[e.key])go(m[e.key]);if(e.key===' '&&e.target===document.body){e.preventDefault();play.click()}});
addEventListener('hashchange',()=>go(location.hash.slice(1)));
const hot=window.claude?.hot;hot?.snapshot?.(()=>({view:S.view,p:S.p}));
const start=d=>{S.view=CAM[location.hash.slice(1)]?location.hash.slice(1):(d?.view||'overview');S.p=d?.p??0;applyView();setCam(S.view);resize();document.getElementById('load').remove();requestAnimationFrame(loop)};
document.fonts.ready.then(()=>{plaqueMat.map?.dispose();plaqueMat.map=plaqueTex();plaqueMat.needsUpdate=true});
hot?.ready?hot.ready(start):start(hot?.data??{});
