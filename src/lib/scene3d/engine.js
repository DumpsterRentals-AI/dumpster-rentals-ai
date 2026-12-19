// 3D dumpster scene, in feet: the dumpster at its real size, the load inside it and a
// person for scale. Plain JavaScript on purpose: it is a self-contained drawing engine
// ported from the standalone size helper. The page talks to it through createScene().
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * @param {HTMLElement} stage  box the scene fills
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} tagBox  empty overlay for the measurement labels
 * @param {{accent?: string}} [opts]  accent: the brand colour, any CSS colour
 */
export function createScene(stage, canvas, tagBox, opts = {}) {
const ACCENT=new THREE.Color(opts.accent||"#059669");
const lite=(navigator.hardwareConcurrency||8)<=4||matchMedia("(max-width:900px)").matches; // lighter settings for phones and older computers
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,lite?1.5:2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,1,900);
{const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.5}
function tex(w,h,draw,rep){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Golden-hour light: a warm low sun, a pink rim and a cool fill, under a soft sunset sky. Still a plain measured space.
scene.background=tex(4,256,(g,w,h)=>{const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,"#e9eeec");d.addColorStop(.6,"#f5f5f5");d.addColorStop(1,"#fafafa");g.fillStyle=d;g.fillRect(0,0,w,h)});
scene.fog=new THREE.Fog(0xf5f5f5,260,820);
const hemi=new THREE.HemisphereLight(0xffffff,0xe8e8e8,.9),sun=new THREE.DirectionalLight(0xfff3e2,2.9),rim=new THREE.DirectionalLight(0xd1fae5,.3),fill=new THREE.DirectionalLight(0xffffff,.35);
sun.position.set(42,50,58);sun.castShadow=true;sun.shadow.mapSize.set(lite?1024:2048,lite?1024:2048);Object.assign(sun.shadow.camera,{left:-62,right:62,top:62,bottom:-62,near:1,far:240});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;sun.shadow.radius=3;
rim.position.set(-55,28,-45);fill.position.set(-30,22,60);scene.add(hemi,sun,rim,fill);
const SM={},M=(c,r=.8,m=0)=>{const k=c+"|"+r+"|"+m;return SM[k]||(SM[k]=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}))},mat=c=>typeof c=="number"?M(c):c;
const mesh=(geo,m,x,y,z,p)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,c,x,y,z,p=scene)=>mesh(new THREE.BoxGeometry(w,h,d),mat(c),x,y,z,p);
const rb=(w,h,d,r,c,x,y,z,p)=>mesh(new RoundedBoxGeometry(w,h,d,2,Math.max(.01,Math.min(r,w/2.05,h/2.05,d/2.05))),mat(c),x,y,z,p);
const cyl=(r,len,c,x,y,z,p,ax="y",r2=r)=>{const o=mesh(new THREE.CylinderGeometry(r2,r,len,14),mat(c),x,y,z,p);if(ax=="x")o.rotation.z=Math.PI/2;else if(ax=="z")o.rotation.x=Math.PI/2;return o};
const ball=(r,c,x,y,z,p=scene)=>mesh(new THREE.SphereGeometry(r,20,14),mat(c),x,y,z,p);
const flat=(w,d,c,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({color:c,roughness:.96}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m};
// A plain studio floor with one measured pad. No scenery: only the driveway, the bin and a person for scale.
const lawn=flat(1800,1800,0xfafafa,0,0,0);
const drive=flat(1,1,0xdde4ea,0,.05,0);
let marks=null;
// ---- shapes that are made once and reused ----
const keep=g=>{g.userData.keep=true;return g};
function lump(g,amp,sd){const a=g.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i),v=Math.sin(Math.round(x*500)*.0259+Math.round(y*500)*.1564+Math.round(z*500)*.0754+sd*4.1)*43758.5453,k=1+((v-Math.floor(v))-.5)*2*amp;a.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return keep(g)}
const LUMP=[1,2,3].map(i=>lump(new THREE.SphereGeometry(1,14,10),.13,i)),ROCK=[7,8,9,10].map(i=>lump(new THREE.IcosahedronGeometry(1,1),.22,i)),MOUND=lump(new THREE.SphereGeometry(1,18,8,0,Math.PI*2,0,Math.PI/2),.06,3),KNOT=keep(new THREE.ConeGeometry(.2,.34,8));
// ---- materials ----
const PAINT=tex(512,512,(g,w,h)=>{g.fillStyle="#2a3037";g.fillRect(0,0,w,h);const r=rng(7);
 for(let i=0;i<2600;i++){g.fillStyle=`rgba(${r()<.5?255:0},${r()<.5?255:0},${r()<.5?255:0},${r()*.035})`;g.fillRect(r()*w,r()*h,1+r()*3,1+r()*3)}
 for(let i=0;i<70;i++){g.strokeStyle=`rgba(255,255,255,${.03+r()*.09})`;g.lineWidth=.5+r();g.beginPath();const x=r()*w,y=r()*h;g.moveTo(x,y);g.lineTo(x+(r()-.5)*90,y+(r()-.5)*26);g.stroke()}
 for(let i=0;i<60;i++){const x=r()*w,y=h-r()*r()*h*.5,R=2+r()*9,gr=g.createRadialGradient(x,y,0,x,y,R);gr.addColorStop(0,"rgba(160,80,36,.55)");gr.addColorStop(1,"rgba(160,80,36,0)");g.fillStyle=gr;g.fillRect(x-R,y-R,2*R,2*R)}
 const d=g.createLinearGradient(0,h*.6,0,h);d.addColorStop(0,"rgba(200,172,140,0)");d.addColorStop(1,"rgba(200,172,140,.3)");g.fillStyle=d;g.fillRect(0,0,w,h)},true);
const PH=o=>new THREE.MeshPhysicalMaterial(o);
const STEEL=PH({map:PAINT,roughness:.42,metalness:.5,clearcoat:.55,clearcoatRoughness:.3}),FRAME=PH({color:0x1b2026,roughness:.5,metalness:.6,clearcoat:.3,clearcoatRoughness:.4}),RIBM=PH({color:0x30373f,roughness:.45,metalness:.55,clearcoat:.4,clearcoatRoughness:.35});
const GLASS=PH({color:0x2a3742,transparent:true,opacity:.2,roughness:.12,depthWrite:false});
const CHROME=M(0xd3dade,.22,1),YEL=M(0xffd21f,.55),WHEEL=M(0x3c434b,.4,.8);
const WOODT=tex(256,256,(g,w,h)=>{g.fillStyle="#dcc09a";g.fillRect(0,0,w,h);const r=rng(11);for(let i=0;i<90;i++){g.strokeStyle=`rgba(110,70,30,${.06+r()*.16})`;g.lineWidth=.6+r()*2.2;const y=r()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+(r()-.5)*14,w*.7,y+(r()-.5)*14,w,y+(r()-.5)*8);g.stroke()}},true);
const WM={},woodM=c=>WM[c]||(WM[c]=new THREE.MeshStandardMaterial({map:WOODT,color:c,roughness:.72})),TONE=[0xffffff,0xd9b48a,0xb98a5e,0x8f6a44];
const MATT=new THREE.MeshStandardMaterial({roughness:.92,map:tex(256,256,(g,w,h)=>{g.fillStyle="#f4f1ea";g.fillRect(0,0,w,h);g.strokeStyle="rgba(120,130,150,.28)";g.lineWidth=2;for(let k=-h;k<w+h;k+=32){g.beginPath();g.moveTo(k,0);g.lineTo(k+h,h);g.stroke();g.beginPath();g.moveTo(k+h,0);g.lineTo(k,h);g.stroke()}},true)});
const CARDM=new THREE.MeshStandardMaterial({roughness:.9,map:tex(128,128,(g,w,h)=>{g.fillStyle="#c79b63";g.fillRect(0,0,w,h);const r=rng(5);for(let i=0;i<500;i++){g.fillStyle=`rgba(90,60,20,${r()*.08})`;g.fillRect(r()*w,r()*h,6+r()*20,1)}},true)});
const SCREEN=PH({color:0x0a1016,roughness:.06,metalness:.3,clearcoat:1}),ENAMEL=PH({color:0xf4f6f7,roughness:.22,clearcoat:.7,clearcoatRoughness:.15}),BAGM=PH({color:0x1b2025,roughness:.3,clearcoat:.5,clearcoatRoughness:.3});
const FS=(c,r=1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,flatShading:true});
const CONC=FS(0xa3a8ab),BRICKM=M(0xa64a31,.9),DIRTM=FS(0x6d4c31),GRAVM=FS(0x92948f),LEAF=FS(0x4f9e43,.9),LEAF2=FS(0x3a7f37,.9),BARK=M(0x5e4732,.95),METM=M(0xbfc6cc,.3,1),RUSTM=M(0x8c4d2c,.7,.6),SHING=M(0x3b3e44,1),DRYW=M(0xebe8e0,.95),TILE=PH({color:0xdfe8ee,roughness:.2,clearcoat:.6}),TAPE=M(0xddcba4,.5);
const MIX=[0x8a5a2b,0xe9e3d6,0x5d646d,0xc9a26a,0x6f9d5a,0xd9d2c2,0xa8743f,0x9ca3af,0x7c8792];
// one loose piece of debris
function piece(t,p,x,y,z,r,s=1){let m;const pk=a=>a[Math.floor(r()*a.length)];
 if(t=="plank")m=box((1.4+r()*2.4)*s,.12,(.3+r()*.3)*s,woodM(pk(TONE)),x,y,z,p);
 else if(t=="sheet")m=box((1.1+r()*1.5)*s,.07,(.8+r()*1.1)*s,DRYW,x,y,z,p);
 else if(t=="bag"){m=mesh(pk(LUMP),r()<.75?BAGM:M(0xe9eef2,.5),x,y,z,p);m.scale.set((.75+r()*.3)*s,(.55+r()*.2)*s,(.7+r()*.3)*s)}
 else if(t=="box")m=rb((.9+r()*.8)*s,(.7+r()*.6)*s,(.8+r()*.6)*s,.03,CARDM,x,y,z,p);
 else if(t=="brick")m=box(.67*s,.2*s,.31*s,BRICKM,x,y,z,p);
 else if(t=="conc"){m=mesh(pk(ROCK),CONC,x,y,z,p);m.scale.set((.5+r()*.6)*s,(.22+r()*.2)*s,(.45+r()*.5)*s)}
 else if(t=="rock"){m=mesh(pk(ROCK),GRAVM,x,y,z,p);m.scale.setScalar((.18+r()*.22)*s)}
 else if(t=="shingle")m=box((1.4+r()*1.4)*s,.05,(.5+r()*.5)*s,SHING,x,y,z,p);
 else if(t=="leaf"){m=mesh(pk(LUMP),r()<.5?LEAF:LEAF2,x,y,z,p);m.scale.set((.7+r()*.7)*s,(.4+r()*.4)*s,(.7+r()*.6)*s)}
 else if(t=="stick")m=cyl(.05+r()*.06,(1.5+r()*2.5)*s,BARK,x,y,z,p);
 else if(t=="pipe")m=cyl(.07+r()*.07,(1.5+r()*2.5)*s,r()<.6?METM:RUSTM,x,y,z,p);
 else if(t=="tile")m=box(.8*s,.05,.8*s,TILE,x,y,z,p);
 else m=box((.6+r()*1.4)*s,(.15+r()*.3)*s,(.4+r()*.9)*s,M(pk(MIX),.8),x,y,z,p);
 if(t=="stick"||t=="pipe")m.rotation.set(Math.PI/2+(r()-.5)*.35,0,r()*3.14);else if(t=="bag"||t=="leaf"||t=="conc"||t=="rock")m.rotation.y=r()*6.28;else m.rotation.set((r()-.5)*.5,r()*3.14,(r()-.5)*.5);
 return m}
// a small mound of mixed pieces inside a box X by Y by Z
function pile(g,X,Y,Z,r,types,n){const s=Math.min(1,Math.min(X,Z)/3.2);for(let i=0;i<n;i++){const u=r()*2-1,v=r()*2-1,d=u*u+v*v;if(d>=1)continue;piece(types[i%types.length],g,u*X*.4,-Y/2+.1+Y*.8*Math.sqrt(1-d)*(.25+.75*r()),v*Z*.4,r,s)}}
const mound=(g,X,Y,Z,m)=>{const o=mesh(MOUND,m,0,-Y/2,0,g);o.scale.set(X/2,Y,Z/2);return o};
// one listed item, drawn at its real size around the middle of group g
function item(u,g,r){
 const X=u.dx*.95,Y=u.dy*.97,Z=u.dz*.95,k=u.kind,n=(u.name||"").toLowerCase(),c=new THREE.Color(u.col).getHex();
 if(k=="couch"){const f=M(c,.95),f2=M(c,.86);rb(X,Y*.42,Z,.12,f,0,-Y*.29,0,g);rb(X,Y*.62,Z*.24,.14,f,0,Y*.17,-Z*.38,g);for(const q of[-1,1])rb(X*.1,Y*.7,Z,.12,f,q*X*.45,-Y*.13,0,g);
  const nc=X>6?3:2,cw=X*.78/nc;for(let i=0;i<nc;i++)rb(cw*.95,Y*.16,Z*.66,.1,f2,(i-(nc-1)/2)*cw,0,Z*.1,g)}
 else if(k=="chair"){const f=/lawn|patio|fold|camp/.test(n)?M(0xf2f5f7,.5):/office/.test(n)?M(0x2a3038,.7):/recliner|arm/.test(n)?M(c,.95):woodM(TONE[2]);
  if(/recliner|arm/.test(n)){rb(X,Y*.45,Z,.14,f,0,-Y*.27,0,g);rb(X*.25,Y*.6,Z,.14,f,-X*.37,Y*.2,0,g);for(const q of[-1,1])rb(X*.8,Y*.62,Z*.14,.1,f,X*.05,-Y*.12,q*Z*.43,g)}
  else{rb(X,Y*.09,Z,.04,f,0,-Y*.05,0,g);rb(X*.1,Y*.52,Z,.04,f,-X*.45,Y*.24,0,g);for(const a of[-1,1])for(const b of[-1,1])cyl(.06,Y*.45,f,a*X*.42,-Y*.275,b*Z*.42,g)}}
 else if(k=="table"){const w=woodM(/patio|picnic/.test(n)?TONE[0]:TONE[2]);rb(X,Math.max(.12,Y*.08),Z,.04,w,0,Y*.46,0,g);for(const a of[-1,1])for(const b of[-1,1])box(.22,Y*.92,.22,w,a*(X/2-.2),-Y*.04,b*(Z/2-.2),g);
  if(/desk|bench/.test(n)){box(X*.28,Y*.55,Z*.88,w,X*.33,Y*.15,0,g);for(let i=0;i<2;i++)ball(.06,CHROME,X*.33,Y*(.3-i*.25),Z*.45,g)}}
 else if(k=="tv"){rb(X,Y,Z,.04,M(0x15191e,.5),0,0,0,g);box(X*.95,.02,Z*.92,SCREEN,0,Y/2+.012,0,g)}
 else if(k=="flat"){const w=woodM(TONE[1]);
  if(/mattress|box spring/.test(n)){rb(X,Y,Z,Math.min(.25,Y*.4),MATT,0,0,0,g);box(X*1.004,Y*.14,Z*1.004,M(/box/.test(n)?0x8b97a3:0x9ec6e8,.8),0,0,0,g)}
  else if(/door/.test(n)){const d=M(0xf1efe9,.6),d2=M(0xe1dcd1,.6);box(X,Y,Z,d,0,0,0,g);for(const q of[-1,1])box(X*.36,.02,Z*.7,d2,q*X*.24,Y/2+.01,0,g);ball(.12,CHROME,X*.44,Y/2+.08,Z*.36,g)}
  else if(/pallet/.test(n)){for(let i=0;i<5;i++)box(X*.14,Y*.25,Z,w,(i-2)*X*.21,Y*.37,0,g);for(let q=-1;q<2;q++)box(X,Y*.5,Z*.1,w,0,-Y*.1,q*Z*.44,g)}
  else if(/bed|crib/.test(n)){for(const q of[-1,1])box(X,Y*.4,Z*.06,w,0,0,q*Z*.47,g);box(X*.04,Y,Z,w,-X*.48,0,0,g);box(X*.04,Y*.6,Z,w,X*.48,-Y*.2,0,g);for(let i=0;i<6;i++)box(X*.05,Y*.15,Z*.9,w,(i-2.5)*X*.16,-Y*.1,0,g)}
  else if(/bike/.test(n)){const tm=M(0x20252b,.7),fm=M(c,.4,.6);for(const q of[-1,1]){const t=mesh(new THREE.TorusGeometry(Z*.3,.07,8,22),tm,q*X*.32,0,0,g);t.rotation.x=Math.PI/2}cyl(.05,X*.62,fm,0,0,0,g,"x");const b=cyl(.05,Z*.5,fm,X*.05,0,Z*.1,g,"z");b.rotation.y=.5;cyl(.04,Z*.4,CHROME,X*.3,.05,0,g,"z")}
  else{rb(X,Y,Z,.05,M(0x2c3239,.5,.5),0,0,0,g);box(X*.6,.03,Z*.7,M(0x15191e,.9),-X*.1,Y/2+.012,0,g)}}
 else if(k=="appl"){rb(X,Y,Z,.08,ENAMEL,0,0,0,g);
  if(/washer|dryer|dishwasher/.test(n)){const R=Math.min(X,Z)*.3;cyl(R*1.12,.05,CHROME,-X*.08,Y/2+.02,0,g);cyl(R,.07,SCREEN,-X*.08,Y/2+.025,0,g);box(X*.16,.03,Z*.86,M(0xc9d0d6,.4),X*.4,Y/2+.012,0,g)}
  else if(/fridge|stove|microwave/.test(n)){box(.03,.02,Z*.96,M(0xaab2b9,.4),X*.14,Y/2+.01,0,g);cyl(.05,X*.3,CHROME,-X*.14,Y/2+.09,Z*.36,g,"x");cyl(.05,X*.16,CHROME,X*.3,Y/2+.09,Z*.36,g,"x")}
  else if(/water/.test(n)){cyl(Y*.2,.2,M(0xb9c0c6,.3,.8),X*.5,0,0,g,"x")}}
 else if(k=="bag"||k=="clothes"){const m=k=="bag"?BAGM:M(0xeef2f5,.45),o=mesh(LUMP[u.i%3],m,0,0,0,g);o.scale.set(X/2,Y/2,Z/2);o.rotation.y=u.i;mesh(KNOT,m,0,Y*.5,0,g);
  if(k=="clothes")for(let i=0;i<4;i++){const b=mesh(LUMP[i%3],M([0xd4558a,0x2b9ed4,0xf2b84b,0x6f9d5a][i],.95),(r()-.5)*X*.5,Y*.12+r()*Y*.1,(r()-.5)*Z*.5,g);b.scale.setScalar(Math.min(X,Z)*.2)}}
 else if(k=="ybag"){rb(X,Y,Z,.12,M(0xb38d5b,.9),0,0,0,g);for(let i=0;i<4;i++){const b=mesh(LUMP[i%3],i%2?LEAF:LEAF2,X*.5,(r()-.5)*Y*.5,(r()-.5)*Z*.5,g);b.scale.setScalar(Y*.22)}}
 else if(k=="trash")pile(g,X,Y,Z,r,["bag","bag","box","bag","mix","bag","plank"],16);
 else if(k=="cbox"||k=="elec"){rb(X,Y,Z,.03,CARDM,0,0,0,g);box(X*1.004,.02,Z*.16,TAPE,0,Y/2+.012,0,g);
  if(k=="elec"){rb(X*.5,Y*.3,Z*.45,.03,M(0x22272d,.4),-X*.1,Y*.6,0,g);box(X*.44,.02,Z*.38,SCREEN,-X*.1,Y*.76,0,g);rb(X*.3,Y*.18,Z*.3,.03,M(0xdfe3e6,.4),X*.28,Y*.55,Z*.15,g)}}
 else if(k=="roll"){cyl(Y/2,X,M(c,.95),0,0,0,g,"x");for(const q of[-1,1]){cyl(Y/2*.72,.02,M(0xd8cfc0,.9),q*(X/2+.005),0,0,g,"x");cyl(Y/2*.36,.03,M(0x8a7a66,.9),q*(X/2+.012),0,0,g,"x")}}
 else if(k=="lamp"){const br=M(0xb8935a,.35,.9);cyl(Y*.45,.08,M(0x2a3038,.5,.5),-X/2+.04,0,0,g,"x");cyl(.05,X*.8,br,-X*.08,0,0,g,"x");const sh=mesh(new THREE.CylinderGeometry(Y*.3,Y*.48,X*.2,18,1,true),new THREE.MeshStandardMaterial({color:0xf5e9cc,roughness:.8,side:THREE.DoubleSide}),X*.39,0,0,g);sh.rotation.z=-Math.PI/2}
 else if(k=="sheet"){const nl=Math.max(2,Math.min(6,Math.round(Y/.12)));for(let i=0;i<nl;i++){const m=box(X*(.7+r()*.3),Y/nl*.9,Z*(.7+r()*.3),DRYW,(r()-.5)*X*.1,-Y/2+Y/nl*(i+.5),(r()-.5)*Z*.1,g);m.rotation.y=(r()-.5)*.22}}
 else if(k=="lumber"){const nl=Math.max(1,Math.min(5,Math.round(Y/.16))),nb=Math.max(2,Math.min(6,Math.round(Z/.45)));for(let i=0;i<nl;i++)for(let q=0;q<nb;q++){const m=box(X*(.72+r()*.28),Y/nl*.82,Z/nb*.84,woodM(TONE[Math.floor(r()*4)]),(r()-.5)*X*.08,-Y/2+Y/nl*(i+.5),(q-(nb-1)/2)*Z/nb,g);m.rotation.y=(r()-.5)*.06}}
 else if(k=="shingle"){rb(X,Y,Z,.03,SHING,0,0,0,g);box(X*.3,Y*1.03,Z*1.02,M(0xc9b28a,.8),0,0,0,g)}
 else if(k=="rubble")pile(g,X,Y,Z,r,["sheet","plank","brick","sheet","plank","conc","pipe","mix"],22);
 else if(k=="brush"){pile(g,X,Y,Z,r,["leaf","leaf","stick","leaf"],16)}
 else if(k=="logs"){const rr=Math.min(Y,Z)*.24,cols=Math.max(1,Math.floor(Z/(rr*2.05))),rows=Math.max(1,Math.floor(Y/(rr*1.9)));for(let a=0;a<rows;a++)for(let q=0;q<cols-(a%2);q++){const l=X*(.8+r()*.2),zz=(q-(cols-1-(a%2))/2)*rr*2.05,yy=-Y/2+rr+a*rr*1.8;cyl(rr,l,BARK,0,yy,zz,g,"x");for(const e of[-1,1])cyl(rr*.9,.03,M(0xdcbd8f,.8),e*(l/2+.005),yy,zz,g,"x")}}
 else if(k=="concrete")pile(g,X,Y,Z,r,["conc"],12);
 else if(k=="brick")pile(g,X,Y,Z,r,["brick"],30);
 else if(k=="dirt"){mound(g,X,Y,Z,DIRTM)}
 else if(k=="gravel"){mound(g,X,Y*.9,Z,GRAVM);pile(g,X,Y,Z,r,["rock"],18)}
 else if(k=="metal"){pile(g,X,Y,Z,r,["pipe","pipe","mix"],9);const sh=box(X*.7,.05,Z*.6,METM,0,Y*.1,0,g);sh.rotation.set(.25,.4,.1);const t=mesh(new THREE.TorusGeometry(Math.min(X,Z)*.2,.09,8,20),RUSTM,X*.2,-Y*.2,Z*.15,g);t.rotation.x=1.2;
  for(const q of[-1,1])box(X*.8,.06,.4,RUSTM,-X*.05,-Y*.3+.2*(q+1),-Z*.25,g);box(X*.8,.4,.06,RUSTM,-X*.05,-Y*.3+.2,-Z*.25,g)}
 else if(k=="pipes"){const rr=Math.min(.16,Y*.3,Z*.16),nb=Math.max(2,Math.min(6,Math.floor(Z/(rr*2.1))));for(let q=0;q<nb;q++)cyl(rr*(.7+r()*.3),X*(.8+r()*.2),r()<.6?METM:RUSTM,(r()-.5)*X*.06,-Y/2+rr,(q-(nb-1)/2)*rr*2.1,g,"x")}
 else if(/grill|mower|treadmill|smoker/.test(n)){rb(X,Y,Z,.1,M(0x2c3239,.5,.6),0,0,0,g);cyl(.05,Z*.9,CHROME,X*.3,Y/2+.1,0,g,"z")}
 else if(/piano/.test(n)){rb(X,Y,Z,.05,PH({color:0x0d0f12,roughness:.15,clearcoat:1}),0,0,0,g);box(X*.9,.03,Z*.16,M(0xf6f4ee,.4),0,Y/2+.012,Z*.3,g)}
 else if(/hot tub/.test(n)){rb(X,Y,Z,.2,woodM(TONE[3]),0,0,0,g);rb(X*.84,.06,Z*.84,.2,PH({color:0x59c3e6,roughness:.1,clearcoat:1}),0,Y/2,0,g)}
 else{const w=woodM(TONE[1+u.i%3]),w2=woodM(TONE[u.i%3]);rb(X,Y,Z,.04,w,0,0,0,g);const nd=Math.max(1,Math.min(4,Math.round(Z/.85)));
  for(let i=0;i<nd;i++){const zz=(i-(nd-1)/2)*Z*.92/nd;box(X*.92,.03,Z*.92/nd*.88,w2,0,Y/2+.012,zz,g);for(const q of[-1,1])ball(.055,CHROME,q*X*.22,Y/2+.06,zz,g)}}
}
const THEME={kitchen:["plank","sheet","box","tile","sheet","plank","bag"],bath:["tile","sheet","plank","bag","tile","sheet"],roof:["shingle","shingle","shingle","plank","shingle"],clean:["bag","box","bag","mix","box","plank","bag"],move:["box","bag","box","mix","bag"],demo:["sheet","plank","brick","sheet","plank","conc","pipe"],floor:["plank","tile","plank","sheet","plank"],deck:["plank","plank","plank","stick","plank"],yard:["leaf","leaf","stick","leaf","leaf"],concrete:["conc","conc","brick","conc","rock"]};
const BASE={roof:0x3b3e44,yard:0x4c6b3a,concrete:0x8f9498,demo:0x9a8f80};
let bin=null,top=0,drops=[],seen=new Set();
const uvx=(g,k)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setX(i,a.getX(i)*k)};
function build(st){
 if(bin){scene.remove(bin);bin.traverse(o=>o.geometry&&!o.geometry.userData.keep&&o.geometry.dispose())}
 bin=new THREE.Group();drops=[];const L=st.len,H=st.h,t=.22,y0=.5,see=!!(st.items&&st.items.length),WALL=see?GLASS:STEEL;
 const wall=(w,h,d,x,y,z)=>{const m=box(w,h,d,WALL,x,y,z,bin);if(see)m.castShadow=false;else uvx(m.geometry,Math.max(w,d)/7);return m};
 // floor, skids and cross members
 box(L,.2,8,FRAME,0,y0-.1,0,bin);for(const z of[-2.5,2.5])box(L+.7,.42,.5,FRAME,0,.24,z,bin);
 for(let x=-L/2+1;x<L/2-.5;x+=3)box(.3,.3,7.6,FRAME,x,.3,0,bin);
 // long sides: panel, ribs, rails and warning strips
 for(const z of[-1,1]){
  wall(L,H,t,0,y0+H/2,z*(4-t/2));rb(L+.5,.4,.5,.08,FRAME,0,y0+H+.05,z*(4-t/2),bin);box(L+.2,.34,.42,FRAME,0,y0+.1,z*3.98,bin);
  const n=Math.max(3,Math.round(L/2.2));for(let i=0;i<=n;i++)if(!see||i==0||i==n)box(.34,H-.1,.3,i==0||i==n?FRAME:RIBM,-L/2+.2+i*(L-.4)/n,y0+H/2,z*4.1,bin);
  if(!see&&H>=4.5)box(L-.3,.14,.14,RIBM,0,y0+H*.52,z*4.03,bin);
  for(const q of[-1,1])box(1.8,.2,.02,YEL,q*L*.27,y0+H+.05,z*4.15,bin);
  }
 // front end with the hook the truck grabs
 wall(t,H,8,L/2-t/2,y0+H/2,0);rb(.5,.4,8.5,.08,FRAME,L/2-t/2,y0+H+.05,0,bin);
 if(!see)for(const z of[-2.6,2.6])box(.3,H-.1,.34,RIBM,L/2+.1,y0+H/2,z,bin);
 box(.5,H*.6,1.5,FRAME,L/2+.25,y0+H*.3,0,bin);cyl(.14,1.9,CHROME,L/2+.75,y0+H*.42,0,bin,"z");for(const z of[-.8,.8])box(.7,.5,.12,FRAME,L/2+.5,y0+H*.42,z,bin);
 // rear door: braces, latch bars and hinges
 wall(t,H,8,-L/2+t/2,y0+H/2,0);rb(.5,.4,8.5,.08,FRAME,-L/2+t/2,y0+H+.05,0,bin);
 if(!see)for(const q of[.22,.8])box(.14,.3,7.6,RIBM,-L/2-.07,y0+H*q,0,bin);
 for(const z of[-2.1,2.1]){cyl(.09,H-.2,CHROME,-L/2-.2,y0+H/2,z,bin);box(.1,.12,.8,CHROME,-L/2-.26,y0+H*.4,z+(z<0?.4:-.4),bin)}
 for(const q of[.2,.5,.8])cyl(.16,.5,FRAME,-L/2-.02,y0+H*q,-4.06,bin);
 // steel rollers
 for(const x of[-L/2+.9,L/2-.9])for(const z of[-3.2,3.2]){cyl(.48,.5,WHEEL,x,.48,z,bin,"z");cyl(.17,.56,CHROME,x,.48,z,bin,"z")}
 top=y0+H+1.7;
 if(st.items&&st.items.length){
  const fy=y0+.05,now=performance.now(),fresh=new Set(),grew=st.items.length>seen.size;let nd=0;
  st.items.forEach((u,i)=>{
   const g=new THREE.Group(),ty=fy+u.y,key=[u.name,u.x.toFixed(1),u.y.toFixed(1),u.z.toFixed(1),u.rot].join("|");g.position.set(u.x,ty,u.z);g.rotation.y=u.rot?Math.PI/2:0;u.i=i;
   item(u,g,rng(i*31+7));fresh.add(key);
   if(grew&&!seen.has(key)&&nd<24){g.position.y=ty+9;drops.push({g,ty,t0:now+nd++*45})}
   bin.add(g)});
  seen=fresh;top=y0+Math.max(H,st.ptop||0)+1.7;
 }else{seen=new Set();if(st.fill>0){
  const fh=Math.max(.05,Math.min(1,st.fill)*H*.97),over=st.fill>1,mh=over?Math.min(5,1.2+(st.fill-1)*H*1.6):0,a=L/2-.6,b=3.4,DEB=M(BASE[st.proj]||0x8c6f52,1),th=THEME[st.proj]||["plank","bag","box","sheet","mix","plank","bag"];
  box(L-2*t-.1,fh,8-2*t-.1,DEB,0,y0+.02+fh/2,0,bin);
  if(over){const m=ball(1,DEB,0,y0+H-.1,0,bin);m.scale.set(a,mh,b);top=y0+H+mh+1.6}
  const r=rng(st.yd*7+3),n=Math.round(L*(lite?4:6));
  for(let i=0;i<n;i++){const u=r()*2-1,v=r()*2-1;let y=y0+.02+fh,x=u*(L/2-1.2),z=v*3;
   if(over){const d=1-u*u-v*v;if(d<=.02)continue;x=u*a*.92;z=v*b*.9;y=y0+H-.1+mh*Math.sqrt(d)}
   piece(th[i%th.length],bin,x,y+.12+r()*.2,z,r)}
 }}
 // 5 ft 9 worker for scale
 const p=new THREE.Group();p.position.set(L/2+3.4,0,2.4);
 rb(.42,2.9,.45,.12,0x24425c,-.28,1.45,0,p);rb(.42,2.9,.45,.12,0x2b4d6b,.28,1.45,0,p);rb(1.25,2.1,.7,.2,0xc6f135,0,3.95,0,p);
 box(1.27,.16,.72,0xe5e7eb,0,3.7,0,p);box(1.27,.16,.72,0xe5e7eb,0,4.2,0,p);rb(.3,1.9,.35,.12,0xc6f135,-.8,3.95,0,p);rb(.3,1.9,.35,.12,0xc6f135,.8,3.95,0,p);
 ball(.42,0xe9b98f,0,5.3,0,p);mesh(new THREE.SphereGeometry(.47,18,10,0,Math.PI*2,0,Math.PI/2),M(0xf7c948,.4),0,5.36,0,p);for(const q of[-1,1])rb(.46,.22,.8,.08,0x2a2f35,q*.28,.11,.12,p);
 bin.add(p);scene.add(bin);
}
const ctrl=new OrbitControls(cam,canvas);ctrl.enableDamping=true;ctrl.enablePan=false;ctrl.minDistance=14;ctrl.maxDistance=140;ctrl.maxPolarAngle=Math.PI/2-.06;
let first=true,lastKey="",anchors=[],alive=true,raf=0,onScreen=true;
const LINE2=new THREE.LineBasicMaterial({color:0x171717}),GRID=new THREE.LineBasicMaterial({color:0xcfcfcf});
const TAG="position:absolute;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;font:600 11px/1 ui-monospace,Menlo,Consolas,monospace;padding:5px 8px;border-radius:7px;color:#fff;background:#1f2937;box-shadow:0 1px 4px rgb(0 0 0/.25)";
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function update(st){
 build(st);const L=st.len,H=st.h,W=14,D=L+10;
 bin.position.set(0,0,0);bin.rotation.y=Math.PI/2;
 drive.scale.set(W,D,1);drive.position.set(0,.05,0);
 if(marks){scene.remove(marks);marks.traverse(o=>o.geometry&&o.geometry.dispose())}
 marks=new THREE.Group();anchors=[];
 const seg=(pts,m)=>{const g=new THREE.BufferGeometry().setFromPoints(pts.map(a=>new THREE.Vector3(...a)));marks.add(new THREE.LineSegments(g,m))};
 const gp=[];for(let x=-W/2;x<=W/2+.01;x+=3.5)gp.push([x,.07,-D/2],[x,.07,D/2]);for(let z=-D/2;z<=D/2+.01;z+=5)gp.push([-W/2,.07,z],[W/2,.07,z]);
 gp.push([-W/2,.07,D/2],[W/2,.07,D/2]);seg(gp,GRID);
 const dim=(a,b,tick,text)=>{seg([a,b,[a[0]-tick[0],a[1]-tick[1],a[2]-tick[2]],[a[0]+tick[0],a[1]+tick[1],a[2]+tick[2]],[b[0]-tick[0],b[1]-tick[1],b[2]-tick[2]],[b[0]+tick[0],b[1]+tick[1],b[2]+tick[2]]],LINE2);
  anchors.push({v:new THREE.Vector3((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),text})};
 dim([W/2+2.5,.1,-L/2],[W/2+2.5,.1,L/2],[.8,0,0],`${L} ft long`);
 dim([-4,.1,L/2+1.2],[4,.1,L/2+1.2],[0,0,.6],`${st.w||8} ft wide`);
 dim([-4.9,.5,L/2],[-4.9,.5+H,L/2],[.6,0,0],`${H} ft tall`);
 if(st.fillText)anchors.unshift({v:new THREE.Vector3(0,top,0),text:st.fillText,bg:st.fillColor||"#"+ACCENT.getHexString()});
 scene.add(marks);
 tagBox.innerHTML=anchors.map(a=>`<span style="${TAG}${a.bg?";background:"+a.bg:""}">${esc(a.text)}</span>`).join("");
 const key=""+L+H,t=new THREE.Vector3(0,H/2,0);
 if(key!=lastKey){const r=(L*.8+17)*(stage.clientWidth<stage.clientHeight*1.2?1.35:1),dir=first?new THREE.Vector3(.72,.62,.78):cam.position.clone().sub(ctrl.target).normalize();
  ctrl.target.copy(t);cam.position.copy(t).addScaledVector(dir.normalize(),r);first=false;lastKey=key}
}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1?50:38;cam.updateProjectionMatrix()}
const ro=new ResizeObserver(resize);ro.observe(stage);
// Draw only while the scene is on screen, so it costs nothing further down the page.
const io=typeof IntersectionObserver=="function"?new IntersectionObserver(e=>{onScreen=e[0].isIntersecting}):null;if(io)io.observe(stage);
const v=new THREE.Vector3();
(function tick(){if(!alive)return;raf=requestAnimationFrame(tick);if(!bin||!onScreen)return;
 if(drops.length){const now=performance.now();drops=drops.filter(d=>{const k=Math.max(0,Math.min(1,(now-d.t0)/430)),e=k<.72?(k/.72)**2:1-Math.sin((k-.72)/.28*Math.PI)*.06*(1-k)*4;d.g.position.y=d.ty+(1-Math.min(1,e))*9;if(k>=1)d.g.position.y=d.ty;return k<1})}
 ctrl.update();renderer.render(scene,cam);
 const w=stage.clientWidth,h=stage.clientHeight,el=tagBox.children;
 anchors.forEach((a,i)=>{if(!el[i])return;v.copy(a.v).project(cam);el[i].style.left=((v.x+1)/2*w).toFixed(1)+"px";el[i].style.top=((1-v.y)/2*h).toFixed(1)+"px";el[i].style.visibility=v.z<1?"visible":"hidden"})})();
resize();
function dispose(){alive=false;cancelAnimationFrame(raf);ro.disconnect();if(io)io.disconnect();ctrl.dispose();tagBox.innerHTML="";
 scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});renderer.dispose();try{renderer.forceContextLoss()}catch(e){/* already gone */}}
return{update,resize,dispose};
}
