import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const C = {skin:0xF2BC90, shirt:0xA3A6AB, shorts:0x2C2D33, shoe:0x2C2D33, sole:0xE8E8EA, line:0x24252B, hair:0x6A4026};
const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const Q = ()=>new THREE.Quaternion();
const qAxis = (ax,a)=>Q().setFromAxisAngle(ax,a);
const X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1);
const D2R=Math.PI/180;

// ---------- Toon gradient
function gradient(){
  const d=new Uint8Array([120,120,120,255, 190,190,190,255, 255,255,255,255]);
  const t=new THREE.DataTexture(d,3,1,THREE.RGBAFormat); t.minFilter=t.magFilter=THREE.NearestFilter; t.needsUpdate=true; return t;
}
const GRAD=gradient();

// ---------- Kleidung per Vertex (aus Ruhepose)
function clothAttr(geo, skeleton){
  const pos=geo.attributes.position, sI=geo.attributes.skinIndex, sW=geo.attributes.skinWeight;
  const names=skeleton.bones.map(b=>b.name);
  const n=pos.count, a=new Float32Array(n*3); // shirt, shorts, shoe
  for(let i=0;i<n;i++){
    const x=pos.getX(i), y=pos.getY(i);
    let best=-1,bw=0; for(let k=0;k<4;k++){const w=sW.getComponent(i,k); if(w>bw){bw=w;best=sI.getComponent(i,k);}}
    const bn=names[best]||'';
    const ax=Math.abs(x), z=pos.getZ(i);
    const head=/neck|Head/.test(bn), hand=/lowerarm|hand|thumb|index|middle|ring|pinky/.test(bn);
    const top=1.452+1.9*ax+(z<-0.01?0.10:0);
    const cl=v=>Math.max(-1,Math.min(1,v));
    let shirt=cl(Math.min(y-0.985, top-y, 0.330-ax)/0.012); if(head||hand) shirt=Math.min(shirt,-1);
    let shorts=cl(Math.min(y-0.715, 1.0-y)/0.012); if(!/pelvis|thigh|spine_01/.test(bn)) shorts=-1;
    const shoe=cl((0.112-y)/0.008);
    a[i*3]=shirt; a[i*3+1]=shorts; a[i*3+2]=shoe;
  }
  geo.setAttribute('cloth',new THREE.BufferAttribute(a,3));
}

// Korrektur der Hautgewichte am Gesäß: bei starker Hüftbeugung (Tuck) wölbt sich das Gesäß sonst über die Rückenlinie.
// Hinter dem Hüftgelenk wird ein Teil des Oberschenkel-Einflusses aufs Becken verlagert → Rücken läuft durchgehend bis zum Becken.
function gluteFix(geo,skeleton){
  const names=skeleton.bones.map(b=>b.name); const idx=n=>names.indexOf(n);
  const bindPos=n=>new THREE.Vector3().setFromMatrixPosition(skeleton.boneInverses[idx(n)].clone().invert());
  const pel=idx('pelvis'); if(pel<0) return;
  const fwd=Math.sign(bindPos('ball_l').z-bindPos('foot_l').z)||1;
  const hip={[idx('thigh_l')]:bindPos('thigh_l'),[idx('thigh_r')]:bindPos('thigh_r')};
  const pos=geo.attributes.position, sI=geo.attributes.skinIndex, sW=geo.attributes.skinWeight;
  for(let i=0;i<pos.count;i++){
    for(let k=0;k<4;k++){ const b=sI.getComponent(i,k), w=sW.getComponent(i,k); if(!hip[b]||w<=0) continue;
      const H=hip[b]; const y=pos.getY(i), behind=-(pos.getZ(i)-H.z)*fwd;
      const f=1.0*THREE.MathUtils.clamp((behind+0.02)/0.05,0,1)*THREE.MathUtils.clamp((y-(H.y-0.22))/0.12,0,1);
      if(f<=0) continue; const mv=w*f;
      let slot=-1; for(let j=0;j<4;j++) if(sI.getComponent(i,j)===pel) slot=j;
      if(slot<0){ let mn=2; for(let j=0;j<4;j++){ if(j===k) continue; const wj=sW.getComponent(i,j); if(wj<mn){mn=wj;slot=j;} } if(sW.getComponent(i,slot)>0.02){ continue; } sI.setComponent(i,slot,pel); sW.setComponent(i,slot,0); }
      sW.setComponent(i,k,w-mv); sW.setComponent(i,slot,sW.getComponent(i,slot)+mv); } }
  sI.needsUpdate=sW.needsUpdate=true;
}
// Korrektur-Morph „flacher Rücken“ (Hollow Body): füllt die Lendenmulde zwischen Gesäß und Schulterblatt bis zur Sehne zwischen beiden.
// Wird nur in Stützen/Hebeln (Planche, Front/Back Lever) zugeschaltet; im Stand bleibt die natürliche Lendenlordose.
function backFillMorph(geo,skeleton){
  const names=skeleton.bones.map(b=>b.name); const bp=n=>new THREE.Vector3().setFromMatrixPosition(skeleton.boneInverses[names.indexOf(n)].clone().invert());
  const fwd=Math.sign(bp('ball_l').z-bp('foot_l').z)||1; const hipY=bp('thigh_l').y;
  const sp=['pelvis','spine_01','spine_02','spine_03','neck_01'].map(bp).sort((a,b)=>a.y-b.y);
  const cz=y=>{ if(y<=sp[0].y) return sp[0].z; for(let i=1;i<sp.length;i++) if(y<=sp[i].y){ const k=(y-sp[i-1].y)/(sp[i].y-sp[i-1].y); return sp[i-1].z+(sp[i].z-sp[i-1].z)*k; } return sp[sp.length-1].z; };
  const pos=geo.attributes.position, sI=geo.attributes.skinIndex, sW=geo.attributes.skinWeight; const n=pos.count;
  const torso=i=>{ let best=0,bw=0; for(let k=0;k<4;k++){ const w=sW.getComponent(i,k); if(w>bw){bw=w;best=sI.getComponent(i,k);} } return /^(pelvis|spine_0[123]|thigh_[lr])$/.test(names[best]); };
  // dorsales Profil (1-cm-Abschnitte), dorsal = -fwd·z
  const y0=hipY-0.20, NB=70, prof=new Array(NB).fill(-Infinity);
  for(let i=0;i<n;i++){ if(!torso(i)) continue; const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i); if(Math.abs(x)>0.2) continue; const b=Math.floor((y-y0)/0.01); if(b<0||b>=NB) continue; const d=-(z*fwd); if(d>prof[b]) prof[b]=d; }
  { const env=prof.map((_,b)=>{ let m=-Infinity; for(let j=-3;j<=3;j++){ const q=prof[b+j]; if(q!==undefined&&q>m) m=q; } return m; }); for(let b=0;b<NB;b++) prof[b]=env[b]; } // Hüllkurve: Netz ist grob, einzelne Abschnitte sonst leer
  const peak=(lo,hi)=>{ let bi=-1,bv=-Infinity; for(let b=0;b<NB;b++){ const y=y0+(b+.5)*0.01; if(y>=lo&&y<=hi&&prof[b]>bv){bv=prof[b];bi=b;} } return [y0+(bi+.5)*0.01,bv]; };
  const [ga,gd]=peak(hipY-0.15,hipY+0.06), [sa,sd]=peak(hipY+0.25,hipY+0.48);
  const def=new Array(NB).fill(0); for(let b=0;b<NB;b++){ const y=y0+(b+.5)*0.01; if(y<=ga||y>=sa||prof[b]===-Infinity) continue; const ch=gd+(sd-gd)*(y-ga)/(sa-ga); def[b]=Math.max(0,ch-prof[b]); }
  const sm=def.map((_,b)=>{ let s=0,w=0; for(let j=-3;j<=3;j++){ const q=def[b+j]; if(q!==undefined){ s+=q; w++; } } return s/w; });
  const d=new Float32Array(n*3); let cnt=0;
  for(let i=0;i<n;i++){ if(!torso(i)) continue; const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i); const b=Math.floor((y-y0)/0.01); if(b<0||b>=NB||!sm[b]) continue;
    const dors=-(z-cz(y))*fwd; if(dors<=0) continue; const span=prof[b]+cz(y)*fwd; const k=THREE.MathUtils.clamp(dors/Math.max(0.02,span),0,1);
    const lat=1-THREE.MathUtils.smoothstep(Math.abs(x),0.08,0.17); const w=k*k*k*lat; if(w<=0) continue; d[i*3+2]=-fwd*sm[b]*w; cnt++; }
  geo.morphAttributes.position=[new THREE.BufferAttribute(d,3)]; geo.morphTargetsRelative=true;
  return cnt;
}
function setBackFill(rig,a){ for(const m of rig.morphMeshes||[]) if(m.morphTargetInfluences) m.morphTargetInfluences[0]=a; }
function toonMat(map, opts={}){
  const m=new THREE.MeshToonMaterial({map, gradientMap:GRAD, side:THREE.FrontSide});
  if(opts.cloth){
    m.onBeforeCompile=s=>{
      s.uniforms.cShirt={value:new THREE.Color(C.shirt)}; s.uniforms.cShorts={value:new THREE.Color(C.shorts)};
      s.uniforms.cShoe={value:new THREE.Color(C.shoe)}; s.uniforms.cSkin={value:new THREE.Color(C.skin)};
      s.vertexShader='attribute vec3 cloth;\nvarying vec3 vCloth;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvCloth=cloth;');
      s.fragmentShader='uniform vec3 cShirt,cShorts,cShoe,cSkin;\nvarying vec3 vCloth;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float lum=dot(diffuseColor.rgb,vec3(.299,.587,.114));
        float sat=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
        vec3 skin=cSkin*mix(.86,1.08,smoothstep(.12,.42,lum));
        diffuseColor.rgb=mix(diffuseColor.rgb,skin,.72);
        float aa=.08;
        diffuseColor.rgb=mix(diffuseColor.rgb,cShorts,smoothstep(-aa,aa,vCloth.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,cShirt*mix(.9,1.04,smoothstep(.1,.4,lum)),smoothstep(-aa,aa,vCloth.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,cShoe,smoothstep(-aa,aa,vCloth.z));
      `);
    };
  }
  if(opts.tint){ m.color=new THREE.Color(opts.tint); }
  return m;
}
function outlineMat(w){
  const m=new THREE.MeshBasicMaterial({color:C.line, side:THREE.BackSide});
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
      #ifdef USE_SKINNING
        transformed += normalize(objectNormal)*${w.toFixed(4)};
      #else
        transformed += normalize(normal)*${w.toFixed(4)};
      #endif`);
  };
  return m;
}

const loader=new GLTFLoader();
let gBody=null,gHair=null;
async function loadGL(url){
  const base=new URL('.',new URL(url,location.href)).href;
  const g=await (await fetch(url)).json();
  const b64=g.buffers[0].uri.split(',')[1]; delete g.buffers[0].uri;
  const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
  const enc=new TextEncoder().encode(JSON.stringify(g));
  const jl=(enc.length+3)&~3, bl=(bin.length+3)&~3;
  const out=new Uint8Array(12+8+jl+8+bl); const dv=new DataView(out.buffer);
  dv.setUint32(0,0x46546C67,true); dv.setUint32(4,2,true); dv.setUint32(8,out.length,true);
  dv.setUint32(12,jl,true); dv.setUint32(16,0x4E4F534A,true); out.fill(0x20,20,20+jl); out.set(enc,20);
  const o=20+jl; dv.setUint32(o,bl,true); dv.setUint32(o+4,0x004E4942,true); out.set(bin,o+8);
  return loader.parseAsync(out.buffer,base);
}
function makeFigure(){
  const root=SkeletonUtils.clone(gBody.scene);
  const base=new THREE.Group(); base.add(root);
  const rig={base,root,bones:{}};
  root.traverse(o=>{ if(o.isBone) rig.bones[o.name]=o; });
  root.updateMatrixWorld(true);
  const skinned=[];
  root.traverse(o=>{ if(o.isSkinnedMesh) skinned.push(o); });
  for(const m of skinned){
    m.frustumCulled=false; m.castShadow=true;
    const nm=m.material.name;
    if(nm==='MI_Superhero_Male'){
      if(!m.geometry.attributes.cloth){ clothAttr(m.geometry,m.skeleton); gluteFix(m.geometry,m.skeleton); backFillMorph(m.geometry,m.skeleton); }
      m.updateMorphTargets();
      m.material=toonMat(m.material.map,{cloth:true});
      const ol=new THREE.SkinnedMesh(m.geometry,outlineMat(0.0075)); ol.bind(m.skeleton,m.bindMatrix); ol.frustumCulled=false; ol.updateMorphTargets(); rig.morphMeshes=[m,ol];
      m.parent.add(ol);
    } else if(nm==='MI_Hair_1'){
      m.material=toonMat(null,{tint:0x3b2414});
    } else {
      m.material=new THREE.MeshBasicMaterial({map:m.material.map});
    }
  }
  // Haare an den Kopf hängen
  const hair=gHair.scene.children[0].clone();
  hair.material=toonMat(null,{tint:C.hair}); hair.castShadow=true;
  const hol=new THREE.Mesh(hair.geometry,outlineMat(0.0055));
  root.add(hair); hair.add(hol);
  rig.bones.Head.attach(hair);
  // Ruhepose merken
  rig.rest={};
  for(const [n,b] of Object.entries(rig.bones)) rig.rest[n]={q:b.quaternion.clone(),p:b.position.clone()};
  // Blickrichtung prüfen: soll +Z sein
  const f=rig.bones.foot_l.getWorldPosition(V()), bl=rig.bones.ball_l.getWorldPosition(V());
  if(bl.z<f.z) root.rotation.y=Math.PI;
  base.updateMatrixWorld(true);
  // Referenzmaße in Welt
  const W=n=>rig.bones[n].getWorldPosition(V());
  rig.m={
    pelvis:W('pelvis'), ankleL:W('foot_l'), ankleR:W('foot_r'), ballL:W('ball_l'),
    shL:W('upperarm_l'), handL:W('hand_l'), toeL:W('ball_leaf_l'),
  };
  rig.len={thigh:W('thigh_l').distanceTo(W('calf_l')), shin:W('calf_l').distanceTo(W('foot_l')),
    upper:W('upperarm_l').distanceTo(W('lowerarm_l')), fore:W('lowerarm_l').distanceTo(W('hand_l'))};
  rig.restWQ={}; for(const n of ['lowerarm_l','lowerarm_r','hand_l','hand_r','upperarm_l','upperarm_r','thigh_l','thigh_r','spine_03','foot_l','foot_r','neck_01']) rig.restWQ[n]=rig.bones[n].getWorldQuaternion(Q());
  rig.handRestQ={l:rig.bones.hand_l.getWorldQuaternion(Q()), r:rig.bones.hand_r.getWorldQuaternion(Q())};
  rig.side=Math.sign(W('upperarm_l').x)||1; // +1: linke Seite liegt bei +X
  return rig;
}

// ---------- Pose-Werkzeuge (Weltkoordinaten)
const _a=V(),_b=V(),_c=V(),_q1=Q(),_q2=Q();
function resetPose(rig){ setBackFill(rig,0); rig.base.position.set(0,0,0); rig.base.quaternion.identity(); for(const [n,r] of Object.entries(rig.rest)){ const b=rig.bones[n]; b.quaternion.copy(r.q); b.position.copy(r.p);} rig.base.updateMatrixWorld(true); }
function setWorldQ(b,qw){ b.parent.getWorldQuaternion(_q1); b.quaternion.copy(_q1.invert().multiply(qw)); b.updateMatrixWorld(true); }
function rotW(b,q){ b.getWorldQuaternion(_q2); setWorldQ(b,Q().copy(q).multiply(_q2)); }
function aim(b,child,t){
  b.getWorldPosition(_a); child.getWorldPosition(_b);
  const cur=_b.sub(_a).normalize(), des=_c.copy(t).sub(_a).normalize();
  rotW(b,Q().setFromUnitVectors(cur,des));
}
function setWorldPos(b,p){ b.parent.updateWorldMatrix(true,false); b.position.copy(b.parent.worldToLocal(p.clone())); b.updateMatrixWorld(true); }
function twoBone(rig,up,mid,end,target,pole){
  const B=rig.bones, A=B[up].getWorldPosition(V());
  const L1=B[up].getWorldPosition(V()).distanceTo(B[mid].getWorldPosition(V()));
  const L2=B[mid].getWorldPosition(V()).distanceTo(B[end].getWorldPosition(V()));
  const d=Math.min(A.distanceTo(target),L1+L2-1e-4), dir=target.clone().sub(A).normalize();
  const a=(L1*L1-L2*L2+d*d)/(2*d), h=Math.sqrt(Math.max(0,L1*L1-a*a));
  const pd=pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const K=A.clone().add(dir.clone().multiplyScalar(a)).add(pd.multiplyScalar(h));
  aim(B[up],B[mid],K); aim(B[mid],B[end],A.add(dir.multiplyScalar(d)));
}
// Knochen um eigene Achse drehen, sodass lokaler Vektor v möglichst Richtung want zeigt
function roll(b,child,localV,want){
  const ax=child.getWorldPosition(V()).sub(b.getWorldPosition(V())).normalize();
  const wq=b.getWorldQuaternion(Q()); const cur=localV.clone().applyQuaternion(wq);
  const p1=cur.sub(ax.clone().multiplyScalar(cur.dot(ax))).normalize();
  const p2=want.clone().sub(ax.clone().multiplyScalar(want.dot(ax))).normalize();
  let ang=Math.acos(THREE.MathUtils.clamp(p1.dot(p2),-1,1)); if(p1.clone().cross(p2).dot(ax)<0) ang=-ang;
  rotW(b,qAxis(ax,ang));
}

// ---------- Bewegungskurven
const ss=t=>t*t*(3-2*t);
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function cycle(t,T,seg){ // seg: [holdTop,down,holdBottom,up] Anteile
  let u=(t%T)/T; const [h1,d,h2]=seg;
  if(u<h1) return 0; u-=h1; if(u<d) return ease(u/d); u-=d; if(u<h2) return 1; u-=h2; const r=1-h1-d-h2; return 1-ease(Math.min(1,u/r));
}

// ---------- Übung 1: Kniebeuge
function squat(rig,t,F){
  const B=rig.bones, m=rig.m, s=rig.side;
  const p=cycle(t,4.8,[.10,.38,.08,.30]);
  const breathe=Math.sin(t*2*Math.PI/4.8)*.004;
  resetPose(rig);
  const lean=(8+30*p)*D2R;          // Oberkörpervorlage
  const pelvTilt=lean;               // gerader Rücken: Vorlage kommt komplett aus der Hüfte
  // Becken
  rotW(B.pelvis,qAxis(X,pelvTilt));
  const P=m.pelvis.clone().add(V(0,-0.018-0.45*p+breathe,-0.03-0.19*ss(p)));
  setWorldPos(B.pelvis,P);
  // Wirbelsäule verteilt
  const rest=lean-pelvTilt;
  rotW(B.neck_01,qAxis(X,-lean*.45)); rotW(B.Head,qAxis(X,-lean*.25));
  // Beine
  for(const [sd,sg] of [['l',1],['r',-1]]){
    const xs=sg*s;
    const ank=(sd==='l'?m.ankleL:m.ankleR).clone(); ank.x=xs*0.165;
    const out=xs*16*D2R; const fwd=V(Math.sin(out),0,Math.cos(out));
    const pole=fwd.clone().multiplyScalar(1).add(V(xs*0.25,0,0));
    twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,ank,pole);
    const ball=ank.clone().add(fwd.clone().multiplyScalar(m.ballL.distanceTo(m.ankleL)*Math.cos(0.5))); ball.y=m.ballL.y;
    aim(B['foot_'+sd],B['ball_'+sd],ball);
  }
  // Arme
  const arms=(F&&F.opt&&F.opt.arms)||'front';
  if(arms==='bar'||arms==='goblet'){
    const st3=rig.restWQ.spine_03, wq=B.spine_03.getWorldQuaternion(Q()).multiply(st3.clone().invert());
    const chest=V(0,0,1).applyQuaternion(wq), up=V(0,1,0).applyQuaternion(wq), lat=V(1,0,0).applyQuaternion(wq);
    const sh=B.upperarm_l.getWorldPosition(V()).add(B.upperarm_r.getWorldPosition(V())).multiplyScalar(.5);
    const c= arms==='bar' ? sh.clone().add(chest.clone().multiplyScalar(-0.085)).add(up.clone().multiplyScalar(0.045))
                          : sh.clone().add(chest.clone().multiplyScalar(0.24)).add(up.clone().multiplyScalar(-0.20));
    for(const [sd,sg] of [['l',1],['r',-1]]){
      const xs=sg*s; const tgt=c.clone().add(lat.clone().multiplyScalar(xs*(arms==='bar'?0.40:0.07)));
      twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt, arms==='bar'?V(xs*.3,-1,-.4):V(xs*.6,-1,0));
      grip(rig,sd,arms==='bar'?chest.clone():V(-xs,0,0).applyQuaternion(wq),1.2);
    }
    if(F&&F.st){ F.st.hold={c,lat,up,chest,type:arms}; }
    return;
  }
  const armUp=ss(Math.min(1,p*1.25));
  for(const [sd,sg] of [['l',1],['r',-1]]){
    const xs=sg*s, sh=B['upperarm_'+sd].getWorldPosition(V());
    const down=V(xs*0.13,-1,0.06).normalize(), fw=V(xs*0.10,-0.05+0.1*p,1).normalize();
    const dir=down.clone().lerp(fw,armUp).normalize();
    const tgt=sh.clone().add(dir.multiplyScalar((rig.len.upper+rig.len.fore)*0.97));
    const pole=V(xs*0.4,-1,-0.3+0.1*armUp);
    twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt,pole);
  }
}

// ---------- Übung 2: Liegestütz
function pushup(rig,t){
  const B=rig.bones, m=rig.m, s=rig.side;
  const p=cycle(t,3.6,[.10,.36,.06,.30]);
  resetPose(rig);
  // Körperlinie: Zehen = Drehpunkt; Schulterhöhe oben/unten
  const toe=m.toeL.clone(); toe.x=0;
  const sh=m.shL.clone(); sh.x=0;
  const body=sh.distanceTo(toe);
  const armLen=rig.len.upper+rig.len.fore;
  const hTop=armLen*0.93+0.045, hBot=0.245;
  const h=hTop+(hBot-hTop)*p;
  const alpha=Math.asin((h-toe.y*0)/body);           // Winkel Körper–Boden
  const restAng=Math.atan2(sh.y-toe.y, sh.z-toe.z);   // ~90° im Stand
  const theta=restAng-alpha;                           // vorkippen um X
  const q=qAxis(X,theta);
  const pivot=V(0,0.0,-0.55);
  rig.base.quaternion.copy(q);
  rig.base.position.copy(pivot.clone().sub(toe.clone().applyQuaternion(q)));
  rig.base.updateMatrixWorld(true);
  // leichtes Hohlkreuz vermeiden: Becken minimal anheben, Kopf neutral
  rotW(B.neck_01,qAxis(X,-0.10));
  // Füße: Zehen beugen
  rotW(B.ball_l,qAxis(X,0));
  // Hände fest am Boden
  const shTopZ=pivot.z+Math.cos(Math.asin(hTop/body))*body;
  for(const [sd,sg] of [['l',1],['r',-1]]){
    const xs=sg*s;
    const tgt=V(xs*0.235, 0.045, shTopZ+0.02);
    const pole=V(xs*0.75,0.35,-0.7);
    twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt,pole);
    roll(B['lowerarm_'+sd],B['hand_'+sd],V(0,0,1).applyQuaternion(B['lowerarm_'+sd].getWorldQuaternion(Q()).invert()).normalize(),V(-xs,0,0.4));
    const hq=qAxis(Y,-xs*90*D2R).multiply(rig.handRestQ[sd]);
    setWorldQ(B['hand_'+sd],hq);
    // Finger leicht entspannt
  }
}

// ---------- Requisiten
function propMat(c){ return toonMat(null,{tint:c}); }
function outlined(geo,c,w=0.006){ const m=new THREE.Mesh(geo,propMat(c)); m.castShadow=true; m.add(new THREE.Mesh(geo,outlineMat(w))); return m; }
function between(mesh,a,b){ const d=b.clone().sub(a); mesh.position.copy(a).add(b).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(Y,d.clone().normalize()); mesh.scale.set(1,d.length(),1); }

// Handflächen ausrichten + Finger greifen
function grip(rig,sd,palmWant,curl=1.25){
  const B=rig.bones;
  const localPalm=V(0,-1,0).applyQuaternion(rig.restWQ['lowerarm_'+sd].clone().invert());
  roll(B['lowerarm_'+sd],B['hand_'+sd],localPalm,palmWant);
  const hq=B['hand_'+sd].getWorldQuaternion(Q());
  const palm=V(0,-1,0).applyQuaternion(Q().copy(hq).multiply(rig.restWQ['hand_'+sd].clone().invert()));
  const ax=B['index_01_'+sd].getWorldPosition(V()).sub(B['pinky_01_'+sd].getWorldPosition(V())).normalize();
  for(const f of ['index','middle','ring','pinky']){
    for(let k=1;k<=3;k++){
      const b=B[f+'_0'+k+'_'+sd], c=B[f+'_0'+(k+1)+(k===3?'_leaf':'')+'_'+sd];
      const fd=c.getWorldPosition(V()).sub(b.getWorldPosition(V())).normalize();
      const sgn=Math.sign(ax.clone().cross(fd).dot(palm))||1;
      rotW(b,qAxis(ax,sgn*curl*(k===1?.55:.75)));
    }
  }
  const t1=B['thumb_01_'+sd]; const td=B['thumb_02_'+sd].getWorldPosition(V()).sub(t1.getWorldPosition(V())).normalize();
  rotW(t1,qAxis(palm.clone().cross(td).normalize(),-.0));
}

function ringsProp(scene,hx,hy,hz){
  const g=new THREE.Group();
  const tor=new THREE.TorusGeometry(0.085,0.014,10,40);
  const strapG=new THREE.BoxGeometry(0.035,1,0.006);
  for(const s of [-1,1]){
    const ring=outlined(tor,0xC79A5E,0.005); ring.rotation.y=Math.PI/2; ring.position.set(s*hx,hy+0.075,hz); g.add(ring);
    const st=outlined(strapG,0x2C2D33,0.004); st.position.set(s*hx,hy+0.16+1.5,hz); st.scale.y=3; st.rotation.y=Math.PI/2; g.add(st);
    const buckle=outlined(new THREE.BoxGeometry(0.05,0.035,0.02),0x9A9DA3,0.004); buckle.position.set(s*hx,hy+0.36,hz); g.add(buckle);
  }
  scene.add(g); return g;
}

// Rigid-Körper an festen Händen: Körperwinkel phi (um X), Armwinkel dir (Körperkoordinaten)
function hangBody(rig,phi,dirBody,R){
  const m=rig.m, L=(rig.len.upper+rig.len.fore)*0.995;
  const S0=m.shL.clone(); S0.x=0;
  const q0=qAxis(X,phi);
  const q=q0.clone().multiply(restBasis(rig).q.clone().invert()); // echte Rumpflinie (Becken→Schultern) statt Ruhehaltung
  rig.base.quaternion.copy(q); rig.base.position.set(0,0,0); rig.base.updateMatrixWorld(true);
  const shW=rig.bones.upperarm_l.getWorldPosition(V()).add(rig.bones.upperarm_r.getWorldPosition(V())).multiplyScalar(.5);
  rig.base.position.copy(R.clone().sub(shW).sub(dirBody.clone().applyQuaternion(q0).multiplyScalar(L)));
  rig.base.updateMatrixWorld(true);
  return q;
}
function straightArms(rig,R,poleW,palmW){
  const B=rig.bones,s=rig.side;
  for(const [sd,sg] of [['l',1],['r',-1]]){
    const xs=sg*s; const hw=Math.abs(rig.m.shL.x);
    const tgt=R.clone().add(V(xs*hw,0,0));
    twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt,poleW.clone().add(V(xs*.3,0,0)));
    grip(rig,sd,palmW(xs));
  }
}
function pointFeet(rig,a){ rotW(rig.bones.foot_l,qAxis(X,a)); rotW(rig.bones.foot_r,qAxis(X,a)); }
function legsTogether(rig,a){ const s=rig.side; rotW(rig.bones.thigh_l,qAxis(Z,-s*a)); rotW(rig.bones.thigh_r,qAxis(Z,s*a)); }


// ---------- Wirbelsäule als gekoppelte Kette: Gesamtkrümmung auf LWS/BWS/HWS verteilt, je Segment begrenzt
const SPINE=[['spine_01',0.30,0.22],['spine_02',0.35,0.26],['spine_03',0.35,0.26]]; // [Knochen, Anteil, max rad]
function spineCurve(rig,flex,neck=0){ // flex > 0 = Beugung (Brust einrollen), < 0 = Streckung
  const B=rig.bones; const fr=bodyFrame(rig); let ax=fr.lat;
  const h0=B.Head.getWorldPosition(V()); rotW(B.spine_03,qAxis(ax,0.05)); const sgn=B.Head.getWorldPosition(V()).sub(h0).dot(fr.c)>0?1:-1; rotW(B.spine_03,qAxis(ax,-0.05));
  for(const [n,w,mx] of SPINE){ const a=THREE.MathUtils.clamp(flex*w,-mx,mx); if(Math.abs(a)>1e-4) rotW(B[n],qAxis(ax,sgn*a)); }
  if(Math.abs(neck)>1e-4) rotW(B.neck_01,qAxis(ax,sgn*THREE.MathUtils.clamp(neck,-0.5,0.5)));
}
// Becken-Rückkippung (posteriorer Tilt, Hollow Body): Becken kippt, Lendenwirbel gleicht gegen → Hohlkreuz flacht ab, Gesäß wandert unter den Rumpf.
// Rumpf oberhalb bleibt in seiner Ausrichtung; Beine werden danach ohnehin in Weltrichtung gesetzt.
function pelvicTilt(rig,a){ if(Math.abs(a)<1e-4) return; const B=rig.bones; const fr=bodyFrame(rig); const ax=fr.lat;
  const s0=B.spine_01.getWorldPosition(V()); const q=qAxis(ax,0.05); rotW(B.pelvis,q); const sgn=B.spine_01.getWorldPosition(V()).sub(s0).dot(fr.c)<0?1:-1; rotW(B.pelvis,q.clone().invert());
  const sq=B.spine_01.getWorldQuaternion(Q()); rotW(B.pelvis,qAxis(ax,sgn*a)); setWorldQ(B.spine_01,sq); }
// Körperlinie (Hüfte→Schultern) auf Richtung u0 drehen, Drehpunkt Schultern
function alignLine(rig,u0){ const fr=bodyFrame(rig); const q=Q().setFromUnitVectors(fr.u,nrm(u0)); const sh=fr.sh;
  rig.base.quaternion.premultiply(q); rig.base.updateMatrixWorld(true); const sh2=bodyFrame(rig).sh; rig.base.position.add(sh.sub(sh2)); rig.base.updateMatrixWorld(true); }
// Körperrahmen aus der tatsächlichen Pose: u = Hüfte→Schultern, c = Brust-Richtung, lat = Querachse
function bodyFrame(rig){
  const B=rig.bones; const sh=B.upperarm_l.getWorldPosition(V()).add(B.upperarm_r.getWorldPosition(V())).multiplyScalar(.5);
  const hp=B.thigh_l.getWorldPosition(V()).add(B.thigh_r.getWorldPosition(V())).multiplyScalar(.5);
  const u=nrm(sh.clone().sub(hp)); const lat0=nrm(V(1,0,0).applyQuaternion(rig.base.quaternion));
  const c=nrm(lat0.clone().cross(u)); const lat=nrm(u.clone().cross(c)); return {u,c,lat,sh,hp};
}
// ---------- Parametrische Beinstufen (für Front Lever, Back Lever, Planche)
// h = Hüftbeugung (Grad, 0 = Verlängerung des Rumpfs, + = Richtung Brust), k = Kniebeugung, ab = Abspreizen (Grad)
// Hollow-Body-Regel für alle Stütz- und Hebelhalte (Planche, Front/Back Lever, jede Stufe):
// Becken leicht rückgekippt + Korrektur-Morph füllt die Lendenmulde → Rücken Schulterblatt→Gesäß als gerade Linie (gemessen am Mesh).
const HOLLOW={tilt:0.20, fill:1.0};

const STAGE={full:{h:0,k:0,ab:0},tuck:{h:118,k:124,ab:0},adv:{h:90,k:90,ab:0},half:{h:95,k:105,ab:0},strad:{h:0,k:0,ab:32}};
const PL_STAGE={full:{h:0,k:0,ab:0},tuck:{h:126,k:132,ab:0},adv:{h:48,k:85,ab:0},strad:{h:0,k:0,ab:32}};
function legStage(cfg,sd,table){ if(cfg==='one') return table[sd==='l'?'full':(table===PL_STAGE?'tuck':'adv')]; return table[cfg]||table.full; }
function stageDirs(fr,st,xs,e){
  const h=st.h*D2R*e, k=st.k*D2R*e, ab=st.ab*D2R*e; const dn=fr.u.clone().negate();
  const dirAt=ang=>nrm(dn.clone().multiplyScalar(Math.cos(ang)).add(fr.c.clone().multiplyScalar(Math.sin(ang))));
  let th=dirAt(h), sh=dirAt(h-k);
  if(ab>0){ const axis=fr.c; const out=fr.lat.clone().multiplyScalar(xs); let a=ab; if(th.clone().applyAxisAngle(axis,a).dot(out)<th.dot(out)) a=-a; th.applyAxisAngle(axis,a); sh.applyAxisAngle(axis,a); }
  return {th,sh};
}
function setLegDirs(rig,sd,th,sh,point=0.5){
  const B=rig.bones; const hp=B['thigh_'+sd].getWorldPosition(V()); aim(B['thigh_'+sd],B['calf_'+sd],hp.clone().add(th.clone().multiplyScalar(rig.len.thigh)));
  const kn=B['calf_'+sd].getWorldPosition(V()); aim(B['calf_'+sd],B['foot_'+sd],kn.clone().add(sh.clone().multiplyScalar(rig.len.shin)));
  const ank=B['foot_'+sd].getWorldPosition(V()), bl=B['ball_'+sd].getWorldPosition(V()); aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(sh.clone().multiplyScalar(bl.distanceTo(ank))));
}
// Gemeinsame Grenze: Hüftbeugung nie über maxDeg (Oberschenkel darf nicht an den Bauch gepresst werden, auch nicht in Übergängen).
// Dreht nur den Oberschenkel in der Sagittalebene zurück; Kniewinkel bleibt erhalten.
function limitHipFlex(rig,sd,maxDeg){ const B=rig.bones, fr=bodyFrame(rig); const hp=B['thigh_'+sd].getWorldPosition(V()); const th=nrm(B['calf_'+sd].getWorldPosition(V()).sub(hp));
  const a=Math.atan2(th.dot(fr.c),-th.dot(fr.u)), mx=maxDeg*D2R; if(a<=mx) return false; const latc=th.dot(fr.lat);
  const sag=Math.sqrt(Math.max(0,1-latc*latc)); const nd=fr.u.clone().multiplyScalar(-Math.cos(mx)*sag).add(fr.c.clone().multiplyScalar(Math.sin(mx)*sag)).add(fr.lat.clone().multiplyScalar(latc));
  aim(B['thigh_'+sd],B['calf_'+sd],hp.clone().add(nd.multiplyScalar(rig.len.thigh))); return true; }
function leverLegs(rig,cfg,e){
  const fr=bodyFrame(rig);
  for(const [sd,sg] of [['l',1],['r',-1]]){ const xs=(fr.lat.dot(rig.bones['thigh_'+sd].getWorldPosition(V()).sub(fr.hp))>0)?1:-1;
    const st=legStage(cfg||'full',sd,STAGE); const {th,sh}=stageDirs(fr,st,xs,e);
    // geschlossene Beine: minimal nach innen
    if(st.ab===0){ th.add(fr.lat.clone().multiplyScalar(-xs*0.025)).normalize(); sh.add(fr.lat.clone().multiplyScalar(-xs*0.025)).normalize(); }
    setLegDirs(rig,sd,th,sh); }
}
// ---------- Front Lever (Ringe)
const RING_FL=V(0,2.35,0);
function frontLever(rig,t,F){
  resetPose(rig);
  const o=(F&&F.opt)||{}; const p=cycle(t,o.T||8,o.seg||[.12,.24,.34]);
  const hold=p>.999?Math.sin(t*9)*.004:0;
  const phi=-(90*D2R)*p+hold, al=(4+101*ss(p))*D2R;
  hangBody(rig,phi,V(0,Math.cos(al),Math.sin(al)),RING_FL);
  const B=rig.bones;
  { const st=legStage(o.leg||'full','r',STAGE); const u0=bodyFrame(rig).u; spineCurve(rig,0.05*(1-Math.min(1,st.h/118))*ss(p),0.05*p); pelvicTilt(rig,HOLLOW.tilt*ss(p)); setBackFill(rig,HOLLOW.fill*ss(p)); alignLine(rig,u0); } // Hollow Body: Rumpflinie waagrecht, Rücken am Mesh gerade (HOLLOW)
  rotW(B.clavicle_l,qAxis(Z,0.07*p*rig.side)); rotW(B.clavicle_r,qAxis(Z,-0.07*p*rig.side)); // Schultern runter
  leverLegs(rig,o.leg,ss(p));
  const q=rig.base.quaternion;
  straightArms(rig,RING_FL,V(0,0,-1).applyQuaternion(q),xs=>V(-xs,0,0).add(V(0,-.4,0).applyQuaternion(q)).normalize());
}
// ---------- Back Lever (Ringe)
const RING_BL=V(0,2.35,0);
function backLever(rig,t,F){
  resetPose(rig);
  const o=(F&&F.opt)||{}; const p=cycle(t,o.T||8,o.seg||[.14,.26,.32]);
  const hold=p>.999?Math.sin(t*9)*.004:0;
  const phi=(180-90*ss(p))*D2R+hold, al=(178-29*ss(p))*D2R;
  hangBody(rig,phi,V(0,Math.cos(al),-Math.sin(al)),RING_BL);
  const B=rig.bones;
  { const st=legStage(o.leg||'full','r',STAGE); const u0=bodyFrame(rig).u; spineCurve(rig,0.04*(1-Math.min(1,st.h/118))*ss(p),0); pelvicTilt(rig,HOLLOW.tilt*ss(p)); setBackFill(rig,HOLLOW.fill*ss(p)); alignLine(rig,u0); }
  leverLegs(rig,o.leg,ss(Math.min(1,p*1.0)));
  const q=rig.base.quaternion;
  straightArms(rig,RING_BL,V(0,0,1).applyQuaternion(q),xs=>V(-xs,0,0).add(V(0,0,1).applyQuaternion(q).multiplyScalar(.5)).normalize());
}
// ---------- Klimmzug mit Zusatzgewicht
const BAR=V(0,2.32,0.06);
function weightedPullup(rig,t,F){
  resetPose(rig);
  const B=rig.bones,m=rig.m,s=rig.side;
  const p=cycle(t,4.4,[.14,.30,.10]);
  const L=(rig.len.upper+rig.len.fore);
  const shY=BAR.y-L*0.975+p*(L*0.975-0.15);
  const lean=-(3+6*ss(p))*D2R;
  rig.base.quaternion.copy(qAxis(X,lean));
  const shRest=m.shL.clone(); shRest.x=0; const shW=shRest.clone().applyQuaternion(rig.base.quaternion);
  rig.base.position.set(0,shY-shW.y,BAR.z-0.05-0.07*ss(p)-shW.z);
  rig.base.updateMatrixWorld(true);
  // Beine: leicht gebeugt, Füße gestreckt
  for(const sd of ['l','r']){ rotW(B['thigh_'+sd],qAxis(X,-.14)); rotW(B['calf_'+sd],qAxis(X,.42)); }
  legsTogether(rig,.03); pointFeet(rig,.5);
  rotW(B.neck_01,qAxis(X,-.12*p));
  const under=F&&F.M&&F.M.under; const onRings=F&&F.M&&F.M.props&&F.M.props.rings;
  if(onRings){ for(const [sd,sg] of [['l',1],['r',-1]]){ const xs=sg*s; twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,V(xs*0.31,BAR.y-0.01,BAR.z-0.035),V(xs*1,-.2,.35)); grip(rig,sd,V(-xs,0,0.3).normalize(),1.0); F.st&&(F.st.gc=F.st.gc||{},F.st.gc[sd]=closeOnHandAxis(rig,sd,GRIP_R.ring)); } }
  else seatHands(rig,[['l',1],['r',-1]].map(([sd,sg])=>{ const xs=sg*s; return {sd,A:BAR,a:X,r:GRIP_R.bar,palm:under?V(0,.25,-1):V(0,-.25,1),pole:V(xs*1,-.2,.35),wrist:V(xs*0.31,BAR.y-0.01,BAR.z-0.035)}; }),true);
  beltStep(F,rig,t);
}
function pullupSetup(scene,F){
  const g=new THREE.Group();
  const bar=outlined(new THREE.CylinderGeometry(0.017,0.017,1.5,16),0x8A8D93,0.005); bar.rotation.z=Math.PI/2; bar.position.copy(BAR); g.add(bar);
  for(const s of [-1,1]){ const post=outlined(new THREE.CylinderGeometry(0.03,0.03,BAR.y+0.05,12),0x4A4C52,0.005); post.position.set(s*0.75,(BAR.y+0.05)/2,BAR.z); g.add(post); }
  scene.add(g); F.barG=g;
  F.st={t:0,barG:F.barG}; beltSetup(scene,F); F.st.belt=F.bp.belt; F.st.plate=F.bp.plate; F.st.c1=F.bp.c1; F.st.c2=F.bp.c2;
}

// =====================================================================
// Klettern & Griffkraft: handgemachte Abläufe
// =====================================================================

// ---------- Hände: Ausrichtung & Fingerstellungen
const FING=['index','middle','ring','pinky'];
function palmAlign(rig,sd,want){
  const B=rig.bones; const lp=V(0,-1,0).applyQuaternion(rig.restWQ['lowerarm_'+sd].clone().invert());
  roll(B['lowerarm_'+sd],B['hand_'+sd],lp,nrm(want));
}
function handAxes(rig,sd){
  const B=rig.bones; const hq=B['hand_'+sd].getWorldQuaternion(Q());
  const palm=V(0,-1,0).applyQuaternion(Q().copy(hq).multiply(rig.restWQ['hand_'+sd].clone().invert()));
  const ax=nrm(B['index_01_'+sd].getWorldPosition(V()).sub(B['pinky_01_'+sd].getWorldPosition(V())));
  return {palm,ax};
}
// ======================================================================
// Griff-System für Stangen, Holme, Ringe, Hanteln: die Stange liegt in der Hand, Finger umschließen sie
// ======================================================================
const GRIP_R={bar:0.017, pbar:0.02, barbell:0.014, ring:0.014, db:0.016};
const PALM_T=0.012, FING_R=0.009; // halbe Handflächen- bzw. Fingerdicke
// Handrahmen: w Handgelenk, m Mitte der Grundgelenke, k Knöchelachse (Zeige→Kleiner Finger), f Handlängsachse, n Handflächen-Normale
function handFrame(rig,sd){ const B=rig.bones; const w=B['hand_'+sd].getWorldPosition(V());
  const mc=FING.map(f=>B[f+'_01_'+sd].getWorldPosition(V())); const m=mc.reduce((a,p)=>a.add(p),V()).multiplyScalar(.25);
  const k=nrm(mc[0].clone().sub(mc[3])); const f=nrm(m.clone().sub(w)); const {palm}=handAxes(rig,sd);
  const n=nrm(palm.clone().sub(f.clone().multiplyScalar(palm.dot(f))).sub(k.clone().multiplyScalar(palm.dot(k)))); return {w,m,k,f,n}; }
// Griffzentrum: Achse der Stange in der Handfläche, knapp unter den Grundgelenken
function gripCenter(rig,sd,r){ const h=handFrame(rig,sd); return h.m.clone().add(h.n.clone().multiplyScalar(r+PALM_T)).add(h.f.clone().multiplyScalar(-0.012)); }
const _axisDist=(p,A,a)=>{ const d=p.clone().sub(A); return d.sub(a.clone().multiplyScalar(d.dot(a))).length(); };
// Finger je einzeln so beugen, dass Mittel-, Endglied und Kuppe die Stange (Radius r) umschließen, ohne einzudringen
function wrapFingers(rig,sd,A,a,r){
  const B=rig.bones; const hand=B['hand_'+sd];
  // Cache: liegt die Achse relativ zur Hand gleich (±1,5 mm / ±1°), wird die fertige Fingerstellung übernommen (spart Rechenzeit pro Bild)
  const inv=hand.matrixWorld.clone().invert(); const lA=A.clone().applyMatrix4(inv), lB=A.clone().add(a).applyMatrix4(inv); const ld=nrm(lB.sub(lA)); if(ld.x<0) ld.negate();
  const lp=lA.clone().sub(ld.clone().multiplyScalar(lA.dot(ld))); // Achspunkt senkrecht zum Ursprung → eindeutig
  const q=(v,s)=>Math.round(v/s); const key=[sd,q(r,0.001),q(lp.x,0.0015),q(lp.y,0.0015),q(lp.z,0.0015),q(ld.x,0.017),q(ld.y,0.017),q(ld.z,0.017)].join(',');
  const NB=[...FING.flatMap(f=>[1,2,3].map(k=>f+'_0'+k+'_'+sd)),'thumb_01_'+sd,'thumb_02_'+sd,'thumb_03_'+sd];
  const cache=rig.gripCache||(rig.gripCache=new Map()); const hit=cache.get(key);
  if(hit){ NB.forEach((n,i)=>B[n].quaternion.copy(hit[i])); hand.updateMatrixWorld(true); return; }
  wrapFingersSolve(rig,sd,A,a,r);
  if(cache.size>4000) cache.clear(); cache.set(key,NB.map(n=>B[n].quaternion.clone()));
}
function wrapFingersSolve(rig,sd,A,a,r){
  const B=rig.bones; const R=r+FING_R; const {palm,ax}=handAxes(rig,sd);
  for(const f of FING){ const bones=[1,2,3].map(k=>B[f+'_0'+k+'_'+sd]); const pts=[B[f+'_02_'+sd],B[f+'_03_'+sd],B[f+'_04_leaf_'+sd]];
    // zwei Stufen: Grund-/Mittelgelenk (s) legen Mittel- und Endglied an, dann Endgelenk (d) legt die Kuppe an
    // Beugerichtung je Glied einmal in gestreckter Stellung bestimmen (sonst kippt das Vorzeichen bei starker Beugung)
    bones.forEach(b=>{ b.quaternion.copy(rig.rest[b.name].q); b.updateMatrixWorld(true); });
    const sgs=bones.map((b,i)=>{ const c=i<2?bones[i+1]:pts[2]; const fd=nrm(c.getWorldPosition(V()).sub(b.getWorldPosition(V()))); return Math.sign(ax.clone().cross(fd).dot(palm))||1; });
    const apply=(s,d)=>{ bones.forEach(b=>{ b.quaternion.copy(rig.rest[b.name].q); b.updateMatrixWorld(true); });
      const ang=[s*1.45,s*1.65,d]; bones.forEach((b,i)=>rotW(b,qAxis(ax,sgs[i]*ang[i]))); };
    const dev=(i)=>{ const d=_axisDist(pts[i].getWorldPosition(V()),A,a); return (d-R)**2+(d<R-0.003?20*(R-0.003-d)**2:0); };
    const search=(lo,hi,n,f)=>{ let best=lo,be=Infinity; for(let i=0;i<=n;i++){ const x=lo+(hi-lo)*i/n; const e=f(x); if(e<be){be=e;best=x;} } return best; };
    let s=search(0,1.1,22,s=>{ apply(s,s*1.05); return 0.6*dev(0)+dev(1); });
    s=search(Math.max(0,s-0.05),s+0.05,10,s=>{ apply(s,s*1.05); return 0.6*dev(0)+dev(1); });
    let d=search(0,1.75,25,d=>{ apply(s,d); return dev(2); });
    d=search(Math.max(0,d-0.07),d+0.07,10,d=>{ apply(s,d); return dev(2); });
    apply(s,d); }
  // Daumen: legt sich von der Gegenseite um die Stange (über Zeige- und Mittelfinger)
  const h=handFrame(rig,sd); const t2=B['thumb_02_'+sd], t3=B['thumb_03_'+sd], tl=B['thumb_04_leaf_'+sd];
  // Ziel: Punkt auf der Stangenoberfläche, der von der Daumenwurzel gerade noch erreichbar ist, möglichst weit herumgewickelt (Gegenseite zu den Fingern)
  const tp=t2.getWorldPosition(V()); const At=A.clone().add(a.clone().multiplyScalar(tp.clone().sub(A).dot(a)));
  const e1=nrm(h.m.clone().sub(A).sub(a.clone().multiplyScalar(h.m.clone().sub(A).dot(a)))); // Achse → Handfläche
  let e2=h.f.clone().negate(); e2.sub(a.clone().multiplyScalar(e2.dot(a))).sub(e1.clone().multiplyScalar(e2.dot(e1))); e2=nrm(e2);
  const Lt=t2.getWorldPosition(V()).distanceTo(t3.getWorldPosition(V()))+t3.getWorldPosition(V()).distanceTo(tl.getWorldPosition(V()));
  let tip=null; for(let deg=200;deg>=30;deg-=10){ const th=deg*D2R; const P=At.clone().add(e1.clone().multiplyScalar(R*Math.cos(th))).add(e2.clone().multiplyScalar(R*Math.sin(th))); if(P.distanceTo(tp)<=Lt*0.97){ tip=P; break; } }
  if(!tip) tip=At.clone().add(e2.clone().multiplyScalar(R));
  // CCD-IK über die drei Daumenglieder: Kuppe auf die Gegenseite der Stange, danach Glieder aus der Stange heraus
  const t1=B['thumb_01_'+sd], chain=[t3,t2,t1];
  for(let it=0;it<10;it++){ for(const b of chain){ const p=b.getWorldPosition(V()), e=tl.getWorldPosition(V());
      const v1=nrm(e.clone().sub(p)), v2=nrm(tip.clone().sub(p)); const q=Q().setFromUnitVectors(v1,v2); const ang=2*Math.acos(Math.min(1,Math.abs(q.w)));
      if(ang>1e-4){ const lim=b===t1?0.12:0.35; const qq=Q().slerpQuaternions(Q(),q,Math.min(1,lim/ang)); rotW(b,qq); } }
    if(tl.getWorldPosition(V()).distanceTo(tip)<0.002) break; }
}
// Hand auf eine feste Achse setzen (Stange, Holm): Knöchelachse parallel, Stange im Griffzentrum, Finger herum.
// wantPalm wählt die Griffart (Ober-/Untergriff/neutral); liefert den Restfehler (wenn der Arm nicht weiter reicht).
function seatHand(rig,sd,A,a,r,wantPalm,pole,wrist0,ext=0){
  const B=rig.bones; let tg=wrist0?wrist0.clone():B['hand_'+sd].getWorldPosition(V()); let res=V();
  for(let it=0;it<6;it++){
    B['hand_'+sd].quaternion.copy(rig.rest['hand_'+sd].q); // Handgelenk neutral, Streckung wird unten frisch gesetzt (nicht aufsummieren)
    twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg,pole);
    const fore=nrm(B['hand_'+sd].getWorldPosition(V()).sub(B['lowerarm_'+sd].getWorldPosition(V())));
    let nd=nrm(a.clone().cross(fore)); if(nd.dot(wantPalm)<0) nd.negate(); palmAlign(rig,sd,nd);
    if(ext){ const k=handFrame(rig,sd).k; const hq=B['hand_'+sd].getWorldQuaternion(Q()); let best=null,bd=-2;
      for(const sg of [1,-1]){ setWorldQ(B['hand_'+sd],qAxis(k,sg*ext).multiply(hq)); const d=handFrame(rig,sd).n.dot(wantPalm); if(d>bd){bd=d;best=sg;} }
      setWorldQ(B['hand_'+sd],qAxis(k,best*ext).multiply(hq)); } // Handgelenk-Streckung (Stütz: Stange im Handballen)
    const c=gripCenter(rig,sd,r); const d=A.clone().sub(c); res=d.sub(a.clone().multiplyScalar(d.dot(a)));
    if(res.length()<0.0015) break; tg.add(res); }
  return res;
}
// Beide Hände an Achsen: falls die Arme gestreckt nicht reichen, wandert der Körper (Hang, Stütz) um den Restfehler
function seatHands(rig,list,shiftBody){
  let res=list.map(o=>seatHand(rig,o.sd,o.A,o.a,o.r,o.palm,o.pole,o.wrist,o.ext||0));
  if(shiftBody){ const avg=res.reduce((s,v)=>s.add(v),V()).multiplyScalar(1/res.length); if(avg.length()>0.002){ rig.base.position.add(avg); rig.base.updateMatrixWorld(true);
      res=list.map(o=>seatHand(rig,o.sd,o.A,o.a,o.r,o.palm,o.pole,null,o.ext||0)); } }
  list.forEach(o=>wrapFingers(rig,o.sd,o.A,o.a,o.r));
  return res;
}
// Griff um ein mitgeführtes Gerät (Ring, Hantel): Achse = Knöchelachse durch das Griffzentrum
function closeOnHandAxis(rig,sd,r){ const h=handFrame(rig,sd); const c=gripCenter(rig,sd,r); wrapFingers(rig,sd,c,h.k,r); return {c,k:h.k,n:h.n,f:h.f}; }

// Winkel je Finger [Grundgelenk, Mittelgelenk, Endgelenk] in rad (+ = Beugung)
const GRIPS={
  relax:{all:[.35,.45,.3],thumb:.2},
  jug:{all:[1.05,1.25,.95],thumb:.9},
  open:{all:[.55,.85,.65],thumb:.25},
  half:{all:[.15,1.6,.05],thumb:.3},
  full:{all:[.05,1.85,-.35],thumb:1.1},
  sloper:{all:[.28,.3,.22],thumb:.1},
  pocket:{index:[.35,.95,.55],middle:[.35,.95,.55],ring:[1.45,1.6,1.2],pinky:[1.45,1.6,1.2],thumb:.9},
  pinch:{all:[.45,.75,.4],thumb:1.25,thumbOpp:1},
  drag:{index:[.35,.8,.55],middle:[.35,.8,.55],ring:[.35,.8,.55],pinky:[1.3,1.45,1.1],thumb:.3},
  bar:{all:[1.0,1.15,.9],thumb:1.0},
  flat:{all:[0,0,0],thumb:0},
  spread:{all:[-.05,0,0],thumb:-.1,spread:.22},
  closed:{all:[.25,1.1,.7],thumb:.6,spread:-.05},
};
function mixGrip(a,b,e){ const A=GRIPS[a]||a, Bq=GRIPS[b]||b; const o={};
  for(const f of FING){ const x=A[f]||A.all, y=Bq[f]||Bq.all; o[f]=x.map((v,i)=>v+(y[i]-v)*e); }
  o.thumb=(A.thumb||0)+((Bq.thumb||0)-(A.thumb||0))*e; o.spread=(A.spread||0)+((Bq.spread||0)-(A.spread||0))*e; o.thumbOpp=(A.thumbOpp||0)+((Bq.thumbOpp||0)-(A.thumbOpp||0))*e; return o; }
function setFingers(rig,sd,g){
  const G=typeof g==='string'?mixGrip(g,g,0):g;
  const B=rig.bones; const {palm,ax}=handAxes(rig,sd);
  if(G.spread){ ['index','middle','ring','pinky'].forEach((f,i)=>{ const b=B[f+'_01_'+sd]; const k=(1.5-i)/1.5; const fd=nrm(B[f+'_02_'+sd].getWorldPosition(V()).sub(b.getWorldPosition(V())));
    const sg=Math.sign(palm.clone().cross(fd).dot(ax))||1; rotW(b,qAxis(palm,sg*G.spread*k)); }); }
  for(const f of FING){ const ang=G[f];
    for(let k=1;k<=3;k++){ const b=B[f+'_0'+k+'_'+sd], c=B[f+'_0'+(k+1)+(k===3?'_leaf':'')+'_'+sd];
      const fd=nrm(c.getWorldPosition(V()).sub(b.getWorldPosition(V())));
      const sg=Math.sign(ax.clone().cross(fd).dot(palm))||1; rotW(b,qAxis(ax,sg*ang[k-1])); } }
  // Daumen: zur Handfläche bzw. gegenüber (Zange)
  const t1=B['thumb_01_'+sd], t2=B['thumb_02_'+sd], t3=B['thumb_03_'+sd];
  const tgt=B['middle_02_'+sd].getWorldPosition(V()).add(palm.clone().multiplyScalar(G.thumbOpp?0.035:0.0));
  for(const [b,c,w] of [[t1,t2,.5],[t2,t3,.8],[t3,B['thumb_04_leaf_'+sd],.8]]){
    const a=G.thumb*w; if(Math.abs(a)<1e-3) continue;
    const p0=b.getWorldPosition(V()), td=nrm(c.getWorldPosition(V()).sub(p0));
    const axis=nrm(td.clone().cross(nrm(tgt.clone().sub(p0)))); if(!isFinite(axis.x)) continue;
    rotW(b,qAxis(axis,a*0.8));
  }
}
const lerp=(a,b,e)=>a+(b-a)*e;
// Keyframe-Zeitleiste: [{d:Übergang s, h:Halten s, v:{...}, txt}]
function timeline(K){
  const T=K.reduce((a,k)=>a+k.d+k.h,0);
  return {T,keyT(){ let best=0,bt=0,acc=0; K.forEach(k=>{ acc+=k.d; if(k.h>best){best=k.h; bt=acc+Math.min(k.h/2,0.8);} acc+=k.h; }); return bt; },at(t){ t%=T; let acc=0;
    for(let i=0;i<K.length;i++){ const k=K[i], pv=K[(i-1+K.length)%K.length];
      if(t<acc+k.d){ const e=ease((t-acc)/k.d); const v={}; for(const key in k.v) v[key]=lerp(pv.v[key]??k.v[key],k.v[key],e); v._e=e; v._mv=true; v._from=pv; v._to=k; return {v,txt:k.txt}; }
      acc+=k.d; if(t<acc+k.h) { const v={...k.v,_hold:(t-acc)}; return {v,txt:k.txt}; } acc+=k.h; }
    return {v:K[0].v,txt:K[0].txt}; }};
}
function footFlat(rig,sd,lift=0){ const B=rig.bones; const ank=B['foot_'+sd].getWorldPosition(V()); const b=B['ball_'+sd].getWorldPosition(V());
  let h=V(b.x-ank.x,0,b.z-ank.z); if(h.lengthSq()<1e-4) h=V(0,0,1); h.normalize(); const fl=b.distanceTo(ank);
  aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(h.multiplyScalar(fl*Math.cos(lift))).setY(ank.y-0.045-fl*Math.sin(lift)*0)); }
function shMid(rig){ return rig.bones.upperarm_l.getWorldPosition(V()).add(rig.bones.upperarm_r.getWorldPosition(V())).multiplyScalar(.5); }
function placeShoulders(rig,S){ rig.base.updateMatrixWorld(true); const cur=shMid(rig); rig.base.position.add(S.clone().sub(cur)); rig.base.updateMatrixWorld(true); }
const SIDES=[['l',1],['r',-1]];

// ---------- 1) Hangboard
function boardGeo(rig){ const L=rig.len.upper+rig.len.fore; const EY=rig.m.shL.y+L*0.975+0.10; return {EY, z:0.07, hx:0.17}; }
function hangboard(opts){
  // Zeitleiste: r = Greifen, l = Füße hoch (hängen), p = Klimmzug, a = Abra (Füße am Boden, angelehnt)
  const on=opts.on||10, off=opts.off||0;
  const K=[ {d:.6,h:.6,v:{r:0,l:0,p:0},txt:'1 · Unter das Board stellen'},
            {d:.9,h:.5,v:{r:1,l:0,p:0},txt:'2 · Griff einstellen: '+opts.gname} ];
  if(opts.pull){ K.push({d:.8,h:.4,v:{r:1,l:1,p:0},txt:'3 · Füße lösen, Schultern aktiv'}, {d:1.0,h:.4,v:{r:1,l:1,p:1},txt:'4 · Hochziehen'}, {d:1.4,h:.3,v:{r:1,l:1,p:0},txt:'5 · Langsam ablassen'}, {d:1.0,h:.4,v:{r:1,l:1,p:1},txt:'4 · Hochziehen'}, {d:1.4,h:.3,v:{r:1,l:1,p:0},txt:'5 · Langsam ablassen'}); }
  else if(opts.reps){ for(let i=0;i<2;i++){ K.push({d:.6,h:on,v:{r:1,l:opts.abra?0:1,p:0,a:opts.abra?1:0},txt:`3 · ${opts.onTxt}`}); K.push({d:.6,h:off,v:{r:1,l:0,p:0,a:0},txt:`4 · ${opts.offTxt}`}); } }
  else K.push({d:.8,h:on,v:{r:1,l:opts.abra?0:1,p:0,a:opts.abra?1:0},txt:'3 · '+opts.onTxt});
  K.push({d:.8,h:.6,v:{r:0,l:0,p:0,a:0},txt:'5 · Absteigen, lockern'});
  K.forEach(k=>{k.v.a=k.v.a||0;});
  const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{hangboard3d:opts.board||'edge'},sun:[-1.3,3.4,-2.9],yaw:118,camH:0.02,
    fn(rig,t,F){
      const B=rig.bones,m=rig.m,s=rig.side; const {v}=tl.at(t); const G=boardGeo(rig); const L=rig.len.upper+rig.len.fore;
      resetPose(rig);
      const one=opts.one; // 'l'|'r'|null
      const hx=opts.board==='sloper'?0.24:G.hx;
      const wristY=G.EY-0.085, wz=G.z-0.03;
      // Stand: auf Zehen beim Greifen
      const standY=0.035*v.r*(1-v.a);
      // Hang: Schultern unter den Händen, Arme fast gestreckt; beim Klimmzug hoch
      const hangSh=wristY-L*0.965+v.p*(L*0.95-0.16);
      const restSh=m.shL.y;
      const lean=(-3*v.l-10*v.a+4*v.p)*D2R;
      rig.base.quaternion.copy(qAxis(X,lean)); rig.base.updateMatrixWorld(true);
      const shStand=restSh+standY-v.a*0.16;
      const shY=lerp(shStand,hangSh,v.l);
      const lx= one? (one==='l'?1:-1)*s*hx*0.85*Math.max(v.l,v.a) : 0;
      placeShoulders(rig,V(lx,shY,-0.04-0.05*v.a-0.06*v.p));
      // Beine
      if(v.l>0.01||v.a>0.01){
        for(const [sd] of SIDES){ rotW(B['thigh_'+sd],qAxis(X,-.18*v.l)); rotW(B['calf_'+sd],qAxis(X,1.25*v.l)); }
      }
      if(v.a>0.01){ // Abrahangs: Füße bleiben vorne am Boden, Knie gebeugt
        for(const [sd,sg] of SIDES){ const xs=sg*s; const ank=V(xs*0.13,rig.m.ankleL.y,0.18*v.a); twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,ank,V(0,0,1)); footFlat(rig,sd); }
      } else if(v.l<0.99){ // Füße am Boden (Zehenstand)
        const fy=rig.m.ankleL.y+standY*(1-v.l);
        for(const [sd,sg] of SIDES){ const xs=sg*s; if(v.l<0.5){ const ank=V(xs*0.12,fy,0.0); twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,ank,V(0,0,1)); } }
      }
      for(const [sd] of SIDES){ const fd=B['foot_'+sd]; rotW(fd,qAxis(V(1,0,0),(0.35*v.r*(1-v.l)+0.55*v.l)*s*0+ (0.3*v.r+0.4*v.l)*(1-v.a))); }
      // Arme
      const tipTarget=(xs)=>{ const g=opts.grip; const zf=G.z+0.035;
        if(g==='pocket') return V(xs*hx,G.EY-0.062,zf+0.016);
        if(g==='jug') return V(xs*0.07,G.EY+0.075,zf+0.07);
        if(g==='sloper') return V(xs*hx,G.EY+0.075,zf+0.10);
        return V(xs*hx,G.EY+0.008,zf+0.015); };
      const fingersOf=g=>g==='drag'?['index','middle','ring']:g==='pocket'?['index','middle']:['index','middle','ring','pinky'];
      const solveArm=(sd,xs,r,extra)=>{ const sh=B['upperarm_'+sd].getWorldPosition(V());
        const down=sh.clone().add(V(xs*0.07,-L*0.95,0.06)); const up=V(xs*hx,wristY,wz).add(extra);
        let tg=down.clone().lerp(up,ss(r)); tg.z+=0.22*Math.sin(Math.PI*r)*(1-Math.min(1,extra.length()*0));
        twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg,V(xs*.8,-.3,-.5));
        if(r>0.6) palmAlign(rig,sd,V(0,-0.35,1)); };
      const tipErr={};
      for(const [sd,sg] of SIDES){ const xs=sg*s; const active=!one||one===sd; const r=active?v.r:0;
        solveArm(sd,xs,r,V());
        if(r>0.6) setFingers(rig,sd,mixGrip('relax',opts.grip,(r-0.6)/0.4)); else setFingers(rig,sd,'relax');
        if(r>0.6){ const tips=fingersOf(opts.grip).map(f=>B[f+'_04_leaf_'+sd].getWorldPosition(V())); const tc=tips.reduce((a,p)=>a.add(p),V()).multiplyScalar(1/tips.length);
          tipErr[sd]=tipTarget(xs).sub(tc).multiplyScalar(ss((r-0.6)/0.4)); }
      }
      // Kontakt: Fingerkuppen exakt auf die Leiste. Hängend wird der Körper verschoben, stehend der Arm nachgeführt.
      const errs=Object.values(tipErr);
      if(errs.length){ const avg=errs.reduce((a,e)=>a.add(e),V()).multiplyScalar(1/errs.length);
        const bodyW=Math.max(v.l,0); rig.base.position.add(avg.clone().multiplyScalar(bodyW)); rig.base.updateMatrixWorld(true);
        for(const [sd,sg] of SIDES){ if(!tipErr[sd]) continue; const xs=sg*s; const r=(!one||one===sd)?v.r:0;
          const ex=tipErr[sd].clone().sub(avg.clone().multiplyScalar(bodyW)); if(bodyW>0.999&&ex.length()<0.004) continue;
          // Arm mit Restfehler neu lösen (Finger bleiben relativ zur Hand erhalten)
          solveArm(sd,xs,r,ex); }
      }
      rotW(B.neck_01,qAxis(X,-0.12*v.l));
    }};
}

// ---------- 2) Campusboard (15° überhängend)
const CB={th:15*D2R,z0:0.62,s1:2.42,ds:0.22};
const cbPt=(u,s)=>V(u,s*Math.cos(CB.th),CB.z0-s*Math.sin(CB.th));
const cbN=V(0,-Math.sin(CB.th),-Math.cos(CB.th)), cbUp=V(0,Math.cos(CB.th),-Math.sin(CB.th));
function rungS(i){ return CB.s1+(i-1)*CB.ds; }
function campus(opts){
  // Zustände: Hände auf Leistennummern; 0 = am Boden
  const seq=opts.seq; const K=[];
  K.push({d:.6,h:.5,v:{L:0,R:0,feet:0},txt:'1 · Vor das Board stellen'});
  K.push({d:.55,h:.6,v:{L:1,R:1,feet:opts.feet?1:0},txt:'2 · Startleiste 1, Körper gespannt'});
  seq.forEach(([L,R,txt])=>K.push({d:opts.feet?.5:.42,h:.55,v:{L,R,feet:opts.feet?1:0},txt}));
  K.push({d:.6,h:.6,v:{L:0,R:0,feet:0},txt:opts.end||'Abspringen, weich landen'});
  const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{campus3d:true,feet:opts.feet},sun:[-1.3,3.4,-2.9],yaw:118,track:true,
    fn(rig,t,F){
      const B=rig.bones,m=rig.m,s=rig.side; const fr=tl.at(t); const v=fr.v; const L=rig.len.upper+rig.len.fore;
      resetPose(rig);
      const from=v._mv?fr.v._from.v:v, to=v._mv?fr.v._to.v:v, e=v._mv?v._e:1;
      // Phasen eines Zugs: 0–0.38 Zug (Hände bleiben, Körper steigt), 0.38–0.78 Greifen (Hand im Bogen zur neuen Leiste, Totpunkt), 0.78–1 Fangen (Finger schließen, Körper federt ab)
      const PH={pull:0.38,reach:0.78}; const ph=x=>x<PH.pull?'pull':x<PH.reach?'reach':'catch';
      const reachE=THREE.MathUtils.clamp((e-PH.pull)/(PH.reach-PH.pull),0,1);
      const rungP=(r,xs)=>cbPt(xs*0.2,rungS(r)).add(cbN.clone().multiplyScalar(0.035)).add(cbUp.clone().multiplyScalar(-0.075));
      const handInfo={};
      const hand=(sd)=>{ const key=sd==='l'?'L':'R'; const a=from[key], b=to[key]; const xs=(sd==='l'?1:-1)*s;
        const P=r=>r>0?rungP(r,xs):null;
        const pa=P(a), pb=P(b); if(!pa&&!pb) return null; if(!pa){ if(e<=0.55) return null; handInfo[sd]={rung:b,grip:ss((e-0.55)/0.45)}; return pb; } if(!pb){ if(e>=0.45) return null; handInfo[sd]={rung:a,grip:1-ss(e/0.45)}; return pa; }
        if(a===b){ handInfo[sd]={rung:a,grip:1}; return pa; }
        const k=ss(reachE); const q=pa.clone().lerp(pb,k); q.add(cbN.clone().multiplyScalar(0.10*Math.sin(Math.PI*k)));
        handInfo[sd]={rung:k<0.5?a:b, grip:e<PH.pull?1:e<PH.reach?Math.max(0,1-reachE*4)+Math.max(0,reachE*4-3):ss((e-PH.reach)/(1-PH.reach)), moving:true}; return q; };
      const hl=hand('l'), hr=hand('r');
      const onBoard=hl||hr;
      // Körper
      let S;
      if(onBoard){
        const anchors=[hl,hr].filter(Boolean); const hm=anchors.reduce((a,p)=>a.add(p),V()).multiplyScalar(1/anchors.length);
        const lowY=Math.min(...anchors.map(p=>p.y)), highY=Math.max(...anchors.map(p=>p.y));
        const moving=v._mv&&from.L!==to.L||v._mv&&from.R!==to.R;
        // Körperhöhe: Zug hebt bis zum Totpunkt (~0.6), beim Fangen leichtes Nachgeben
        const pop=moving&&from.L>0&&from.R>0?(e<0.6?Math.sin(Math.PI*0.5*e/0.6)*0.26:0.26-0.20*ss((e-0.6)/0.4)):0;
        // Körper hängt am oberen Arm (gestreckt), der untere Arm blockiert gebeugt (Lock-off)
        S=V(hm.x*0.4,Math.min(highY-L*0.95,lowY-L*0.80)+pop,hm.z-(v.feet>0.5?0.20:0.12));
      } else S=V(0,m.shL.y,cbPt(0,1.2).z-0.85);
      const lean=v.feet>0.5?-12*D2R:-2*D2R;
      rig.base.quaternion.copy(qAxis(X,lean)); rig.base.updateMatrixWorld(true);
      placeShoulders(rig,S);
      // Beine
      if(!onBoard){ // stehen: Füße auf den Boden holen
        const dy=rig.m.ankleL.y-Math.min(B.foot_l.getWorldPosition(V()).y,B.foot_r.getWorldPosition(V()).y); rig.base.position.y+=dy; rig.base.updateMatrixWorld(true);
      } else if(v.feet>0.5){
        for(const [sd,sg] of SIDES){ const xs=sg*s; const f=cbPt(xs*0.14,0.42).add(cbN.clone().multiplyScalar(0.10)).add(V(0,0.05,0)); twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,f,V(xs*.5,0,-1));
          aim(B['foot_'+sd],B['ball_'+sd],f.clone().add(cbN.clone().multiplyScalar(-0.12))); }
      } else {
        for(const [sd] of SIDES){ rotW(B['thigh_'+sd],qAxis(X,-.45)); rotW(B['calf_'+sd],qAxis(X,.95)); rotW(B['foot_'+sd],qAxis(X,.45)); }
        // nicht durch den Boden
        const low=Math.min(B.foot_l.getWorldPosition(V()).y,B.foot_r.getWorldPosition(V()).y)-0.08; if(low<0){ for(const [sd] of SIDES) rotW(B['calf_'+sd],qAxis(X,.5)); }
      }
      // Arme + Fingerkontakt: Fingerkuppen auf die Oberkante der Leiste (Halbkrimp), Restfehler über Arm-IK korrigiert
      for(const [sd,sg] of SIDES){ const xs=sg*s; const h=sd==='l'?hl:hr; const sh=B['upperarm_'+sd].getWorldPosition(V());
        const tg=h||sh.clone().add(V(xs*0.08,-L*0.95,0.08)); const pole=V(xs*.8,-.4,-.5);
        twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg,pole);
        if(!h){ setFingers(rig,sd,'relax'); continue; }
        const hi=handInfo[sd]||{grip:1,rung:0}; const g=hi.grip;
        palmAlign(rig,sd,cbN.clone().negate().add(V(0,-0.3,0)));
        setFingers(rig,sd,g>=0.999?'half':mixGrip('relax','half',g));
        if(g>0.5&&hi.rung>0){ const tip=cbPt(xs*0.2,rungS(hi.rung)+0.0125).add(cbN.clone().multiplyScalar(0.016));
          const tips=['index','middle','ring','pinky'].map(f=>B[f+'_04_leaf_'+sd].getWorldPosition(V())); const tc=tips.reduce((a,p)=>a.add(p),V()).multiplyScalar(.25);
          const err=tip.sub(tc).multiplyScalar(ss((g-0.5)/0.5));
          if(err.length()>0.003){ twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg.clone().add(err),pole); palmAlign(rig,sd,cbN.clone().negate().add(V(0,-0.3,0))); } } // Fingerwinkel bleiben lokal erhalten
      }
      if(!onBoard) for(const [sd] of SIDES) footFlat(rig,sd);
    }};
}

// ---------- 3) Bouldern / Board / ARC
function wallFns(th,z0){ const pt=(u,s)=>V(u,s*Math.cos(th),z0-s*Math.sin(th)); const n=V(0,-Math.sin(th),-Math.cos(th)), up=V(0,Math.cos(th),-Math.sin(th)); return {pt,n,up}; }
function boulder(opts){
  const th=(opts.angle||0)*D2R, z0=opts.z0??0.55; const W=wallFns(th,z0);
  const K=opts.states.map(st=>({d:st.d??.75,h:st.h??.35,v:{...st.v},txt:st.txt}));
  // Zustände halten Griff-Indizes; Werte nicht interpolierbar -> eigene Mischung
  const tl=timeline(K);
  const holdsUsed=[]; opts.states.forEach(st=>['lh','rh','lf','rf'].forEach(k=>{ const p=st.v[k]; if(p&&p!=='free'&&p[1]>0.05) holdsUsed.push({k,p}); }));
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{wall3d:{th,z0,holds:holdsUsed,board:!!opts.board}},yaw:opts.yaw||150,track:true,
    fn(rig,t,F){
      const B=rig.bones,m=rig.m,s=rig.side; const fr=tl.at(t); const v=fr.v; const L=rig.len.upper+rig.len.fore;
      resetPose(rig);
      const from=v._mv?fr.v._from.v:v, to=v._mv?fr.v._to.v:v, e=v._mv?v._e:1;
      const isHand=k=>k[1]==='h';
      const tgt={};
      for(const k of ['lh','rh','lf','rf']){
        const a=from[k], b=to[k];
        const P=p=>{ if(!p||p==='free') return null; if(p[1]<=0.02) return V(-s*p[0],0,Math.min(z0-0.33,W.pt(0,1.3).z-0.30)); return W.pt(-s*p[0],p[1]); };
        const pa=P(a), pb=P(b);
        if(!pa&&!pb){ tgt[k]=null; continue; }
        if(!pa){ tgt[k]=e>0.5?pb:null; continue; } if(!pb){ tgt[k]=e<0.5?pa:null; continue; }
        if(a[0]===b[0]&&a[1]===b[1]){ tgt[k]=pa; continue; }
        const q=pa.clone().lerp(pb,e); q.add(W.n.clone().multiplyScalar((isHand(k)?0.10:0.12)*Math.sin(Math.PI*e))); tgt[k]=q;
      }
      const H=['lh','rh'].map(k=>tgt[k]).filter(Boolean), Fe=['lf','rf'].map(k=>tgt[k]).filter(Boolean);
      const onWall=H.length&&Fe.some(f=>f.y>0.05)||H.length&&Fe.length===0;
      const mean=a=>a.reduce((x,p)=>x.add(p),V()).multiplyScalar(1/a.length);
      // Becken
      let pel, up=Y.clone(), chest=Z.clone();
      if(!H.length){ const fm=Fe.length?mean(Fe):V(0,0,z0-0.35); pel=V(fm.x,m.pelvis.y-0.01,fm.z+0.02); }
      else {
        const hm=mean(H), fm=Fe.length?mean(Fe):hm.clone().add(V(0,-1.5,0));
        const ux=hm.x*0.45+fm.x*0.55;
        const sOf=p=>p.y/Math.cos(th);
        const floorStand=Fe.length&&Fe.every(f=>f.y<0.05);
        if(floorStand){ const fmm=mean(Fe); pel=V(ux,Math.min(m.pelvis.y,hm.y-0.80),fmm.z+0.02); }
        else { const sp=Math.min(sOf(fm)+0.98/Math.max(Math.cos(th),.6), sOf(hm)-0.72); pel=W.pt(ux,sp).add(W.n.clone().multiplyScalar(0.27+0.12*Math.sin(th))); }
        up=nrm(nrm(hm.clone().sub(pel)).multiplyScalar(.45).add(W.up.clone().multiplyScalar(.55)));
        chest=W.n.clone().negate();
      }
      const rb=restBasis(rig);
      rig.base.quaternion.copy(basisQ(up,chest).multiply(rb.q.clone().invert())); rig.base.updateMatrixWorld(true);
      rig.base.position.add(pel.clone().sub(B.pelvis.getWorldPosition(V()))); rig.base.updateMatrixWorld(true);
      // Beine
      for(const [sd,sg] of SIDES){ const xs=sg*s; const k=sd==='l'?'lf':'rf'; const f=tgt[k];
        if(f){ const onFloor=f.y<0.05; const ank=onFloor?V(f.x,rig.m.ankleL.y,f.z):f.clone().add(W.n.clone().multiplyScalar(0.07)).add(V(0,0.06,0));
          twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,ank,onFloor?V(xs*.2,0,1):V(xs*1,0,0).add(W.n.clone().multiplyScalar(.15)).add(W.up.clone().multiplyScalar(.25)));
          if(onFloor) footFlat(rig,sd); else aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(W.n.clone().multiplyScalar(-0.13)).add(V(xs*0.02,-0.03,0))); }
        else { rotW(B['thigh_'+sd],qAxis(lat_(rig),-.3)); rotW(B['calf_'+sd],qAxis(lat_(rig),.6)); rotW(B['foot_'+sd],qAxis(lat_(rig),.4)); }
      }
      // Arme
      for(const [sd,sg] of SIDES){ const xs=sg*s; const k=sd==='l'?'lh':'rh'; const h=tgt[k]; const sh=B['upperarm_'+sd].getWorldPosition(V());
        const tg=h?h.clone().add(W.n.clone().multiplyScalar(0.045)).add(W.up.clone().multiplyScalar(-0.07)):sh.clone().add(V(xs*0.09,-L*0.93,-0.02));
        twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg,V(xs*1,-1,0).add(W.n.clone().multiplyScalar(.6)));
        if(h){ palmAlign(rig,sd,W.n.clone().negate().add(V(0,-0.45,0))); setFingers(rig,sd,opts.grip||'open'); } else setFingers(rig,sd,'relax'); }
      rotW(B.neck_01,qAxis(lat_(rig),-.25));
    }};
}
const lat_=rig=>V(1,0,0).applyQuaternion(rig.base.quaternion);

// Routen (u = seitlich, s = entlang der Wand, Meter). 'free' = Hand frei
const FLOOR_L=[-0.14,0], FLOOR_R=[0.14,0];
function routeLimit(n){ return [
  {v:{lh:'free',rh:'free',lf:FLOOR_L,rf:FLOOR_R},d:.6,h:.5,txt:'1 · Startgriffe ansehen'},
  {v:{lh:[-0.20,1.84],rh:[0.12,1.72],lf:FLOOR_L,rf:FLOOR_R},d:.8,h:.3,txt:'2 · Startgriffe greifen'},
  {v:{lh:[-0.20,1.84],rh:[0.12,1.72],lf:[-0.30,0.42],rf:[0.22,0.50]},d:.8,h:.3,txt:'3 · Füße auf die Tritte'},
  {v:{lh:[-0.20,1.84],rh:[0.34,2.22],lf:[-0.30,0.42],rf:[0.22,0.50]},d:.7,h:.3,txt:'4 · Weit zum nächsten Griff'},
  {v:{lh:[-0.20,1.84],rh:[0.34,2.22],lf:[-0.30,0.42],rf:[0.41,0.88]},d:.6,h:.2,txt:'5 · Fuß hoch antreten'},
  {v:{lh:[-0.06,2.52],rh:[0.34,2.22],lf:[-0.30,0.42],rf:[0.41,0.88]},d:.7,h:.3,txt:'6 · Aus der Hüfte weiterziehen'},
  {v:{lh:[-0.06,2.52],rh:[0.34,2.22],lf:[-0.24,0.98],rf:[0.41,0.88]},d:.6,h:.2,txt:'7 · Fuß nachsetzen'},
  {v:{lh:[-0.06,2.52],rh:[0.22,2.84],lf:[-0.24,0.98],rf:[0.41,0.88]},d:.7,h:.6,txt:'8 · Topgriff halten'},
  {v:{lh:'free',rh:'free',lf:FLOOR_L,rf:FLOOR_R},d:.8,h:.6,txt:n?`9 · Abspringen – ${n}`:'9 · Abspringen, weich landen'},
];}
function routeARC(){ const R=[];
  const base=[{lh:[-0.42,1.87],rh:[-0.12,1.95],lf:[-0.54,0.45],rf:[-0.14,0.38]}];
  const st=JSON.parse(JSON.stringify(base[0]));
  R.push({v:{...st},d:.8,h:.3,txt:'1 · Leicht querklettern'});
  const steps=[['rh',[0.20,1.89]],['rf',[0.27,0.46]],['lh',[0.02,1.99]],['lf',[0.00,0.40]],['rh',[0.42,1.93]],['rf',[0.57,0.42]],['lh',[0.22,1.87]],['lf',[0.30,0.48]]];
  for(const [k,p] of steps){ st[k]=p; R.push({v:{...st},d:.75,h:.25,txt:'2 · Ruhig weiter, Atmung locker'}); }
  for(const [k,p] of [['lf',[0.00,0.40]],['lh',[0.02,1.99]],['rf',[0.27,0.46]],['rh',[0.20,1.89]],['lf',[-0.54,0.45]],['lh',[-0.42,1.87]],['rf',[-0.14,0.38]],['rh',[-0.12,1.95]]]){ st[k]=p; R.push({v:{...st},d:.75,h:.25,txt:'3 · Zurück, ohne Pause'}); }
  return R; }
function routeBoard(){ return [
  {v:{lh:'free',rh:'free',lf:FLOOR_L,rf:FLOOR_R},d:.6,h:.5,txt:'1 · Problem am Board auswählen'},
  {v:{lh:[-0.16,1.70],rh:[0.14,1.65],lf:FLOOR_L,rf:FLOOR_R},d:.8,h:.3,txt:'2 · Startgriffe'},
  {v:{lh:[-0.16,1.70],rh:[0.14,1.65],lf:[-0.27,0.40],rf:[0.27,0.45]},d:.8,h:.3,txt:'3 · Füße hoch, Körperspannung'},
  {v:{lh:[-0.16,1.70],rh:[0.30,2.15],lf:[-0.27,0.40],rf:[0.27,0.45]},d:.6,h:.3,txt:'4 · Zug, Hüfte zur Wand'},
  {v:{lh:[-0.16,1.70],rh:[0.30,2.15],lf:[-0.27,0.40],rf:[0.35,0.80]},d:.6,h:.2,txt:'5 · Fuß nachsetzen'},
  {v:{lh:[-0.04,2.50],rh:[0.30,2.15],lf:[-0.27,0.40],rf:[0.35,0.80]},d:.6,h:.4,txt:'6 · Weiter, Füße am Board halten'},
  {v:{lh:'free',rh:'free',lf:FLOOR_L,rf:FLOOR_R},d:.8,h:.6,txt:'7 · Abspringen'},
];}

// ---------- 4) Griffblock heben
function blockLift(opts){
  const K=[ {d:.6,h:.5,v:{d:0,g:0,u:0},txt:'1 · Neben den Block stellen'},
    {d:.9,h:.4,v:{d:1,g:0,u:0},txt:'2 · In die Knie, Block greifen ('+opts.gname+')'},
    {d:.3,h:.3,v:{d:1,g:1,u:0},txt:'2 · In die Knie, Block greifen ('+opts.gname+')'},
    {d:1.0,h:opts.hold||2.5,v:{d:0,g:1,u:1},txt:opts.curl?'3 · Finger öffnen und wieder schließen':'3 · Aufrichten & halten'},
    {d:.9,h:.3,v:{d:1,g:1,u:0},txt:'4 · Kontrolliert absetzen'},
    {d:.3,h:.3,v:{d:1,g:0,u:0},txt:'4 · Kontrolliert absetzen'}];
  const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{block3d:opts.pinch?'pinch':'crimp'},yaw:60,camH:0.06,
    fn(rig,t,F){
      const B=rig.bones,m=rig.m,s=rig.side; const fr=tl.at(t), v=fr.v; const L=rig.len.upper+rig.len.fore;
      resetPose(rig);
      const sd=s>0?'r':'l', xs=s>0?-1:1;  // rechte Hand
      const blockFloor=V(xs*0.30,0.13,0.10);
      // Hocke/Beugen
      const lean=(4+26*v.d)*D2R; rotW(B.pelvis,qAxis(X,lean)); // gerader Rücken, Vorlage aus der Hüfte
      const P=m.pelvis.clone().add(V(xs*0.03*v.d,-0.30*v.d,-0.10*v.d)); setWorldPos(B.pelvis,P);
      rotW(B.neck_01,qAxis(X,-lean*.4));
      rotW(B.spine_02,qAxis(V(0,0,1),-xs*0.12*v.d));
      for(const [sdd,sg] of SIDES){ const x2=sg*s; const ank=(sdd==='l'?m.ankleL:m.ankleR).clone(); ank.x=x2*0.15; twoBone(rig,'thigh_'+sdd,'calf_'+sdd,'foot_'+sdd,ank,V(x2*.3,0,1)); footFlat(rig,sdd); }
      // Greifhand
      const sh=B['upperarm_'+sd].getWorldPosition(V());
      const hang=sh.clone().add(V(xs*0.12,-L*0.97,0.04));
      const carried=hang; const grab=blockFloor.clone().add(V(0,0.07,0));
      const tgt=v.u>0? grab.clone().lerp(carried,ss(v.u)) : grab.clone().lerp(hang,1-v.d);
      twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt,V(xs*1,0,-.3));
      palmAlign(rig,sd,V(-xs,0,0));
      let gr=opts.pinch?'pinch':'half';
      if(opts.curl&&v.u>0.99&&v._hold!=null){ const c=0.5-0.5*Math.cos(v._hold*2.4); setFingers(rig,sd,mixGrip(gr,'open',c)); }
      else setFingers(rig,sd,mixGrip('relax',gr,v.g));
      // andere Hand locker / auf dem Oberschenkel
      const o=sd==='l'?'r':'l'; const sh2=B['upperarm_'+o].getWorldPosition(V());
      twoBone(rig,'upperarm_'+o,'lowerarm_'+o,'hand_'+o,sh2.clone().add(V(-xs*0.1,-L*0.9+0.12*v.d,0.10+0.2*v.d)),V(-xs,-.2,-.3)); setFingers(rig,o,'relax');
      // Block folgt der Hand, sobald gegriffen
      const st=F.st; if(st&&st.block){ const h=B['hand_'+sd].getWorldPosition(V()).add(B['middle_02_'+sd].getWorldPosition(V())).multiplyScalar(.5);
        const pos=v.g>0.5? h.clone().add(V(0,-0.075,0)) : blockFloor.clone();
        st.block.position.copy(pos); st.blockW.position.copy(pos.clone().add(V(0,-0.30,0))); st.chain.visible=true; between(st.chain,pos.clone().add(V(0,-0.06,0)),pos.clone().add(V(0,-0.30,0)));
        if(v.g<0.5){ st.blockW.position.copy(V(blockFloor.x,0.11,blockFloor.z+0.05)); st.chain.visible=false; st.block.position.copy(V(blockFloor.x,0.19,blockFloor.z+0.05)); } }
    }};
}

// ---------- 5) Unterarm / Finger mit Gewicht
function forearm(opts){
  // seated: true für Wrist Curls & Pronation
  const T=3.2; const lab=opts.labels;
  return {kind:'hand',T,label:t=>{const u=(t%T)/T; return u<.45?lab[0]:u<.55?lab[1]:lab[2];},props:{fore3d:opts.tool,seated:opts.seated},yaw:opts.seated?52:(opts.tool==='barbell'?32:20),camH:0.0,close:true,
    fn(rig,t,F){
      const B=rig.bones,m=rig.m,s=rig.side; const u=(t%T)/T; const c=u<.45?ease(u/.45):u<.55?1:1-ease((u-.55)/.45);
      resetPose(rig); const L=rig.len.upper+rig.len.fore;
      if(opts.seated){
        // sitzen auf einer Bank, Unterarme auf den Oberschenkeln
        const P=m.pelvis.clone().add(V(0,-0.45,-0.05)); rotW(B.pelvis,qAxis(X,.52)); setWorldPos(B.pelvis,P); // gerader Rücken, Vorlage aus der Hüfte
        rotW(B.neck_01,qAxis(X,-.10));
        for(const [sd,sg] of SIDES){ const xs=sg*s; twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,V(xs*0.16,m.ankleL.y,0.36),V(0,0,1)); footFlat(rig,sd); }
        for(const [sd,sg] of SIDES){ const xs=sg*s; const kn=B['calf_'+sd].getWorldPosition(V()); const hp=B['thigh_'+sd].getWorldPosition(V());
          const el=hp.clone().lerp(kn,0.38).add(V(0,0.10,0)); const wr=kn.clone().add(V(xs*0.0,0.09,0.06));
          const sh=B['upperarm_'+sd].getWorldPosition(V()); // Ellenbogen auf dem Oberschenkel
          twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,wr,el.clone().sub(sh));
          const fa=nrm(wr.clone().sub(B['lowerarm_'+sd].getWorldPosition(V())));
          if(opts.tool==='pro'){ const a=(c*2-1)*1.25; const pw=V(0,-1,0).applyAxisAngle(fa,a*xs); palmAlign(rig,sd,V(-xs,0,0).applyAxisAngle(fa,a*xs)); setFingers(rig,sd,'bar'); }
          else { palmAlign(rig,sd,V(0,1,0)); // Handrücken oben (Reverse)
            const lat=nrm(V(xs,0,0)); rotW(B['hand_'+sd],qAxis(nrm(fa.clone().cross(V(0,1,0))),-(c-0.35)*1.1)); setFingers(rig,sd,'bar'); }
        }
      } else {
        // stehend, Arme lang, Hantel/Band vor dem Körper
        for(const [sd,sg] of SIDES){ const xs=sg*s; footFlat(rig,sd); }
        for(const [sd,sg] of SIDES){ const xs=sg*s; const sh=B['upperarm_'+sd].getWorldPosition(V());
          if(opts.tool==='band'){ const tg=sh.clone().add(V(-xs*0.02,-0.16,0.30)); twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg,V(xs*.6,-1,0)); palmAlign(rig,sd,V(0,0,-1));
            const fa=nrm(tg.clone().sub(B['lowerarm_'+sd].getWorldPosition(V()))); const want=V(0,1,0); const cur=nrm(B['middle_01_'+sd].getWorldPosition(V()).sub(B['hand_'+sd].getWorldPosition(V()))); rotW(B['hand_'+sd],Q().setFromUnitVectors(cur,nrm(cur.clone().lerp(want,.5)))); setFingers(rig,sd,mixGrip('closed','spread',c)); }
          else { const tg=sh.clone().add(V(xs*0.02,-L*0.93,0.12)); twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg,V(xs,0,-1)); palmAlign(rig,sd,V(0,0,1));
            const fa=nrm(tg.clone().sub(B['lowerarm_'+sd].getWorldPosition(V())));
            rotW(B['hand_'+sd],qAxis(V(1,0,0),-(c-0.4)*0.7));
            setFingers(rig,sd,mixGrip('flat','bar',c)); }
        }
      }
      // Requisit
      const st=F.st; if(!st) return;
      const hc=sd=>B['hand_'+sd].getWorldPosition(V()).lerp(B['middle_02_'+sd].getWorldPosition(V()),.7);
      if(st.bb){ let cL=hc('l'), cR=hc('r');
        if(opts.tool==='barbell'){ const tipL=B['middle_03_l'].getWorldPosition(V()), tipR=B['middle_03_r'].getWorldPosition(V()); cL=cL.lerp(tipL,1-c); cR=cR.lerp(tipR,1-c); }
        st.bb.position.copy(cL.clone().add(cR).multiplyScalar(.5)); st.bb.quaternion.setFromUnitVectors(X,nrm(cL.sub(cR)).multiplyScalar(s)); }
      if(st.db){ ['l','r'].forEach((sd,i)=>{ const d=st.db[i]; const h=hc(sd); d.position.copy(h); const ax=nrm(B['index_01_'+sd].getWorldPosition(V()).sub(B['pinky_01_'+sd].getWorldPosition(V()))); d.quaternion.setFromUnitVectors(X,ax); }); }
      if(st.band){ ['l','r'].forEach((sd,i)=>{ const pts=FING.map(f=>B[f+'_03_'+sd].getWorldPosition(V())); const cc=mean_(pts); const r=Math.max(...pts.map(p=>p.distanceTo(cc)))+0.008;
        const bnd=st.band[i]; bnd.position.copy(cc); bnd.scale.setScalar(r/0.03); const n2=nrm(B['middle_03_'+sd].getWorldPosition(V()).sub(B['middle_01_'+sd].getWorldPosition(V()))); bnd.quaternion.setFromUnitVectors(Z,n2); }); }
    }};
}
const mean_=a=>a.reduce((x,p)=>x.add(p),V()).multiplyScalar(1/a.length);

// ---------- 6) Stange: Blockieren, Frenchies, Offset, einarmig, Scheibenwischer
function barVariant(opts){
  const K=opts.K; const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{bar3d:true,sling:opts.offset},yaw:opts.yaw||30,
    fn(rig,t,F){
      const B=rig.bones,m=rig.m,s=rig.side; const fr=tl.at(t), v=fr.v; const L=rig.len.upper+rig.len.fore;
      resetPose(rig);
      const one=opts.one; const ox=one?(one==='l'?1:-1)*s*0.12:0;
      const p=v.p; // 0 = gestreckt, 1 = Kinn über Stange
      const elbowAngle=v.p;
      const shY=BAR.y-L*0.975+p*(L*0.975-0.15);
      const lean=-(3+6*ss(p))*D2R;
      rig.base.quaternion.copy(qAxis(X,lean)); rig.base.updateMatrixWorld(true);
      placeShoulders(rig,V(one?ox*1.9:0,shY,BAR.z-0.06-0.06*ss(p)));
      if(one){ rig.base.quaternion.premultiply(qAxis(Y,(one==='l'?1:-1)*s*0.25)); rig.base.updateMatrixWorld(true); placeShoulders(rig,V(ox*1.9,shY,BAR.z-0.06-0.06*ss(p))); }
      for(const [sd] of SIDES){ rotW(B['thigh_'+sd],qAxis(X,-.14)); rotW(B['calf_'+sd],qAxis(X,.42)); }
      legsTogether(rig,.03); pointFeet(rig,.5);
      for(const [sd,sg] of SIDES){ const xs=sg*s; const sh=B['upperarm_'+sd].getWorldPosition(V());
        if(one&&one!==sd){
          if(opts.offset){ const tg=V(xs*0.22,shY+0.12+p*0.05,BAR.z-0.04); twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tg,V(xs,-.6,.3)); palmAlign(rig,sd,V(-xs,0,0)); setFingers(rig,sd,'bar'); F.st&&(F.st.slingH=B['hand_'+sd].getWorldPosition(V())); }
          else { twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,sh.clone().add(V(xs*0.10,-L*0.9,0.10)),V(xs,0,-.5)); setFingers(rig,sd,'relax'); }
          continue; }
        const tgt=V(one?ox:xs*0.31,BAR.y-0.01,BAR.z-0.035);
        seatHands(rig,[{sd,A:BAR,a:X,r:GRIP_R.bar,palm:V(0,-.25,1),pole:V(xs*1,-.2,.35),wrist:tgt}],true);
      }
      rotW(B.neck_01,qAxis(X,-.12*p));
      if(F.st&&F.st.sling){ const top=V(0.0,BAR.y,BAR.z); const h=F.st.slingH||top; between(F.st.sling,top,h.clone().add(V(0,0.05,0))); }
    }};
}
function wipers(){
  const K=[{d:.6,h:.5,v:{l:0,y:0},txt:'1 · Hängen, Schultern aktiv'},{d:1.1,h:.3,v:{l:1,y:0},txt:'2 · Beine gestreckt zur Stange'},
    {d:1.0,h:.2,v:{l:1,y:1},txt:'3 · Beine kontrolliert zur Seite'},{d:1.6,h:.2,v:{l:1,y:-1},txt:'4 · Auf die andere Seite pendeln'},{d:1.0,h:.2,v:{l:1,y:0},txt:'5 · Zur Mitte'},{d:1.1,h:.3,v:{l:0,y:0},txt:'6 · Langsam absenken'}];
  const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{bar3d:true},yaw:20,
    fn(rig,t,F){
      const B=rig.bones,m=rig.m,s=rig.side; const v=tl.at(t).v; const L=rig.len.upper+rig.len.fore;
      resetPose(rig);
      const lean=-(38*v.l)*D2R;
      rig.base.quaternion.copy(qAxis(Y,v.y*0.9).multiply(qAxis(X,lean))); rig.base.updateMatrixWorld(true);
      placeShoulders(rig,V(0,BAR.y-L*0.92,BAR.z-0.03));
      // Hüfte beugen: Beine Richtung Stange
      const up=V(0,1,0).applyQuaternion(rig.base.quaternion), fw=V(0,0,1).applyQuaternion(rig.base.quaternion);
      for(const [sd,sg] of SIDES){ const xs=sg*s; const hp=B['thigh_'+sd].getWorldPosition(V());
        const legDir=nrm(V(0,-1,0).lerp(nrm(V(0,1.0,0).add(fw.clone().multiplyScalar(0.25))),ss(v.l)).add(V(xs*0.02,0,0)));
        aim(B['thigh_'+sd],B['calf_'+sd],hp.clone().add(legDir.clone().multiplyScalar(rig.len.thigh)));
        const kn=B['calf_'+sd].getWorldPosition(V()); aim(B['calf_'+sd],B['foot_'+sd],kn.clone().add(legDir.clone().multiplyScalar(rig.len.shin)));
      }
      pointFeet(rig,.5);
      seatHands(rig,SIDES.map(([sd,sg])=>{ const xs=sg*s; return {sd,A:BAR,a:X,r:GRIP_R.bar,palm:V(0,-.25,1),pole:V(xs,-.2,.3),wrist:V(xs*0.31,BAR.y-0.01,BAR.z-0.035)}; }),true);
    }};
}

// ---------- Auswahl Klettern
function climbMotion(ex){
  const n=ex.name;
  const G=[[/Three Finger|Drag|Dreifinger/,'drag','Three Finger Drag (3 Finger, offen)'],[/Half Crimp|Minimum Edge/,'half','Halbe Leiste (Half Crimp)'],[/Open Hand|Abrahangs|Density.*Open/,'open','Offene Hand'],[/Full Crimp/,'full','Aufgestellt (Full Crimp)'],[/Sloper/,'sloper','Sloper, ganze Hand'],[/Pockets|Zweifinger/,'pocket','Zweifinger-Loch'],[/Henkel|Jug/,'jug','Henkel']];
  const g=G.find(x=>x[0].test(n))||[0,'half','Halbe Leiste'];
  const board=g[1]==='sloper'?'sloper':g[1]==='pocket'?'pocket':g[1]==='jug'?'jug':'edge';
  if(/Hangboard-Klimm/.test(n)) return hangboard({grip:'open',gname:'Offene Hand',pull:true,board:'jug'});
  if(/Repeaters/.test(n)) return hangboard({grip:g[1],gname:g[2],reps:true,on:3.5,off:1.5,onTxt:'7 s hängen',offTxt:'3 s entlasten',board});
  if(/Intermittent/.test(n)) return hangboard({grip:'half',gname:'Halbe Leiste',reps:true,on:5,off:2.5,onTxt:'10 s hängen',offTxt:'20 s Pause',board});
  if(/7\/53/.test(n)) return hangboard({grip:'half',gname:'Halbe Leiste',reps:true,on:5,off:3,onTxt:'7 s maximal hängen',offTxt:'53 s Pause',board});
  if(/Abrahangs/.test(n)) return hangboard({grip:'open',gname:'Offene Hand',abra:true,on:5,onTxt:'Füße am Boden, nur Teilgewicht – lange halten',board});
  if(/Max Hangs Einarmig/.test(n)) return hangboard({grip:'half',gname:'Halbe Leiste, einarmig',one:'r',on:5,onTxt:'Einarmig hängen, Schulter aktiv',board});
  if(/Max Hangs|Minimum Edge|Three Finger/.test(n)) return hangboard({grip:g[1],gname:g[2],on:5,onTxt:'10 s maximal hängen, Schultern aktiv',board});
  if(/Density/.test(n)) return hangboard({grip:g[1],gname:g[2],on:6,onTxt:'Lange hängen (20–40 s)',board});
  if(/Hängen am Henkel|Sloper|Zweifinger|Pockets/.test(n)) return hangboard({grip:g[1],gname:g[2],on:5,onTxt:'Hängen, Schultern aktiv',board});
  if(/Campus mit Füßen/.test(n)) return campus({feet:true,seq:[[2,1,'3 · Linke Hand eine Leiste höher'],[2,3,'4 · Rechte Hand weiter'],[4,3,'5 · Links weiter'],[4,5,'6 · Rechts weiter']],end:'7 · Kontrolliert absteigen'});
  if(/Campus Ladders/.test(n)) return campus({seq:[[2,1,'3 · Links dynamisch auf 2'],[2,3,'4 · Rechts auf 3'],[4,3,'5 · Links auf 4']]});
  if(/Campus Max/.test(n)) return campus({seq:[[3,1,'3 · Links weit auf 3'],[3,5,'4 · Rechts auf 5'],[7,5,'5 · Links auf 7']]});
  if(/Campus Bumps/.test(n)) return campus({seq:[[2,1,'3 · Links auf 2'],[3,1,'4 · Links weiter auf 3'],[4,1,'5 · Links auf 4'],[4,4,'6 · Rechts zuschnappen']]});
  if(/Campus Doubles/.test(n)) return campus({seq:[[2,2,'3 · Beide Hände gleichzeitig hoch'],[3,3,'4 · Und wieder'],[2,2,'5 · Beide zurück (Doppel-Absprung)']]});
  if(/ARC/.test(n)) return boulder({states:routeARC(),grip:'open',yaw:160});
  if(/Board-Klettern/.test(n)) return boulder({states:routeBoard(),angle:40,z0:0.95,grip:'half',board:true,yaw:120});
  if(/4x4/.test(n)) return boulder({states:routeLimit('nächster Boulder (4 × 4)'),grip:'open'});
  if(/Limit-Bouldern|Bouldern/.test(n)) return boulder({states:routeLimit(),grip:'half'});
  if(/Pinch Block/.test(n)) return blockLift({pinch:true,gname:'Zange'});
  if(/Crimp Block/.test(n)) return blockLift({gname:'Halbe Leiste'});
  if(/Finger Curls am Block/.test(n)) return blockLift({curl:true,gname:'Finger',hold:4});
  if(/Finger Curls \(Langhantel\)/.test(n)) return forearm({tool:'barbell',labels:['1 · Stange in die Fingerspitzen rollen','2 · Unten kurz halten','3 · Finger & Handgelenk einrollen']});
  if(/Reverse Wrist/.test(n)) return forearm({tool:'db',seated:true,labels:['1 · Handrücken heben','2 · Oben kurz halten','3 · Langsam senken']});
  if(/Pronation/.test(n)) return forearm({tool:'pro',seated:true,labels:['1 · Unterarm nach außen drehen','2 · Wendepunkt','3 · Nach innen drehen']});
  if(/Fingerstrecker/.test(n)) return forearm({tool:'band',labels:['1 · Finger gegen das Band spreizen','2 · Kurz halten','3 · Langsam schließen']});
  if(/Einarmiges Blockieren/.test(n)) return barVariant({one:'r',K:[{d:.6,h:.4,v:{p:0},txt:'1 · Einarmig hängen, andere Hand frei'},{d:1.1,h:3,v:{p:.55},txt:'2 · Auf 90° hochziehen & blockieren'},{d:1.2,h:.4,v:{p:0},txt:'3 · Kontrolliert ablassen'}]});
  if(/Blockieren 90/.test(n)) return barVariant({K:[{d:.6,h:.4,v:{p:0},txt:'1 · Hängen'},{d:1.0,h:3,v:{p:.55},txt:'2 · 90° Ellbogen – blockieren & halten'},{d:1.2,h:.4,v:{p:0},txt:'3 · Langsam ablassen'}]});
  if(/Frenchies/.test(n)) return barVariant({K:[{d:.6,h:.3,v:{p:0},txt:'1 · Hängen'},{d:1.0,h:1.6,v:{p:1},txt:'2 · Hoch & oben halten'},{d:.9,h:.2,v:{p:0},txt:'3 · Ablassen'},{d:1.0,h:.1,v:{p:1},txt:'4 · Hochziehen'},{d:.6,h:1.6,v:{p:.55},txt:'5 · Bei 90° halten'},{d:.7,h:.2,v:{p:0},txt:'6 · Ablassen'},{d:1.0,h:.1,v:{p:1},txt:'7 · Hochziehen'},{d:.8,h:1.6,v:{p:.25},txt:'8 · Bei 120° halten'},{d:.6,h:.2,v:{p:0},txt:'9 · Ablassen'}]});
  if(/Offset/.test(n)) return barVariant({one:'r',offset:true,K:[{d:.6,h:.4,v:{p:0},txt:'1 · Eine Hand an der Stange, eine tiefer an der Schlinge'},{d:1.1,h:.4,v:{p:1},txt:'2 · Vor allem mit dem oberen Arm hochziehen'},{d:1.4,h:.3,v:{p:0},txt:'3 · Kontrolliert ablassen'}]});
  if(/Einarmige Negativ/.test(n)) return barVariant({one:'r',K:[{d:.5,h:.6,v:{p:1},txt:'1 · Oben einarmig blockieren'},{d:3.0,h:.3,v:{p:0},txt:'2 · Langsam (3–5 s) ablassen'},{d:.8,h:.3,v:{p:1},txt:'3 · Mit Hilfe wieder nach oben'}]});
  if(/Scheibenwischer/.test(n)) return wipers();
  return null;
}

// ---------- Requisiten Klettern
function setupClimbProps(scene,F,M,rig){
  const p=M.props||{}; const st=F.st;
  if(p.hangboard3d){ const G=boardGeo(rig); const zf=G.z+0.035; const wood=0xC79A5E, dark=0x8C6239; const og=new THREE.Group(); scene.add(og); addOcc(F,og,V(0,0,zf),V(0,0,-1));
    const wall=new THREE.Mesh(new THREE.BoxGeometry(2.4,G.EY+0.6,0.05),propMat(0xD9DADD)); wall.position.set(0,(G.EY+0.6)/2,zf+0.16); wall.receiveShadow=true; og.add(wall);
    // Unterteil: Vorderkante bei zf, Oberkante = Leiste (22 mm tief)
    const lo=outlined(new THREE.BoxGeometry(0.66,0.11,0.12),wood,0.004); lo.position.set(0,G.EY-0.055,zf+0.06); og.add(lo);
    const hi=outlined(new THREE.BoxGeometry(0.66,0.10,0.10),wood,0.004); hi.position.set(0,G.EY+0.05,zf+0.022+0.05); og.add(hi);
    const lip=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.003,0.022),propMat(dark)); lip.position.set(0,G.EY+0.0015,zf+0.011); og.add(lip);
    for(const x of [-0.17,-0.12,0.12,0.17]){ const h=new THREE.Mesh(new THREE.CircleGeometry(0.021,18),propMat(0x5B3E22)); h.position.set(x,G.EY-0.062,zf+0.001); og.add(h); }
    for(const x of [-0.27,0.27]){ const sl=outlined(new THREE.SphereGeometry(0.09,20,12,0,Math.PI*2,0,Math.PI/2),wood,0.004); sl.scale.set(0.7,0.45,0.75); sl.position.set(x,G.EY+0.10,zf+0.07); og.add(sl); }
    const jug=outlined(new THREE.TorusGeometry(0.05,0.016,8,20,Math.PI),wood,0.004); jug.position.set(0,G.EY+0.10,zf+0.03); og.add(jug);
  }
  if(p.campus3d){ const og=new THREE.Group(); scene.add(og); addOcc(F,og,cbPt(0,1.5),cbN.clone());
    const th=CB.th; const panel=new THREE.Mesh(new THREE.BoxGeometry(1.1,4.2,0.05),propMat(0xC9A06E)); panel.receiveShadow=true;
    const c=cbPt(0,2.1).add(cbN.clone().multiplyScalar(-0.03)); panel.position.copy(c); panel.rotation.x=-th; og.add(panel);
    for(let i=1;i<=9;i++){ const r=outlined(new THREE.BoxGeometry(0.62,0.025,0.035),0x8C6239,0.003); r.position.copy(cbPt(0,rungS(i)).add(cbN.clone().multiplyScalar(0.012))); r.rotation.x=-th; og.add(r);
      const lbl=new THREE.Mesh(new THREE.CircleGeometry(0.018,14),propMat(0x2C2D33)); lbl.position.copy(cbPt(-0.40,rungS(i)).add(cbN.clone().multiplyScalar(0.005))); lbl.rotation.x=-th+Math.PI; og.add(lbl); }
    if(p.feet) for(const x of [-0.14,0.14]){ const f=outlined(new THREE.BoxGeometry(0.10,0.05,0.06),0x3F7FE0,0.003); f.position.copy(cbPt(x,0.42).add(cbN.clone().multiplyScalar(0.03))); f.rotation.x=-th; og.add(f); }
    const mat=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.12,1.6),propMat(0x3A3D44)); mat.position.set(0,0.06,-0.25); mat.receiveShadow=true; scene.add(mat);
  }
  if(p.wall3d){ const w=p.wall3d; const W=wallFns(w.th,w.z0);
    const panel=new THREE.Mesh(new THREE.BoxGeometry(2.6,4.0,0.06),propMat(w.board?0x3A3D44:0xCFD2D8)); panel.receiveShadow=true; panel.position.copy(W.pt(0,2.0).add(W.n.clone().multiplyScalar(-0.035))); panel.rotation.x=-w.th; scene.add(panel);
    if(w.board){ for(let i=0;i<11;i++) for(let j=0;j<9;j++){ const d=new THREE.Mesh(new THREE.CircleGeometry(0.012,8),propMat(0x55585F)); d.position.copy(W.pt(-1.1+i*0.22,0.3+j*0.4).add(W.n.clone().multiplyScalar(0.002))); d.rotation.x=-w.th+Math.PI; scene.add(d);} }
    const cols=[0xE07A3F,0x3F7FE0,0xE0B33F,0x47A36B,0xB14FD6,0xD9475A];
    const seen=new Set();
    w.holds.forEach((h,i)=>{ const key=h.p.join(','); if(seen.has(key)) return; seen.add(key); const isF=h.k[1]==='f';
      const m=outlined(new THREE.SphereGeometry(isF?0.04:0.055,12,8),w.board?(isF?0xE0B33F:0x3F7FE0):cols[seen.size%cols.length],0.004); m.scale.set(1.3,0.75,0.55);
      m.position.copy(W.pt(-rig.side*h.p[0],h.p[1]).add(W.n.clone().multiplyScalar(0.02))); m.rotation.x=-w.th; scene.add(m);
      if(w.board){ const ring=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.008,6,24),new THREE.MeshBasicMaterial({color:isF?0xF2C94C:0x4FA3FF})); ring.position.copy(W.pt(-rig.side*h.p[0],h.p[1]).add(W.n.clone().multiplyScalar(0.01))); ring.rotation.x=-w.th; scene.add(ring); } });
    const mat=new THREE.Mesh(new THREE.BoxGeometry(3,0.2,1.8),propMat(0x3A3D44)); mat.position.set(0,0.1,w.z0-1.1); mat.receiveShadow=true; scene.add(mat);
  }
  if(p.block3d){ st.block=outlined(new THREE.BoxGeometry(p.block3d==='pinch'?0.05:0.12,0.10,p.block3d==='pinch'?0.12:0.05),0xC79A5E,0.004);
    st.blockW=outlined(new THREE.CylinderGeometry(0.13,0.13,0.04,24),0x2A2C31,0.004); st.blockW.rotation.x=Math.PI/2; st.chain=outlined(new THREE.CylinderGeometry(0.005,0.005,1,6),0x8A8D93,0.002); scene.add(st.block,st.blockW,st.chain); }
  if(p.fore3d){ const t=p.fore3d;
    if(t==='barbell'){ st.bb=barbellMesh(); st.bb.scale.set(0.55,0.55,0.55); scene.add(st.bb); }
    if(t==='db'||t==='pro'){ st.db=[dumbbellMesh(),dumbbellMesh()]; st.db.forEach(d=>d.scale.setScalar(0.75)); scene.add(...st.db); }
    if(t==='band'){ st.band=[0,1].map(()=>{ const m=new THREE.Mesh(new THREE.TorusGeometry(0.03,0.004,6,24),new THREE.MeshBasicMaterial({color:0xD9475A})); scene.add(m); return m; }); }
    if(p.seated){ const bench=outlined(new THREE.BoxGeometry(0.45,0.42,0.9),0x3A3D44,0.004); bench.position.set(0,0.21,-0.12); scene.add(bench); }
  }
  if(p.bar3d){ const g=new THREE.Group();
    const bar=outlined(new THREE.CylinderGeometry(0.017,0.017,1.5,16),0x8A8D93,0.005); bar.rotation.z=Math.PI/2; bar.position.copy(BAR); g.add(bar);
    for(const s of [-1,1]){ const post=outlined(new THREE.CylinderGeometry(0.03,0.03,BAR.y+0.05,12),0x4A4C52,0.005); post.position.set(s*0.75,(BAR.y+0.05)/2,BAR.z); g.add(post); }
    scene.add(g);
    if(p.sling){ st.sling=outlined(new THREE.CylinderGeometry(0.012,0.012,1,8),0xE07A3F,0.003); scene.add(st.sling); }
  }
}

// ---------- Planche-Familie (handgemacht)
// Zustände: lean = Schultern vor den Handgelenken (m), pa = Neigung Kopf-Richtung über der Waagrechten (rad),
// round = Rundrücken, legs = 'plank'|'step'|'tuck'|'adv'|'strad'|'one'|'full', b = Ellbogenbeugung (Liegestütz)
const PL_LEGS={ // Richtungen im Körperrahmen: f = vorwärts (Kopf), d = nach unten (zum Boden), s = seitlich
  tuck:{th:[0.85,0.53,0], sh:[-0.98,-0.12,0]},
  adv:{th:[-0.86,0.51,0], sh:[-1,-0.10,0]},
  strad:{th:[-1,0.02,0.62], sh:[-1,0.02,0.62]},
  full:{th:[-1,0.02,0], sh:[-1,0.02,0]},
};
function planche(seqNames,labels,opts={}){
  const LEAN={plPush:0,plLean:0.15,plTuckLow:0.12,plTuck:0.12,plAdv:0.15,plStrad:0.19,plOne:0.19,planche:0.22,pushTop:0,pushDown:0};
  const LEG={plPush:'plank',plLean:'plank',plTuckLow:'step',plTuck:'tuck',plAdv:'adv',plStrad:'strad',plOne:'one',planche:'full',pushTop:'plank',pushDown:'plank'};
  const ROUND={plTuck:0,plAdv:0.02,plTuckLow:0.03,planche:0.06,plStrad:0.06,plOne:0.06};
  const PA={plTuck:0.03,plAdv:0.03,plStrad:0.0,plOne:-0.01,planche:0.0,plTuckLow:0.02};
  const DUR=[[.7,.6],[.9,.5],[.7,.3],[.8,2.3],[.7,.2],[.8,.3]];
  const K=seqNames.map((n,i)=>({d:(opts.dur&&opts.dur[i]?opts.dur[i][0]:(DUR[i]||[.8,.5])[0]),h:(opts.dur&&opts.dur[i]?opts.dur[i][1]:(DUR[i]||[.8,.5])[1]),v:{lean:LEAN[n]??0.12,round:ROUND[n]||0,pa:PA[n]??null,b:(opts.bend&&opts.bend[i])||0,leg:LEG[n]||'plank'},txt:labels[i]||''}));
  // Beinzustände sind nicht interpolierbar -> Fußziele werden gemischt
  const tl=timeline(K.map(k=>({...k,v:{lean:k.v.lean,round:k.v.round,b:k.v.b}})));
  const T=tl.T;
  function stateAt(t){ t%=T; let acc=0; for(let i=0;i<K.length;i++){ const k=K[i], pv=K[(i-1+K.length)%K.length]; if(t<acc+k.d) return {A:pv,B:k,e:ease((t-acc)/k.d)}; acc+=k.d; if(t<acc+k.h) return {A:k,B:k,e:0,hold:t-acc}; acc+=k.h; } return {A:K[0],B:K[0],e:0}; }
  return {kind:'hand',T,tl,label:t=>tl.at(t).txt,props:{},yaw:62,camH:0.06,
    fn(rig,t,F){
      const B=rig.bones,s=rig.side; const L=rig.len.upper+rig.len.fore; const st=stateAt(t);
      const lv=k=>st.A.v[k]+(st.B.v[k]-st.A.v[k])*st.e;
      const lean=lv('lean'), round=lv('round'), b=lv('b');
      resetPose(rig);
      const wristY=0.058, hw=Math.abs(rig.m.shL.x)*1.05;
      // Schulterhöhe: gestreckte Arme, Ellbogenbeugung senkt
      const Sy=wristY+Math.sqrt(Math.max(0.01,(L*0.985)**2-lean*lean))-b*0.26;
      const S=V(0,Sy,lean);
      // Rumpfneigung: im Stütz bestimmt durch Füße am Boden, im Planche nahezu waagrecht
      const paFor=k=>{ if(k.v.pa!=null) return k.v.pa; const len=1.40; return Math.asin(Math.min(0.9,(Sy-0.07)/len)); };
      const pa=paFor(st.A)+(paFor(st.B)-paFor(st.A))*st.e + (st.hold!=null?Math.sin(st.hold*2.4)*0.008:0);
      const up=V(0,Math.sin(pa),Math.cos(pa)); // Kopf-Richtung
      const rb=restBasis(rig);
      rig.base.quaternion.copy(basisQ(up,V(0,-1,0)).multiply(rb.q.clone().invert())); rig.base.updateMatrixWorld(true);
      // Rundrücken / Schultern protrahiert: gekoppelte Wirbelsäulenkette, Kopf neutral in Verlängerung
      const lat=nrm(V(1,0,0).applyQuaternion(rig.base.quaternion));
      spineCurve(rig,round*0.9,-round*0.5); { const hk=Math.max(0,Math.min(1,(lean-0.05)/0.07)); pelvicTilt(rig,HOLLOW.tilt*hk); setBackFill(rig,HOLLOW.fill*hk); } alignLine(rig,up); // Hollow erst, wenn die Füße abheben bzw. im Lean // Rundung ändert die Rumpflinie (Becken→Schulter) nicht
      placeShoulders(rig,S);
      // Arme: Hände fest unter/hinter den Schultern
      for(const [sd,sg] of SIDES){ const xs=sg*s; const tgt=V(xs*hw,wristY,0);
        twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt,V(xs*0.25,0.2,-1));
        const f=nrm(V(xs*0.45,0,1)); setWorldQ(B['hand_'+sd],Q().setFromUnitVectors(V(xs,0,0),f).multiply(rig.handRestQ[sd])); setFingers(rig,sd,'flat'); }
      // Beine: Fußziele je Zustand, gemischt
      const fw=nrm(V(0,0,1).applyQuaternion(rig.base.quaternion).setY(0)).length()?nrm(V(up.x,0,up.z)):V(0,0,1);
      const footFor=(k,sd,xs)=>{ const hip=B['thigh_'+sd].getWorldPosition(V()); const leg=k.v.leg; const Lt=rig.len.thigh, Ls=rig.len.shin;
        if(leg==='plank'){ const dir=up.clone().negate(); return hip.clone().add(dir.multiplyScalar(Lt+Ls)); }
        if(leg==='step'){ return V(xs*0.13,0.08,0.0+lean-0.42); }
        const fr=bodyFrame(rig); const stg=legStage(leg==='strad'?'strad':leg,sd,PL_STAGE); const {th,sh}=stageDirs(fr,stg,xs,1);
        return hip.clone().add(th.multiplyScalar(Lt)).add(sh.multiplyScalar(Ls)); };
      for(const [sd,sg] of SIDES){ const xs=sg*s; const fa=footFor(st.A,sd,xs), fb=footFor(st.B,sd,xs); const f=fa.lerp(fb,st.e);
        const tuckish=k=>['tuck','adv','step'].includes(k.v.leg)||(k.v.leg==='one'&&sd!=='l');
        const pole=(tuckish(st.e<.5?st.A:st.B))? fw.clone().add(V(xs*0.3,-0.6,0)) : V(xs*0.2,-1,0);
        twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,f,pole);
        limitHipFlex(rig,sd,PL_STAGE.tuck.h+4); // auch im Übergang Luft zwischen Oberschenkel und Bauch
        // Füße: am Boden auf den Zehen, in der Luft gestreckt
        const ank=B['foot_'+sd].getWorldPosition(V()), kn=B['calf_'+sd].getWorldPosition(V()); const shin=nrm(ank.clone().sub(kn)); const bl=B['ball_'+sd].getWorldPosition(V()); const fl=bl.distanceTo(ank);
        if(ank.y<0.12) aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(V(0,-1,0).lerp(shin,0.2).normalize().multiplyScalar(fl)));
        else aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(shin.multiplyScalar(fl)));
      }
      // nichts unter dem Boden (Ellbogenbeugung)
      rotW(B.neck_01,qAxis(lat,0));
    }};
}

// ---------- Handstand (handgemacht)
// a = Neigung des Rumpfs aus der Senkrechten (0 = Handstand, ~0.65 = Pike), legs je Bein: 'floor' | 'up'
// ---------- Pike-Liegestütz-Familie (Boden, Füße erhöht, halber Handstand gestreckt/gehockt)
// Umgekehrtes V: Hände flach, Hüfte hoch, Beine gestreckt (bzw. Knie auf der Box); Kopf senkt sich vor die Hände, Ellenbogen nach hinten
function pikePush(labels,mode){
  const CFG={floor:{a0:52,a1:60,box:0},elev:{a0:68,a1:76,box:0.45},half:{a0:84,a1:88,box:'hip'},halfTuck:{a0:82,a1:86,box:'knee'}}[mode];
  const K=[{d:.6,h:.5,v:{p:0},txt:labels[0]||'1 · Hüfte hoch, Arme gestreckt'},{d:1.3,h:.25,v:{p:1},txt:labels[1]||'2 · Kopf vor die Hände senken'},{d:1.0,h:.35,v:{p:0},txt:labels[2]||'3 · Hochdrücken'}];
  const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{},yaw:70,camH:0.05,
    fn(rig,t,F){
      const B=rig.bones,s=rig.side; const L=rig.len.upper+rig.len.fore; const p=ss(tl.at(t).v.p);
      resetPose(rig);
      const wristY=0.058, hw=Math.abs(rig.m.shL.x)*1.05;
      const Lt=Math.abs(rig.m.shL.y-rig.m.pelvis.y)*1.02;
      const al=(CFG.a0+(CFG.a1-CFG.a0)*p)*D2R;
      const S=V(0,lerp(wristY+L*0.965,wristY+0.30,p),lerp(-0.05,0.11,p));
      const up=V(0,-Math.sin(al),Math.cos(al)), chest=V(0,-Math.cos(al),-Math.sin(al));
      const rb=restBasis(rig); rig.base.quaternion.copy(basisQ(up,chest).multiply(rb.q.clone().invert())); rig.base.updateMatrixWorld(true);
      rotW(B.neck_01,qAxis(nrm(V(1,0,0).applyQuaternion(rig.base.quaternion)),0)); placeShoulders(rig,S);
      // Arme: Hände flach unter den Schultern, Finger nach vorne leicht außen, Ellenbogen nach hinten
      for(const [sd,sg] of SIDES){ const xs=sg*s;
        twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,V(xs*hw,wristY,0),V(xs*0.45,0.1,-1));
        const f=nrm(V(xs*0.35,0,1)); setWorldQ(B['hand_'+sd],Q().setFromUnitVectors(V(xs,0,0),f).multiply(rig.handRestQ[sd])); setFingers(rig,sd,'spread'); }
      // Box (einmalig, bezogen auf die obere Stellung)
      const H=B.thigh_l.getWorldPosition(V()).add(B.thigh_r.getWorldPosition(V())).multiplyScalar(.5);
      if(CFG.box&&!F.st.boxDim){ const Lleg=rig.len.thigh+rig.len.shin; const hTop=wristY+L*0.965+Lt*Math.sin(CFG.a0*D2R);
        const top=CFG.box==='hip'?hTop-0.06:CFG.box==='knee'?hTop-rig.len.thigh*0.92-0.05:CFG.box; const zHip=-0.05-Lt*Math.cos(CFG.a0*D2R);
        const zc=CFG.box==='knee'?zHip-0.10-0.24:CFG.box==='hip'?zHip-Lleg*0.85:zHip-Math.sqrt(Math.max(0.01,(Lleg*0.98)**2-(hTop-top-0.09)**2));
        F.st.boxDim={top,zc};
        if(F.scene){ const bx=outlined(new THREE.BoxGeometry(0.5,top,0.45),0x6C6F75,0.005); bx.position.set(0,top/2,zc); F.scene.add(bx); } }
      const fy=(CFG.box?F.st.boxDim.top:0)+0.09;
      for(const [sd,sg] of SIDES){ const xs=sg*s; const hp=B['thigh_'+sd].getWorldPosition(V());
        if(CFG.box==='knee'){ // Knie auf der Box, Unterschenkel liegen auf
          const kz=F.st.boxDim.zc+0.20, ky=F.st.boxDim.top+0.055; /* Knie fast senkrecht unter der Hüfte */ const kn=V(xs*0.11,ky,kz);
          twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,V(xs*0.11,ky+0.02,kz-rig.len.shin*0.98),V(xs*0.2,-1,0.3));
          // Oberschenkel genau aufs Knie zielen
          aim(B['thigh_'+sd],B['calf_'+sd],hp.clone().add(nrm(kn.clone().sub(hp)).multiplyScalar(rig.len.thigh)));
          const k2=B['calf_'+sd].getWorldPosition(V()); aim(B['calf_'+sd],B['foot_'+sd],k2.clone().add(V(0,0.02,-1).normalize().multiplyScalar(rig.len.shin)));
        } else { const Lleg=(rig.len.thigh+rig.len.shin)*0.985; const dy=hp.y-fy; const d=Math.sqrt(Math.max(0.0004,Lleg*Lleg-dy*dy));
          twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,V(xs*0.10,fy,hp.z-d),V(xs*0.1,0.2,1)); }
        const ank=B['foot_'+sd].getWorldPosition(V()); aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(V(0,-0.75,-0.65).normalize().multiplyScalar(0.12))); }
      rotW(B.neck_01,qAxis(nrm(V(1,0,0).applyQuaternion(rig.base.quaternion)),-0.15*p));
    }};
}
function handstand(labels,opts={}){
  const K=[
    {d:.7,h:.8,v:{a:0.62,sz:-0.05,L:'floor',R:'floor'},txt:labels[0]||'1 · Hände schulterbreit, Hüfte hoch'},
    {d:.75,h:.15,v:{a:0.20,sz:-0.02,L:'floor',R:'up'},txt:labels[1]||'2 · Ein Bein hochschwingen'},
    {d:.6,h:3.2,v:{a:0.0,sz:0.0,L:'up',R:'up'},txt:labels[1]||'2 · Linie halten: Hände–Schultern–Hüfte–Füße'},
    {d:.7,h:.15,v:{a:0.22,sz:-0.02,L:'up',R:'floor'},txt:labels[2]||'3 · Ein Bein kontrolliert absetzen'},
    {d:.7,h:.3,v:{a:0.62,sz:-0.05,L:'floor',R:'floor'},txt:labels[2]||'3 · Zurück in die Ausgangsposition'},
  ];
  const tl=timeline(K.map(k=>({...k,v:{a:k.v.a,sz:k.v.sz}})));
  const T=tl.T;
  function stateAt(t){ t%=T; let acc=0; for(let i=0;i<K.length;i++){ const k=K[i], pv=K[(i-1+K.length)%K.length]; if(t<acc+k.d) return {A:pv,B:k,e:ease((t-acc)/k.d)}; acc+=k.d; if(t<acc+k.h) return {A:k,B:k,e:0,hold:t-acc}; acc+=k.h; } return {A:K[0],B:K[0],e:0}; }
  return {kind:'hand',T,tl,label:t=>tl.at(t).txt,props:{},yaw:70,camH:0.04,
    fn(rig,t,F){
      const B=rig.bones,s=rig.side; const L=rig.len.upper+rig.len.fore; const st=stateAt(t);
      const lv=k=>st.A.v[k]+(st.B.v[k]-st.A.v[k])*st.e;
      resetPose(rig);
      const wob=st.hold!=null&&st.A.v.a===0?Math.sin(st.hold*1.7)*0.012+Math.sin(st.hold*4.1)*0.004:0; // Mikro-Balance
      const a=lv('a')+wob;
      const wristY=0.058, hw=Math.abs(rig.m.shL.x)*1.02;
      const S=V(0,wristY+L*0.99*Math.cos(lv('sz')*1.5),lv('sz')+wob*0.25);
      const up=V(0,-Math.cos(a),Math.sin(a)), chest=V(0,-Math.sin(a),-Math.cos(a));
      const rb=restBasis(rig);
      rig.base.quaternion.copy(basisQ(up,chest).multiply(rb.q.clone().invert())); rig.base.updateMatrixWorld(true);
      // Schultern voll geöffnet (Arme in Verlängerung des Rumpfs), Kopf neutral zwischen den Armen
      const lat=nrm(V(1,0,0).applyQuaternion(rig.base.quaternion));
      rotW(B.clavicle_l,qAxis(V(0,0,1).applyQuaternion(rig.base.quaternion),0.10*rig.side)); rotW(B.clavicle_r,qAxis(V(0,0,1).applyQuaternion(rig.base.quaternion),-0.10*rig.side));
      placeShoulders(rig,S);
      const h0=B.Head.getWorldPosition(V()).z; rotW(B.neck_01,qAxis(lat,0.22)); if(B.Head.getWorldPosition(V()).z<h0){ rotW(B.neck_01,qAxis(lat,-0.44)); }
      for(const [sd,sg] of SIDES){ const xs=sg*s; const tgt=V(xs*hw,wristY,0);
        twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,tgt,V(xs,0,-0.3));
        const f=nrm(V(xs*0.22,0,1)); setWorldQ(B['hand_'+sd],Q().setFromUnitVectors(V(xs,0,0),f).multiply(rig.handRestQ[sd]));
        setFingers(rig,sd,mixGrip('flat','spread',0.6)); }
      // Beine
      const legDir=up.clone().negate();
      const footFor=(k,sd,xs)=>{ const hip=B['thigh_'+sd].getWorldPosition(V()); const m=k.v[sd==='l'?'L':'R'];
        if(m==='floor') return V(xs*0.12,0.075,-0.66);
        let d=legDir.clone(); if(opts.strad&&k.v.a===0){ d.applyAxisAngle(nrm(chest),0.6*(xs>0?1:-1)); if(d.x*xs<0) d=legDir.clone().applyAxisAngle(nrm(chest),-0.6*(xs>0?1:-1)); }
        else d.add(V(-xs*0.02,0,0)).normalize();
        return hip.clone().add(d.multiplyScalar((rig.len.thigh+rig.len.shin)*0.995)); };
      for(const [sd,sg] of SIDES){ const xs=sg*s; const fa=footFor(st.A,sd,xs), fb=footFor(st.B,sd,xs);
        // Schwungbein beschreibt einen Bogen statt einer Geraden
        let f=fa.clone().lerp(fb,st.e); if(st.A.v[sd==='l'?'L':'R']!==st.B.v[sd==='l'?'L':'R']) f.add(V(0,0,-0.35*Math.sin(Math.PI*st.e)));
        twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,f,chest.clone());
        const ank=B['foot_'+sd].getWorldPosition(V()), kn=B['calf_'+sd].getWorldPosition(V()); const shin=nrm(ank.clone().sub(kn)); const bl=B['ball_'+sd].getWorldPosition(V()); const fl=bl.distanceTo(ank);
        if(ank.y<0.12) aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(V(0,-0.55,1).normalize().multiplyScalar(fl)));
        else aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(shin.multiplyScalar(fl)));
      }
    }};
}


// ---------- Gewichtsgürtel mit Kette: Pendel mit fester Kettenlänge (Verlet), Kollision mit den Oberschenkeln
function beltSetup(scene,F){
  const belt=outlined(new THREE.TorusGeometry(0.165,0.022,8,40),0x2C2D33,0.004);
  const plate=new THREE.Group();
  const disc=outlined(new THREE.CylinderGeometry(0.115,0.115,0.032,40),0x34363C,0.005); disc.rotation.x=Math.PI/2; plate.add(disc);
  const hub=outlined(new THREE.CylinderGeometry(0.035,0.035,0.036,20),0xB7BAC0,0.003); hub.rotation.x=Math.PI/2; plate.add(hub);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(0.098,0.006,6,40),propMat(0x55585F)); rim.position.z=0.017; plate.add(rim);
  const cg=new THREE.CylinderGeometry(0.006,0.006,1,6); const c1=outlined(cg,0x6C6F75,0.003), c2=outlined(cg,0x6C6F75,0.003);
  scene.add(belt,plate,c1,c2); F.bp={belt,plate,c1,c2,t:-1};
}
function capsulePush(p,a,b,r){ const ab=b.clone().sub(a); const tt=THREE.MathUtils.clamp(p.clone().sub(a).dot(ab)/ab.lengthSq(),0,1); const c=a.clone().add(ab.multiplyScalar(tt)); const d=p.clone().sub(c); const L=d.length(); if(L<r&&L>1e-6) p.add(d.multiplyScalar((r-L)/L)); }
function beltStep(F,rig,t){
  const S=F.bp; if(!S) return; const B=rig.bones;
  const P=B.pelvis.getWorldPosition(V()); const sp=B.spine_02.getWorldPosition(V());
  const up=nrm(sp.clone().sub(P));   const body=nrm(V(0,0,1).applyQuaternion(rig.base.quaternion)); const lat=nrm(up.clone().cross(body));
  const c=P.clone().add(up.clone().multiplyScalar(0.05));
  S.belt.position.copy(c); S.belt.quaternion.setFromUnitVectors(V(0,0,1),up); S.belt.scale.set(1,0.8,1);
  const front=nrm(body.clone().sub(up.clone().multiplyScalar(body.dot(up))));
  const aL=c.clone().add(front.clone().multiplyScalar(0.12)).add(lat.clone().multiplyScalar(0.10)).add(up.clone().multiplyScalar(-0.02));
  const aR=c.clone().add(front.clone().multiplyScalar(0.12)).add(lat.clone().multiplyScalar(-0.10)).add(up.clone().multiplyScalar(-0.02));
  const A=aL.clone().add(aR).multiplyScalar(.5); const Lc=0.36;
  const thighs=[['thigh_l','calf_l'],['thigh_r','calf_r']].map(([h,k])=>[B[h].getWorldPosition(V()),B[k].getWorldPosition(V())]);
  // Ruhige Pendel-Dynamik: Kettenrichtung folgt kritisch gedämpft dem Lot (bzw. dem Lot neben den Oberschenkeln).
  // Die Beschleunigung des Aufhängepunkts wirkt nur abgeschwächt (Faktor PEND.kick) → leichtes Nachschwingen, kein Springen.
  const PEND={w:5.5, kick:0.25, maxV:1.2};
  // Ziel = Lot; liegt das Lot in den Oberschenkeln, der kleinste freie Winkel in der Körper-Längsebene.
  // Bevorzugt die Seite, auf der die Scheibe gerade hängt (Hysterese) → kein Hin- und Herspringen.
  const free=dd=>{ const p=A.clone().add(dd.clone().multiplyScalar(Lc)); for(const [a,b] of thighs){ const pp=p.clone(); capsulePush(pp,a,b,0.15); if(pp.distanceTo(p)>1e-4) return false; } return true; };
  const goal=()=>{ const down=V(0,-1,0); const cur=S.d?Math.atan2(S.d.dot(front),-S.d.y):0; let best=null,bc=Infinity;
    for(let deg=-80;deg<=80;deg+=4){ const th=deg*D2R; const dd=nrm(down.clone().multiplyScalar(Math.cos(th)).add(front.clone().multiplyScalar(Math.sin(th)))); if(!free(dd)) continue;
      const cost=Math.abs(th)+0.35*Math.abs(th-cur); if(cost<bc){bc=cost;best=dd;} }
    return best||down; };
  let aA=V(); // Beschleunigung des Aufhängepunkts (pro Bild einmal bestimmt, begrenzt)
  const sim=(h,G)=>{
    const acc=G.clone().sub(S.d).multiplyScalar(PEND.w*PEND.w).sub(S.v.clone().multiplyScalar(2*PEND.w)).add(aA.clone().multiplyScalar(-PEND.kick/Lc));
    S.v.add(acc.multiplyScalar(h)); S.v.sub(S.d.clone().multiplyScalar(S.v.dot(S.d))); if(S.v.length()>PEND.maxV) S.v.setLength(PEND.maxV);
    S.d.add(S.v.clone().multiplyScalar(h)).normalize(); };
  if(S.t<0||Math.abs(t-S.t)>0.25||!S.d){ S.d=null; S.d=goal(); S.v=V(); S.vA=null; S.pA=A.clone(); S.t=t; }
  const dt=Math.min(0.05,Math.max(0,t-S.t)); S.t=t;
  if(dt>0){ const vA=A.clone().sub(S.pA).multiplyScalar(1/dt); aA=S.vA?vA.clone().sub(S.vA).multiplyScalar(1/dt):V(); if(aA.length()>12) aA.setLength(12);
    aA.sub(S.d.clone().multiplyScalar(aA.dot(S.d))); // nur der Anteil quer zur Kette lenkt aus
    const G0=goal(); const n=Math.max(1,Math.round(dt*240)); for(let i=0;i<n;i++) sim(dt/n,G0); S.vA=vA; S.pA=A.clone(); }
  S.p=A.clone().add(S.d.clone().multiplyScalar(Lc)); for(const [a,b] of thighs) capsulePush(S.p,a,b,0.15);
  // Scheibe: Loch oben an der Kette, Scheibe hängt darunter, Fläche nach vorne
  const hole=S.p.clone(); const dn=nrm(hole.clone().sub(A));
  S.plate.position.copy(hole.clone().add(dn.clone().multiplyScalar(0.10)));
  const m=new THREE.Matrix4(); const zf=nrm(front.clone().sub(dn.clone().multiplyScalar(front.dot(dn)))); const xr=nrm(dn.clone().negate().cross(zf));
  m.makeBasis(xr,dn.clone().negate(),zf); S.plate.quaternion.setFromRotationMatrix(m);
  between(S.c1,aL,hole); between(S.c2,aR,hole);
}

// ---------- Dips am Barren (mit Gürtel)
const PB={y:1.22,x:0.27};
function dips(labels,opts={}){
  const K=[{d:.6,h:.6,v:{p:0},txt:labels[0]||'1 · Stütz, Arme gestreckt'},{d:1.4,h:.25,v:{p:1},txt:labels[1]||'2 · Tief absenken'},{d:1.0,h:.2,v:{p:0},txt:labels[2]||'3 · Hochdrücken'}];
  const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{pbars:true,belt:opts.weight},yaw:62,camH:0.04,
    fn(rig,t,F){
      const B=rig.bones,s=rig.side,L=rig.len.upper+rig.len.fore; const v=tl.at(t).v; const p=v.p;
      resetPose(rig);
      const wristY=PB.y+0.035;
      const lean=(6+22*ss(p))*D2R;
      const up=V(0,Math.cos(lean),Math.sin(lean)), chest=V(0,-Math.sin(lean),Math.cos(lean));
      const rb=restBasis(rig); rig.base.quaternion.copy(basisQ(up,chest).multiply(rb.q.clone().invert())); rig.base.updateMatrixWorld(true);
      const dep=0.08*(1-p); rotW(B.clavicle_l,qAxis(chest,dep*rig.side)); rotW(B.clavicle_r,qAxis(chest,-dep*rig.side)); // Schultern tief (gestützt)
      const Sy=lerp(wristY+L*0.975,wristY+rig.len.fore*0.92,ss(p));
      placeShoulders(rig,V(0,Sy,lerp(-0.01,0.07,ss(p))));
      // Neutralgriff: Daumen vorne, Holm im Handballen, Handgelenk leicht gestreckt
      seatHands(rig,SIDES.map(([sd,sg])=>{ const xs=sg*s; return {sd,A:V(xs*PB.x,PB.y,0),a:Z,r:GRIP_R.pbar,palm:V(-xs*0.5,-1,0),pole:V(xs*0.25,0,-1),wrist:V(xs*PB.x,wristY,0.0),ext:0.55}; }),true);
      // Beine: Knie gebeugt, Füße hinten gekreuzt
      for(const [sd,sg] of SIDES){ const xs=sg*s; const hp=B['thigh_'+sd].getWorldPosition(V());
        const th=nrm(up.clone().negate().add(chest.clone().multiplyScalar(0.28)).add(V(-xs*0.04,0,0)));
        const sh=nrm(up.clone().negate().add(chest.clone().multiplyScalar(-1.05)).add(V(-xs*0.18,0,0)));
        aim(B['thigh_'+sd],B['calf_'+sd],hp.clone().add(th.multiplyScalar(rig.len.thigh)));
        const kn=B['calf_'+sd].getWorldPosition(V()); aim(B['calf_'+sd],B['foot_'+sd],kn.clone().add(sh.clone().multiplyScalar(rig.len.shin)));
        const ank=B['foot_'+sd].getWorldPosition(V()), bl=B['ball_'+sd].getWorldPosition(V()); aim(B['foot_'+sd],B['ball_'+sd],ank.clone().add(sh.multiplyScalar(bl.distanceTo(ank))));
      }
      rotW(B.neck_01,qAxis(V(1,0,0),-lean*0.5));
      beltStep(F,rig,t);
    }};
}

// ---------- Bankdrücken (Langhantel, Bank, Ablage)
const BENCH={top:0.44,z0:-0.15};
// Bankdrücken flach / schräg (incline, Grad) / am Boden (floor). Gleiche Regeln: Bahn Schulter → Brust, Ellenbogen 45–70°, Stange im Griff
function benchPress(labels,opts={}){
  const inc=(opts.incline||0)*D2R, floor=!!opts.floor;
  const K=[{d:.6,h:.6,v:{p:0},txt:'1 · Arme gestreckt, Stange über den Schultern'},{d:1.6,h:.2,v:{p:1},txt:floor?'2 · Absenken, bis die Oberarme den Boden berühren':inc?'2 · Kontrolliert zur oberen Brust ablassen':'2 · Kontrolliert zur unteren Brust ablassen'},{d:1.0,h:.25,v:{p:0},txt:'3 · Explosiv nach oben drücken'}];
  const tl=timeline(K);
  return {kind:'hand',T:tl.T,tl,label:t=>tl.at(t).txt,props:{bench:floor?'floor':{incline:inc}},yaw:32,camH:0.12,
    fn(rig,t,F){
      const B=rig.bones,s=rig.side,L=rig.len.upper+rig.len.fore; const p=ss(tl.at(t).v.p);
      resetPose(rig);
      const up=nrm(V(0,Math.sin(inc)+0.02,Math.cos(inc))), chest=nrm(V(0,Math.cos(inc),-Math.sin(inc)));
      const rb=restBasis(rig); rig.base.quaternion.copy(basisQ(up,chest).multiply(rb.q.clone().invert())); rig.base.updateMatrixWorld(true);
      const lat=nrm(V(1,0,0).applyQuaternion(rig.base.quaternion));
      // leichtes Hohlkreuz, Schulterblätter zurück
      // Rücken gerade auf der Bank (kein Hohlkreuz)
      const top0=floor?0.0:BENCH.top;
      // Becken auf Sitz/Bank bzw. Boden, Rücken auf der (schrägen) Auflage
      const seat=V(0,top0+0.10,inc?-0.30:0.12-0.50); const pel=B.pelvis.getWorldPosition(V()); rig.base.position.add(seat.clone().sub(pel).sub(up.clone().multiplyScalar(seat.clone().sub(pel).dot(up)*(inc?0:1)))); rig.base.updateMatrixWorld(true);
      if(!inc) placeShoulders(rig,V(0,top0+0.115,0.12));
      const Pp=V(0,top0,inc?-0.30:0); const backPts=[[B.pelvis,0.10],[B.spine_02,0.12],[B.spine_03,0.12]].map(([b,r])=>b.getWorldPosition(V()).sub(chest.clone().multiplyScalar(r)));
      const lowN=Math.min(...backPts.map(q=>q.clone().sub(Pp).dot(chest))); rig.base.position.add(chest.clone().multiplyScalar(-lowN)); rig.base.updateMatrixWorld(true);
      const Sw=B.upperarm_l.getWorldPosition(V()).add(B.upperarm_r.getWorldPosition(V())).multiplyScalar(.5);
      // Bahn: oben senkrecht über dem Schultergelenk; unten flach: unteres Brustbein, schräg: obere Brust, Boden: Oberarme am Boden
      const top=V(Sw.x,Sw.y+L*0.955,Sw.z-0.03);
      const bot=Sw.clone().add(chest.clone().multiplyScalar(floor?0.20:0.135)).add(up.clone().multiplyScalar(floor?-0.17:inc?-0.08:-0.205));
      const bar=top.clone().lerp(bot,p); bar.add(up.clone().multiplyScalar(-0.025*Math.sin(Math.PI*p))); // leichte J-Bahn
      F.st.barPos=bar; if(!F.st.barTop) F.st.barTop=top.clone();
      const side=sd=>B['upperarm_'+sd].getWorldPosition(V()).x>Sw.x?1:-1; // Rückenlage spiegelt links/rechts
      const palm=chest.clone().multiplyScalar(0.4).sub(up);
      const seatB=()=>seatHands(rig,SIDES.map(([sd])=>{ const xs=side(sd); return {sd,A:bar,a:X,r:GRIP_R.barbell,palm,pole:V(xs,0,0).sub(chest).sub(up.clone().multiplyScalar(0.52)),wrist:bar.clone().add(V(xs*0.335,0,0)).sub(chest.clone().multiplyScalar(0.035)),ext:0.3}; }),false);
      seatB();
      if(floor){ for(let it=0;it<3;it++){ const lowE=Math.min(B.lowerarm_l.getWorldPosition(V()).y,B.lowerarm_r.getWorldPosition(V()).y); const d=0.045-lowE; if(d<=0.002) break; bar.y+=d*1.2; F.st.barPos=bar; seatB(); } } // Oberarme liegen auf, Ellenbogen nie im Boden
      const pz=B.pelvis.getWorldPosition(V()).z;
      for(const [sd] of SIDES){ const xs=B['thigh_'+sd].getWorldPosition(V()).x>0?1:-1;
        const ft=floor?V(xs*0.22,rig.m.ankleL.y,pz-0.50):inc?V(xs*0.33,rig.m.ankleL.y,pz-0.62):V(xs*0.33,rig.m.ankleL.y,-0.80);
        twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,ft,floor?V(xs*0.2,1,0.1):V(xs*0.4,1,0.2)); footFlat(rig,sd); }
      rotW(B.neck_01,qAxis(lat,0));
      if(F.st.bb){ F.st.bb.position.copy(bar); F.st.bb.quaternion.identity(); }
      if(F.st.racks&&F.st.barTop){ F.st.racks.forEach(r=>{ r.up.position.z=F.st.barTop.z+0.30; r.hook.position.set(r.up.position.x,F.st.barTop.y+0.02,F.st.barTop.z+0.25); r.up.scale.y=(F.st.barTop.y+0.10)/1.12; r.up.position.y=(F.st.barTop.y+0.10)/2; }); }
    }};
}
function setupStrengthProps(scene,F,M,rig){
  const p=M.props||{};
  if(p.pbars){ for(const sx of [-1,1]){ const bar=outlined(new THREE.CylinderGeometry(0.02,0.02,1.4,14),0x8A8D93,0.005); bar.rotation.x=Math.PI/2; bar.position.set(sx*PB.x,PB.y,0.0); scene.add(bar);
      for(const z of [-0.55,0.55]){ const post=outlined(new THREE.CylinderGeometry(0.025,0.03,PB.y,12),0x4A4C52,0.004); post.position.set(sx*PB.x,PB.y/2,z); scene.add(post); } } }
  if(p.belt){ beltSetup(scene,F); }
  if(p.bench&&p.bench!=='floor'){ const inc=p.bench.incline||0;
    if(!inc){ const b=outlined(new THREE.BoxGeometry(0.30,0.06,1.25),0x2C2D33,0.005); b.position.set(0,BENCH.top-0.03,BENCH.z0); scene.add(b);
      const leg=outlined(new THREE.BoxGeometry(0.06,BENCH.top-0.06,0.9),0x6C6F75,0.004); leg.position.set(0,(BENCH.top-0.06)/2,BENCH.z0); scene.add(leg); }
    else { // Sitz + schräge Rückenlehne (Oberkante durch den Auflagepunkt)
      const seat=outlined(new THREE.BoxGeometry(0.30,0.06,0.40),0x2C2D33,0.005); seat.position.set(0,BENCH.top-0.03,-0.48); scene.add(seat);
      const Lb=0.95, back=outlined(new THREE.BoxGeometry(0.30,0.06,Lb),0x2C2D33,0.005); const dirU=V(0,Math.sin(inc),Math.cos(inc)), n=V(0,Math.cos(inc),-Math.sin(inc));
      back.position.copy(V(0,BENCH.top,-0.30).add(dirU.clone().multiplyScalar(Lb/2-0.05)).add(n.clone().multiplyScalar(-0.03))); back.rotation.x=-inc; scene.add(back);
      const leg=outlined(new THREE.BoxGeometry(0.06,BENCH.top-0.06,0.5),0x6C6F75,0.004); leg.position.set(0,(BENCH.top-0.06)/2,-0.35); scene.add(leg);
      const strut=outlined(new THREE.BoxGeometry(0.05,1,0.05),0x6C6F75,0.004); const a=V(0,0.05,-0.1), bb=back.position.clone().add(n.clone().multiplyScalar(-0.04)); between(strut,a,bb); scene.add(strut); }
    F.st.racks=[-1,1].map(sx=>{ const up=outlined(new THREE.BoxGeometry(0.05,1.12,0.05),0x4A4C52,0.004); up.position.set(sx*0.56,0.56,0.42); scene.add(up);
      const hook=outlined(new THREE.BoxGeometry(0.06,0.03,0.09),0xE07A3F,0.003); hook.position.set(sx*0.56,1.02,0.37); scene.add(hook); return {up,hook}; }); }
  if(p.bench){
    F.st.bb=barbellMesh(); scene.add(F.st.bb); F.st.bb.children.slice(1).forEach(pl=>addOcc(F,pl,null,null,'side')); }
}

// =====================================================================
// RINGFORM 3D – allgemeine Bewegungsengine
// Überträgt die bestehende Bewegungsbibliothek (anim.js: Posen + Abläufe)
// auf die 3D-Figur. Wichtige Kernbewegungen sind handgemacht (oben).
// =====================================================================
const S2 = 0.0225;                 // Meter pro 2D-Einheit
const NOMIRROR = new Set(['lever','leverTuck','leverAdv','leverHalf','leverStrad','leverOne','leverRow','invTuck','inv','hangL','wheel']);
const FRONTAL = new Set(['flagPre','flag','flagTuck','flag45']);
const MIRROR_ALL = new Set([]);

// zusätzliche 2D-Posen (gleiche Notation wie anim.js)
function extraPoses(P){
  const mod=(b,o)=>({...P[b],...o});
  P.balUp = mod('stand',{ aN:[[56,34],[62,40]], aF:[[44,34],[38,40]], lN:[[60,60],[58,76]], f:'R' });
  P.balUp.aN=[[52,37],[56,47]]; P.balUp.aF=[[48,37],[44,47]];
  P.balMid = mod('stand',{ lN:[[56,66],[54,82]] });
  return P;
}

const slerpV=(a,b,t)=>{ const d=THREE.MathUtils.clamp(a.dot(b),-1,1); const th=Math.acos(d);
  if(th<1e-4) return a.clone(); if(Math.PI-th<1e-3){ const ax=Math.abs(a.x)<.9?X:Y; const p=a.clone().cross(ax).normalize(); return a.clone().applyAxisAngle(p,Math.PI*t); }
  const s=Math.sin(th); return a.clone().multiplyScalar(Math.sin((1-t)*th)/s).add(b.clone().multiplyScalar(Math.sin(t*th)/s)); };
const nrm=v=>v.clone().normalize();
function basisQ(up,chest){ const u=nrm(up); let c=chest.clone().sub(u.clone().multiplyScalar(chest.dot(u))); if(c.lengthSq()<1e-6) c=Math.abs(u.z)<.9?Z.clone():Y.clone().negate(); c.normalize(); const r=u.clone().cross(c).normalize(); const m=new THREE.Matrix4().makeBasis(r,u,c); return Q().setFromRotationMatrix(m); }

// 2D-Pose -> Schlüsselbild (Richtungen in Welt)
function keyFrom(q,name,fy,side){
  const mode = (q.f==='F'||FRONTAL.has(name)) ? 'F' : 'S';
  const mir = (q.f==='L' && !NOMIRROR.has(name)) ? -1 : 1;
  const M0 = pt => mode==='F' ? V((pt[0]-50)*S2, (fy-pt[1])*S2, (pt[2]||0)*S2) : V(0, (fy-pt[1])*S2, mir*(pt[0]-50)*S2);
  const n0=M0(q.n), p0=M0(q.p);
  const up=nrm(n0.clone().sub(p0));
  let chest = mode==='F' ? Z.clone() : V(0,-up.z,up.y);
  const right=up.clone().cross(nrm(chest.clone().sub(up.clone().multiplyScalar(chest.dot(up))))).normalize(); // +X bei Blick +Z
  const near = side>0 ? 'r' : 'l', far = side>0 ? 'l' : 'r';
  // 3. Koordinate: Seitlich (Seitansicht, + = zur nahen Körperseite) bzw. nach vorne (Frontalansicht)
  const latN = right.clone().multiplyScalar(near==='l'?side:-side);
  const M = pt => { const v=M0(pt); if(mode!=='F'&&pt[2]) v.add(latN.clone().multiplyScalar(pt[2]*S2)); return v; };
  const n=M(q.n), p=M(q.p), h=M(q.h);
  const limb={};
  const assign=(arm,leg)=>{};
  const arms=[q.aN,q.aF], legs=[q.lN,q.lF];
  const out={};
  for(let i=0;i<2;i++){
    const e=M(arms[i][0]), w=M(arms[i][1]);
    let sd;
    if(mode==='F'){ sd = (e.clone().sub(n).dot(right)>=0) ? (side>0?'l':'r') : (side>0?'r':'l'); if(out['arm_'+sd]) sd = sd==='l'?'r':'l'; }
    else sd = i===0?near:far;
    const sh = mode==='F' ? n.clone().add(right.clone().multiplyScalar((sd==='l'?side:-side)*0.17)).add(up.clone().multiplyScalar(-0.04)) : n;
    out['arm_'+sd]={ua:nrm(e.clone().sub(sh)), fa:nrm(w.clone().sub(e)), hand:w, elbow:e, contact: arms[i][1][1]>=fy-2.6};
  }
  for(let i=0;i<2;i++){
    const k=M(legs[i][0]), f=M(legs[i][1]);
    let sd;
    if(mode==='F'){ sd = (k.clone().sub(p).dot(right)>=0) ? (side>0?'l':'r') : (side>0?'r':'l'); if(out['leg_'+sd]) sd = sd==='l'?'r':'l'; }
    else sd = i===0?near:far;
    const hip = mode==='F' ? p.clone().add(right.clone().multiplyScalar((sd==='l'?side:-side)*0.10)) : p;
    out['leg_'+sd]={th:nrm(k.clone().sub(hip)), sh:nrm(f.clone().sub(k)), foot:f, knee:k, contact: legs[i][1][1]>=fy-2.6, kneeC: legs[i][0][1]>=fy-3.2};
  }
  if(/Strad/.test(name)){ // gegrätscht: Beine seitlich statt oben/unten
    const th=nrm(out.leg_l.th.clone().add(out.leg_r.th)), sh=nrm(out.leg_l.sh.clone().add(out.leg_r.sh));
    for(const sd of ['l','r']){ const sv=right.clone().multiplyScalar(sd==='l'?side:-side);
      let a=0.42; let t1=th.clone().applyAxisAngle(nrm(chest),a); if(t1.dot(sv)<0) a=-a;
      out['leg_'+sd].th=th.clone().applyAxisAngle(nrm(chest),a); out['leg_'+sd].sh=sh.clone().applyAxisAngle(nrm(chest),a); }
  }
  if(q.forceHand){ out.arm_l.contact=out.arm_r.contact=true; }
  const pts=[q.h,q.n,q.p,...q.aN,...q.aF,...q.lN,...q.lF];
  const low2=Math.max(...pts.map(v=>v[1]));
  return { name, mode, mir, up, chest, q:basisQ(up,chest), neck:nrm(h.clone().sub(n)), pel:p, ...out, low:(fy-low2)*S2, sp:q.sp||0, tw:q.tw||0, hy:q.hy||0, yw:q.yw||0, sn:q.sn||0, el:q.el||0, pr:q.pr||0 };
}

const LOWPTS=[['foot_l',.07],['foot_r',.07],['ball_l',.03],['ball_r',.03],['ball_leaf_l',.02],['ball_leaf_r',.02],['hand_l',.035],['hand_r',.035],['middle_02_l',.015],['middle_02_r',.015],
  ['calf_l',.06],['calf_r',.06],['lowerarm_l',.045],['lowerarm_r',.045],['pelvis',.11],['spine_02',.12],['spine_03',.12],['Head',.10],['upperarm_l',.07],['upperarm_r',.07]];
function lowest(rig){ let m=1e9; for(const [n,r] of LOWPTS){ const y=rig.bones[n].getWorldPosition(_a).y-r; if(y<m) m=y; } return m; }

// Ruhe-Referenzen für die Rumpfdrehung
function restBasis(rig){
  if(rig._rb) return rig._rb;
  const B=rig.bones; resetPose(rig);
  const sh=B.upperarm_l.getWorldPosition(V()).add(B.upperarm_r.getWorldPosition(V())).multiplyScalar(.5);
  const pel=B.pelvis.getWorldPosition(V());
  const up=nrm(sh.sub(pel));
  rig._rb={ q:basisQ(up,Z), sideHinge:{} };
  // Ruhe-Scharnierachsen (lokal) für Ellbogen und Knie
  for(const sd of ['l','r']){
    const xs=(sd==='l'?1:-1)*rig.side;
    const elbowW = V(0,-xs,0);           // T-Pose, Handfläche unten: Beugung nach vorne
    rig._rb['elb_'+sd]=elbowW.applyQuaternion(rig.restWQ['upperarm_'+sd].clone().invert());
    rig._rb['kne_'+sd]=V(1,0,0).applyQuaternion(rig.restWQ['thigh_'+sd].clone().invert());
  }
  return rig._rb;
}
function hingeRoll(rig,bone,child,localHinge,d1,d2){
  const ax=d1.clone().cross(d2); if(ax.length()<0.2) return; ax.normalize();
  roll(rig.bones[bone],rig.bones[child],localHinge,ax);
}

// Schlüsselbilder mischen und auf das Rig anwenden
// Wirbelsäule im allgemeinen System: sp > 0 = rund (Beugung), < 0 = hohl; tw = Drehung des Oberkörpers um die Längsachse; sn = Seitneigung
const SPN=[['spine_01',0.30,0.5],['spine_02',0.35,0.55],['spine_03',0.35,0.55]];
function bendSpine(rig,sp,tw,sn){
  const B=rig.bones; const fr=bodyFrame(rig);
  if(sp){ const h0=B.Head.getWorldPosition(V()); rotW(B.spine_03,qAxis(fr.lat,0.05)); const sg=B.Head.getWorldPosition(V()).sub(h0).dot(fr.c)>0?1:-1; rotW(B.spine_03,qAxis(fr.lat,-0.05));
    let tot=0; for(const [n,w,mx] of SPN) tot+=THREE.MathUtils.clamp(sp*w,-mx,mx);
    rig.base.quaternion.premultiply(qAxis(fr.lat,-sg*tot/2)); rig.base.updateMatrixWorld(true); // Sehne Becken→Schulter bleibt erhalten
    for(const [n,w,mx] of SPN){ const a=THREE.MathUtils.clamp(sp*w,-mx,mx); rotW(B[n],qAxis(fr.lat,sg*a)); } }
  if(sn){ const f2=bodyFrame(rig); for(const [n,w,mx] of SPN){ const a=THREE.MathUtils.clamp(sn*w,-mx,mx); rotW(B[n],qAxis(f2.c,a)); } }
  if(tw){ const f2=bodyFrame(rig); for(const [n,w] of SPN){ rotW(B[n],qAxis(f2.u,tw*w)); } }
}
// Schulterblätter: el > 0 = Schultern hochziehen (Elevation), < 0 = runterdrücken; pr > 0 = nach vorne schieben (Protraktion), < 0 = zusammenziehen
function shoulderGirdle(rig,el,pr){
  const B=rig.bones; const fr=bodyFrame(rig);
  for(const sd of ['l','r']){ const c=B['clavicle_'+sd]; if(!c) continue; const ua=B['upperarm_'+sd];
    const outw=nrm(ua.getWorldPosition(V()).sub(fr.sh)); 
    if(el){ const ax=nrm(fr.c.clone().cross(outw)); const p0=ua.getWorldPosition(V()); rotW(c,qAxis(ax,0.05)); const sg=ua.getWorldPosition(V()).sub(p0).dot(fr.u)>0?1:-1; rotW(c,qAxis(ax,-0.05)); rotW(c,qAxis(ax,sg*el)); }
    if(pr){ const ax=fr.u.clone(); const p0=ua.getWorldPosition(V()); rotW(c,qAxis(ax,0.05)); const sg=ua.getWorldPosition(V()).sub(p0).dot(fr.c)>0?1:-1; rotW(c,qAxis(ax,-0.05)); rotW(c,qAxis(ax,sg*pr)); }
  }
}
function applyKeys(rig,A,B,e,G,F){
  const Bn=rig.bones, rb=restBasis(rig);
  resetPose(rig);
  const qt=Q().slerpQuaternions(A.q,B.q,e);
  const lerp=(k)=>(A[k]||0)+((B[k]||0)-(A[k]||0))*e;
  const yw=lerp('yw'); if(yw) qt.premultiply(qAxis(Y,yw));
  rig.base.quaternion.copy(qt.multiply(rb.q.clone().invert()));
  rig.base.updateMatrixWorld(true);
  { const sp=lerp('sp'), tw=lerp('tw'), sn=lerp('sn'); if(sp||tw||sn) bendSpine(rig,sp,tw,sn); const el=lerp('el'), pr=lerp('pr'); if(el||pr) shoulderGirdle(rig,el,pr); }
  // Atmen beim Halten
  if(F&&F.holdT!=null){ const b=Math.sin(F.holdT*2.4)*0.012; rotW(Bn.spine_02,qAxis(V(1,0,0).applyQuaternion(rig.base.quaternion),b)); }
  // Kopf
  const nd=slerpV(A.neck,B.neck,e); const cur=Bn.Head.getWorldPosition(V()).sub(Bn.neck_01.getWorldPosition(V()));
  const up=slerpV(A.up,B.up,e);
  const want=slerpV(nrm(cur),nrm(slerpV(up,nd,.6)),.75);
  aim(Bn.neck_01,Bn.Head,Bn.neck_01.getWorldPosition(V()).add(want.multiplyScalar(cur.length())));
  { const hy=lerp('hy'); if(hy){ const ax=nrm(Bn.Head.getWorldPosition(V()).sub(Bn.neck_01.getWorldPosition(V()))); rotW(Bn.neck_01,qAxis(ax,hy)); } }
  // Arme & Beine
  for(const sd of ['l','r']){
    const a1=A['arm_'+sd], b1=B['arm_'+sd];
    const ua=slerpV(a1.ua,b1.ua,e), fa=slerpV(a1.fa,b1.fa,e);
    const sh=Bn['upperarm_'+sd].getWorldPosition(V());
    aim(Bn['upperarm_'+sd],Bn['lowerarm_'+sd],sh.clone().add(ua.clone().multiplyScalar(rig.len.upper)));
    hingeRoll(rig,'upperarm_'+sd,'lowerarm_'+sd,rb['elb_'+sd],ua,fa);
    const el=Bn['lowerarm_'+sd].getWorldPosition(V());
    aim(Bn['lowerarm_'+sd],Bn['hand_'+sd],el.clone().add(fa.clone().multiplyScalar(rig.len.fore)));
    const a2=A['leg_'+sd], b2=B['leg_'+sd];
    const th=slerpV(a2.th,b2.th,e), sn=slerpV(a2.sh,b2.sh,e);
    const hp=Bn['thigh_'+sd].getWorldPosition(V());
    aim(Bn['thigh_'+sd],Bn['calf_'+sd],hp.clone().add(th.clone().multiplyScalar(rig.len.thigh)));
    hingeRoll(rig,'thigh_'+sd,'calf_'+sd,rb['kne_'+sd],th,sn);
    const kn=Bn['calf_'+sd].getWorldPosition(V());
    aim(Bn['calf_'+sd],Bn['foot_'+sd],kn.clone().add(sn.clone().multiplyScalar(rig.len.shin)));
  }
  // Kontakte (Hände, Füße, Knie) aus den Schlüsselbildern
  const pick=k=>(e<.5?A:B)[k];
  const both=(k,f)=>A[k][f]&&B[k][f];
  const lat=V(1,0,0).applyQuaternion(rig.base.quaternion), fwd=V(0,0,1).applyQuaternion(rig.base.quaternion);
  const handFlat=sd=>{ const xs=(sd==='l'?1:-1)*rig.side;
    let f=V(up.x,0,up.z); if(f.lengthSq()<0.04) f=V(fwd.x,0,fwd.z); if(f.lengthSq()<1e-4) f=V(0,0,1); f.normalize();
    setWorldQ(Bn['hand_'+sd],Q().setFromUnitVectors(V(xs,0,0),f).multiply(rig.handRestQ[sd])); };
  const footOrient=sd=>{
    const ank=Bn['foot_'+sd].getWorldPosition(V()), kn=Bn['calf_'+sd].getWorldPosition(V());
    const shin=nrm(ank.clone().sub(kn)), ball=Bn['ball_'+sd].getWorldPosition(V());
    const fd=nrm(ball.clone().sub(ank)), fl=ball.distanceTo(ank);
    if(pick('leg_'+sd).kneeC && Math.abs(shin.y)<0.7){ aim(Bn['foot_'+sd],Bn['ball_'+sd],ank.clone().add(V(shin.x,-0.15,shin.z).normalize().multiplyScalar(fl))); return; }
    if(shin.y<-0.35){ let h=V(fd.x,0,fd.z); if(h.lengthSq()<1e-3) h=V(fwd.x,0,fwd.z); if(h.lengthSq()<1e-4) h=V(0,0,1); h.normalize();
      aim(Bn['foot_'+sd],Bn['ball_'+sd],ank.clone().add(h.multiplyScalar(fl*0.97)).add(V(0,-0.045,0))); }
  };
  const air=sd=>{ const ank=Bn['foot_'+sd].getWorldPosition(V()), kn=Bn['calf_'+sd].getWorldPosition(V());
    const shin=nrm(ank.clone().sub(kn)), ball=Bn['ball_'+sd].getWorldPosition(V()); const fd=nrm(ball.clone().sub(ank)), fl=ball.distanceTo(ank);
    aim(Bn['foot_'+sd],Bn['ball_'+sd],ank.clone().add(slerpV(fd,shin,.5).multiplyScalar(fl))); };
  for(const sd of ['l','r']){
    if(!G && pick('arm_'+sd).contact) handFlat(sd);
    if(!G && pick('leg_'+sd).contact) footOrient(sd); else if(G || !pick('leg_'+sd).contact) air(sd);
  }
  // Platzierung
  const pos=rig.base.position;
  if(G){
    const hm=Bn.hand_l.getWorldPosition(V()).add(Bn.hand_r.getWorldPosition(V())).multiplyScalar(.5);
    pos.add(G.clone().sub(hm)); rig.base.updateMatrixWorld(true);
  } else {
    const shiftFor=K=>{
      const pts=[];
      for(const sd of ['l','r']){ if(K['arm_'+sd].contact) pts.push([K['arm_'+sd].hand,Bn['hand_'+sd]]); if(K['leg_'+sd].contact) pts.push([K['leg_'+sd].foot,Bn['foot_'+sd]]); }
      if(!pts.length) pts.push([K.pel,Bn.pelvis]);
      const s=V(); for(const [t,b] of pts){ const w=b.getWorldPosition(V()); s.add(t.clone().sub(w)); } s.multiplyScalar(1/pts.length); s.y=0; return s;
    };
    pos.add(shiftFor(A).lerp(shiftFor(B),e)); rig.base.updateMatrixWorld(true);
    // senkrecht: Kontakte auf den Boden, nichts anderes darunter
    const grp={hand_l:['hand_l','middle_02_l'],hand_r:['hand_r','middle_02_r'],foot_l:['foot_l','ball_l','ball_leaf_l'],foot_r:['foot_r','ball_r','ball_leaf_r'],calf_l:['calf_l'],calf_r:['calf_r']};
    const R=Object.fromEntries(LOWPTS);
    const lowOf=names=>Math.min(...names.map(n=>Bn[n].getWorldPosition(_a).y-R[n]));
    const cont=[];
    for(const sd of ['l','r']){ if(both('arm_'+sd,'contact')) cont.push('hand_'+sd); if(both('leg_'+sd,'contact')) cont.push('foot_'+sd); if(both('leg_'+sd,'kneeC')) cont.push('calf_'+sd); }
    const used=new Set(cont.flatMap(c=>grp[c]));
    let sNC=-1e9; for(const [n] of LOWPTS){ if(used.has(n)) continue; sNC=Math.max(sNC,-(Bn[n].getWorldPosition(_a).y-R[n])); }
    let dy;
    if(cont.length){ const sC=Math.min(...cont.map(c=>-lowOf(grp[c]))); dy=Math.max(sC,sNC); }
    else { const tgt=A.low+(B.low-A.low)*e; dy=tgt-lowest(rig); }
    pos.y+=dy; rig.base.updateMatrixWorld(true);
    // eingesunkene Kontakte per IK anheben (Arme/Beine beugen)
    for(const sd of ['l','r']){
      if(cont.includes('hand_'+sd)){ const d=-lowOf(grp['hand_'+sd]); if(d>0.004){ const h=Bn['hand_'+sd].getWorldPosition(V()).add(V(0,d,0)); const sh=Bn['upperarm_'+sd].getWorldPosition(V()), el=Bn['lowerarm_'+sd].getWorldPosition(V());
        twoBone(rig,'upperarm_'+sd,'lowerarm_'+sd,'hand_'+sd,h,el.clone().sub(sh)); handFlat(sd); } }
      if(cont.includes('foot_'+sd)){ const d=-lowOf(grp['foot_'+sd]); if(d>0.004){ const f=Bn['foot_'+sd].getWorldPosition(V()).add(V(0,d,0)); const hp=Bn['thigh_'+sd].getWorldPosition(V()), kn=Bn['calf_'+sd].getWorldPosition(V());
        const fq=Bn['foot_'+sd].getWorldQuaternion(Q()); twoBone(rig,'thigh_'+sd,'calf_'+sd,'foot_'+sd,f,kn.clone().sub(hp)); setWorldQ(Bn['foot_'+sd],fq); } }
    }
  }
  // Griffe
  if(F&&F.gripMode&&G&&F.M&&F.M.props&&F.M.props.pullbar){ // Stange: Hände sitzen exakt auf der Achse, Körper hängt nach
    seatHands(rig,['l','r'].map(sd=>{ const sh=Bn['upperarm_'+sd].getWorldPosition(V()), el=Bn['lowerarm_'+sd].getWorldPosition(V());
      return {sd,A:V(0,G.y+0.02,0),a:X,r:GRIP_R.bar,palm:F.gripMode==='over'?fwd.clone():fwd.clone().negate(),pole:el.sub(sh),wrist:Bn['hand_'+sd].getWorldPosition(V())}; }),true);
  } else if(F&&F.gripMode){
    for(const sd of ['l','r']){ const xs=(sd==='l'?1:-1)*rig.side;
      if(!G && pick('arm_'+sd).contact) continue;
      grip(rig,sd,F.gripMode==='over'?fwd.clone():lat.clone().multiplyScalar(-xs),1.3); }
  }
}

// ---------- Ablauf aus anim.js bauen
function buildGeneric(ex,rig){
  const AN=window.RF_ANIM; const P=extraPoses({...AN.P});
  let seq=AN.seqFor(ex);
  if(/^Einbeinstand$/.test(ex.name)) seq=[['stand',700,500,'1 · Aufrecht stehen'],['balUp',900,2400,'2 · Knie heben & Balance halten'],['stand',900,300,'3 · Kontrolliert absetzen']];
  const R0=AN.build(ex);
  const props=Object.assign({},R0.props||{},seq.props||{});
  let names=seq.map(s=>typeof s[0]==='string'?s[0]:'');
  const ringy0=(props.rings||props.pullbar||props.hangboard);
  if(!ringy0 && names.some(n=>/^(supportS|lsitS|lsitTuckS)$/.test(n))){
    P.lsitF={...P.lsitS,forceHand:true}; P.lsitTuckF={...P.lsitTuckS,forceHand:true}; P.sitF={...P.sit,aN:[[44,72],[45,85]],aF:[[43,72],[44,85]],forceHand:true};
    names=names.map(n=>n==='supportS'?'sitF':n==='lsitS'?'lsitF':n==='lsitTuckS'?'lsitTuckF':n);
    const fl={ground:seq.ground,box:seq.box,yaw:seq.yaw,fy:seq.fy}; seq=seq.map((s,i)=>[names[i],s[1],s[2],s[3]]); Object.assign(seq,fl);
  }
  const poses=names.map((n,i)=>P[n]||(typeof seq[i][0]==='string'?P.stand:seq[i][0]));
  const pts=[]; poses.forEach(q=>pts.push(q.h,q.n,q.p,...q.aN,...q.aF,...q.lN,...q.lF));
  let fy=Math.max(...pts.map(v=>v[1])); if(seq.fy) fy=Math.max(fy,seq.fy);
  const keys=poses.map((q,i)=>keyFrom(q,names[i],fy,rig.side));
  const rows=names.some(n=>/^row/.test(n));
  const hangy=(props.rings||props.pullbar||props.hangboard) && !rows && !seq.ground;
  const steps=seq.map((s,i)=>({k:keys[i],mv:s[1],hold:s[2],txt:s[3]}));
  const total=steps.reduce((a,s)=>a+s.mv+s.hold,0);
  const M={kind:'generic',steps,total,props,hangy,rows,names,fy,grip:null};
  if(seq.box){ const k0=keys[0]; M.box={...seq.box,mode:k0.mode,mir:k0.mir,fy}; }
  if(seq.yaw!=null) M.yaw=seq.yaw;
  if(steps.some(s=>s.k.sp||s.k.tw||s.k.sn)) M.spineFree=true;
  if(hangy||rows) M.grip = props.pullbar||props.hangboard ? 'over':'neutral';
  if(props.db||props.bar) M.grip='neutral';
  if(hangy){
    // Griffpunkt so, dass der tiefste Punkt aller Schlüsselbilder über dem Boden bleibt
    let need=0; const G0=V(0,0,0);
    for(const s of steps){ applyKeys(rig,s.k,s.k,0,G0,null); need=Math.max(need,-lowest(rig)); }
    M.G=V(0,need+(props.hangboard?0.25:0.10),0);
    if(names.every(n=>/^(support|dip|lsit)/.test(n))) M.G.y=need+0.12;
  }
  return M;
}
function genericAt(M,t){
  t%=M.total; let acc=0; const st=M.steps;
  for(let i=0;i<st.length;i++){
    const s=st[i], prev=st[(i-1+st.length)%st.length];
    if(t<acc+s.mv){ const k=(t-acc)/s.mv; return {A:prev.k,B:s.k,e:ease(k),txt:s.txt,hold:null}; }
    acc+=s.mv;
    if(t<acc+s.hold) return {A:s.k,B:s.k,e:0,txt:s.txt,hold:(t-acc)/1000};
    acc+=s.hold;
  }
  return {A:st[0].k,B:st[0].k,e:0,txt:st[0].txt,hold:null};
}

// ---------- Auswahl: handgemacht oder allgemein
function labelsOf(seq){ return seq.map(s=>s[3]); }
function chooseMotion(ex,rig){
  const cm=climbMotion(ex); if(cm) return cm;
  const AN=window.RF_ANIM;
  { const sq=AN.seqFor(ex); const nm=sq.map(x=>x[0]); const LB=sq.map(x=>x[3]);
    if(nm.length>=3 && nm.every(x=>/^(plPush|plLean|plTuckLow|plTuck|plAdv|plStrad|plOne|planche)$/.test(x))){
      if(/Liegestütze/.test(ex.name)){
        if(/Pseudo/.test(ex.name)) return planche(['plLean','plLean','plLean'],['1 · Hände neben der Hüfte, Schultern weit vor','2 · Brust zum Boden, Ellbogen eng','3 · Hochdrücken, Lean halten'],{bend:[0,1,0],dur:[[.6,.5],[1.0,.3],[.9,.3]]});
        return planche(['plTuck','plTuck','plTuck'],['1 · Gehockte Planche','2 · Arme beugen, waagrecht bleiben','3 · Hochdrücken'],{bend:[0,0.7,0],dur:[[.6,.6],[1.0,.3],[.9,.3]]});
      }
      return planche(nm,LB);
    } } const seq=AN.seqFor(ex); const nm=seq.map(s=>s[0]); const L=labelsOf(seq);
  const eq=ex.eq||[]; const n=ex.name;
  const is=(a)=>nm.length===a.length&&a.every((x,i)=>nm[i]===x);
  const props=(AN.build(ex).props)||{};
  const repLab=(p,phase)=>phase===0?L[0]:phase===1?L[1]:L[2]||L[0];
  if(!ex.timed && is(['stand','squat','stand']) && !/Sprung|Gesprungen|Jump/.test(n)){
    const arms = (props.bar==='back'||eq.includes('Langhantel')) ? 'bar' : ((props.db||/Goblet/.test(n)||eq.some(e=>/Kurzhantel|Kettlebell/.test(e))) ? 'goblet' : 'front');
    return {kind:'hand',fn:squat,T:4.8,seg:[.10,.38,.08],opt:{arms},labels:L,props:{bar:arms==='bar'?'back':null,goblet:arms==='goblet'}};
  }
  if(is(['pushTop','pushDown','pushTop'])) return {kind:'hand',fn:pushup,T:3.6,seg:[.10,.36,.06],labels:L,props:{}};
  const FLV={lever:'full',leverTuck:'tuck',leverAdv:'adv',leverHalf:'half',leverStrad:'strad',leverOne:'one'};
  if(nm.length===3&&nm[0]==='hangL'&&nm[2]==='hangL'&&FLV[nm[1]]){ const pulls=/Pulls/.test(n); const T=pulls?5:8, seg=pulls?[.14,.30,.12]:[.12,.24,.34];
    return {kind:'hand',fn:frontLever,T,seg,opt:{leg:FLV[nm[1]],T,seg},labels:L,props:{rings:true},hold:!pulls}; }
  const BLV={blever:'full',bleverTuck:'tuck',bleverAdv:'adv',bleverHalf:'half',bleverStrad:'strad',bleverOne:'one'};
  if(nm.length===5&&nm[0]==='hangL'&&nm[1]==='invTuck'&&BLV[nm[2]]) return {kind:'hand',fn:backLever,T:8,seg:[.14,.26,.32],opt:{leg:BLV[nm[2]]},labels:[L[1],L[2],L[3]],props:{rings:true},hold:true,bl:true};
  if(/^Handstand( Gespreizt)?$/.test(n)) return handstand(L,{strad:/Gespreizt/.test(n)});
  if(is(['support','dip','support'])&&/mit Gewicht|Barren/.test(n)) return dips(L,{weight:/Gewicht/.test(n)});
  if(is(['pikeTop','pikeDown','pikeTop'])) return pikePush(L,/Halber Handstand.*Gehockt/.test(n)?'halfTuck':/Halber Handstand/.test(n)?'half':/Erhöht/.test(n)?'elev':'floor');
  if(is(['benchDown','benchUp','benchDown'])) return benchPress([L[2],L[1]],{incline:/Schräg/.test(n)?30:0,floor:/Floor/.test(n)});
  if(is(['hang','pull','hang']) && !/Hangboard|Leiste/.test(n)){
    const w=/Gewicht|Zusatz|Weighted/.test(n)||eq.some(e=>/Gewichtsweste|Dip-Gürtel|Hantelscheibe/.test(e));
    return {kind:'hand',fn:weightedPullup,T:4.4,seg:[.14,.30,.10],labels:L,props:{weight:w,rings:eq.includes('Turnringe')&&!w},pull:true,under:/Kammgriff|Untergriff/.test(n)};
  }
  return Object.assign(buildGeneric(ex,rig),{labels:L});
}

// ---------- Requisiten (allgemein)
function dumbbellMesh(){
  const g=new THREE.Group();
  const bar=outlined(new THREE.CylinderGeometry(0.014,0.014,0.30,10),0x8A8D93,0.004); bar.rotation.z=Math.PI/2; g.add(bar);
  for(const s of [-1,1]){ const w=outlined(new THREE.CylinderGeometry(0.055,0.055,0.07,18),0x2E3036,0.004); w.rotation.z=Math.PI/2; w.position.x=s*0.115; g.add(w); }
  return g;
}
function barbellMesh(){
  const g=new THREE.Group();
  const bar=outlined(new THREE.CylinderGeometry(0.014,0.014,1.9,10),0x9A9DA3,0.004); bar.rotation.z=Math.PI/2; g.add(bar);
  for(const s of [-1,1]){ const w=outlined(new THREE.CylinderGeometry(0.22,0.22,0.05,32),0x2A2C31,0.005); w.rotation.z=Math.PI/2; w.position.x=s*0.66; g.add(w);
    const w2=outlined(new THREE.CylinderGeometry(0.16,0.16,0.035,28),0x3A3D44,0.004); w2.rotation.z=Math.PI/2; w2.position.x=s*0.72; g.add(w2); }
  return g;
}
function kettleMesh(){
  const g=new THREE.Group();
  const b=outlined(new THREE.SphereGeometry(0.09,20,14),0x2E3036,0.005); b.position.y=-0.10; g.add(b);
  const h=outlined(new THREE.TorusGeometry(0.05,0.012,8,20,Math.PI),0x2E3036,0.003); h.position.y=-0.03; g.add(h);
  return g;
}
// Ringe folgen der Hand: Ringrohr liegt im Griffzentrum entlang der Knöchelachse, Gurt zum festen Aufhängepunkt
function makeRings(scene,st){ st.rings=[]; for(const s of [-1,1]){ const ring=outlined(new THREE.TorusGeometry(0.085,GRIP_R.ring,10,40),0xC79A5E,0.005); const strap=outlined(new THREE.BoxGeometry(0.035,1,0.006),0x2C2D33,0.004); const buckle=outlined(new THREE.BoxGeometry(0.05,0.035,0.02),0x9A9DA3,0.004); scene.add(ring,strap,buckle); st.rings.push({ring,strap,buckle,s}); } }
function setupProps(scene,F,M,rig){
  const st=F.st={t:0}; const p=M.props||{};
  if(M.kind==='hand'){
    setupClimbProps(scene,F,M,rig); setupStrengthProps(scene,F,M,rig);
    if(M.fn===frontLever||M.fn===backLever) makeRings(scene,F.st);
    if(M.fn===weightedPullup){ pullupSetup(scene,F); if(!p.weight){ [F.st.belt,F.st.plate,F.st.c1,F.st.c2].forEach(o=>o.visible=false); } if(p.rings){ F.st.barG.visible=false; makeRings(scene,F.st); } }
    if(p.bar==='back'){ st.bb=barbellMesh(); scene.add(st.bb); }
    if(p.goblet){ st.kb=kettleMesh(); scene.add(st.kb); }
    return;
  }
  const hw=Math.abs(rig.m.shL.x);
  if(M.box){ const b=M.box; const top=(b.fy-b.y)*S2; const xa=(b.x0-50)*S2, xb=(b.x1-50)*S2; const len=Math.abs(xb-xa), mid=(xa+xb)/2;
    const box=outlined(new THREE.BoxGeometry(b.mode==='F'?len:(b.w||0.5), Math.max(0.02,top), b.mode==='F'?(b.w||0.4):len),0xB98C5E,0.005);
    if(b.mode==='F') box.position.set(mid,top/2,(b.z||0)*S2); else box.position.set(0,top/2,b.mir*mid);
    box.castShadow=box.receiveShadow=true; scene.add(box); }
  if(p.rings){ makeRings(scene,st); if(p.ringOne){ const near=rig.side>0?'r':'l'; const keep=st.rings.filter(r=>((r.s*rig.side>0)?'l':'r')===near); st.rings.filter(r=>!keep.includes(r)).forEach(r=>{ scene.remove(r.ring,r.strap,r.buckle); }); st.rings=keep; } }
  if(p.footRings){ const tmp={}; makeRings(scene,tmp); st.frings=tmp.rings; }
  if(p.pullbar && M.G){
    const g=new THREE.Group(); const y=M.G.y+0.02;
    const bar=outlined(new THREE.CylinderGeometry(0.017,0.017,1.5,16),0x8A8D93,0.005); bar.rotation.z=Math.PI/2; bar.position.set(0,y,0); g.add(bar);
    for(const s of [-1,1]){ const post=outlined(new THREE.CylinderGeometry(0.03,0.03,y+0.05,12),0x4A4C52,0.005); post.position.set(s*0.75,(y+0.05)/2,0); g.add(post); }
    scene.add(g);
  }
  if(p.hangboard && M.G){
    const b=outlined(new THREE.BoxGeometry(0.62,0.11,0.16),0xC79A5E,0.005); b.position.set(0,M.G.y+0.09,0.02); scene.add(b);
    const wall=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.9,0.04),propMat(0xD9DADD)); wall.position.set(0,M.G.y+0.2,-0.08); scene.add(wall);
  }
  if(p.campus||p.climbwall){
    // Wand vor der Figur: Abstand aus allen Schlüsselbildern
    let zMax=-1e9; const holds=[];
    for(const s of M.steps){ applyKeys(rig,s.k,s.k,0,M.G,null); for(const n of ['hand_l','hand_r','ball_l','ball_r']){ const w=rig.bones[n].getWorldPosition(V()); zMax=Math.max(zMax,w.z); holds.push(w); } }
    const wz=zMax+0.05; const wall=new THREE.Mesh(new THREE.BoxGeometry(2.2,3.4,0.06),propMat(p.campus?0xC9A06E:0xCFD2D8)); wall.position.set(0,1.6,wz+0.03); wall.receiveShadow=true; scene.add(wall);
    const cols=[0xE07A3F,0x3F7FE0,0xE0B33F,0x47A36B,0xB14FD6];
    if(p.campus){ for(let i=0;i<9;i++){ const r=outlined(new THREE.BoxGeometry(0.5,0.025,0.03),0x8C6239,0.003); r.position.set(0,0.9+i*0.22,wz-0.01); scene.add(r);} }
    else holds.forEach((h,i)=>{ const m=outlined(new THREE.SphereGeometry(0.035,10,8),cols[i%5],0.004); m.scale.set(1.3,0.8,0.6); m.position.set(h.x,h.y,wz-0.005); scene.add(m); });
  }
  if(p.pole){
    let xs=[]; for(const s of M.steps){ applyKeys(rig,s.k,s.k,0,M.G,null); xs.push(rig.bones.hand_l.getWorldPosition(V()).x,rig.bones.hand_r.getWorldPosition(V()).x); }
    const x=xs.reduce((a,b)=>a+b,0)/xs.length; const pole=outlined(new THREE.CylinderGeometry(0.03,0.03,3.2,14),0x7E848C,0.005); pole.position.set(x,1.6,0); scene.add(pole);
  }
  if(p.db){ st.db=[dumbbellMesh(),dumbbellMesh()]; scene.add(...st.db); }
  if(p.bar){ st.bb=barbellMesh(); scene.add(st.bb); st.barMode=p.bar; }
  if(p.block){ st.block=outlined(new THREE.BoxGeometry(0.08,0.12,0.05),0xC79A5E,0.004); st.blockW=outlined(new THREE.CylinderGeometry(0.11,0.11,0.03,24),0x2A2C31,0.004); st.blockW.rotation.x=Math.PI/2; scene.add(st.block,st.blockW); }
}
function updateProps(F,M,rig){
  const st=F.st, B=rig.bones; if(!st) return;
  const lat=V(1,0,0).applyQuaternion(rig.base.quaternion);
  if(st.rings){ F.ringTop=F.ringTop||{};
    for(const r of st.rings){ const sd=(r.s*rig.side>0)?'l':'r';
      const g=closeOnHandAxis(rig,sd,GRIP_R.ring); const c=g.c, k=g.k;
      const top=F.ringTop[sd]||(F.ringTop[sd]=V(c.x,4.5,c.z));
      let v=top.clone().sub(c); v.sub(k.clone().multiplyScalar(v.dot(k))); v=nrm(v);
      const ctr=c.clone().add(v.clone().multiplyScalar(0.085)); r.ring.position.copy(ctr);
      const zz=nrm(k.clone().cross(v)); const m=new THREE.Matrix4().makeBasis(k,v,zz); r.ring.quaternion.setFromRotationMatrix(m);
      const a=ctr.clone().add(v.clone().multiplyScalar(0.085+GRIP_R.ring)); between(r.strap,a,top); r.strap.scale.x=1; r.strap.scale.z=1;
      r.buckle.position.copy(a.clone().lerp(top,Math.min(1,0.2/Math.max(0.2,a.distanceTo(top))))); r.buckle.quaternion.copy(r.strap.quaternion);
    } }
  if(st.frings){ F.fringTop=F.fringTop||{};
    for(const r of st.frings){ const sd=(r.s*rig.side>0)?'l':'r';
      const an=B['foot_'+sd].getWorldPosition(V()), ba=B['ball_'+sd].getWorldPosition(V()); const fd=nrm(ba.clone().sub(an));
      const top=F.fringTop[sd]||(F.fringTop[sd]=V(an.x,4.5,an.z+fd.z*0.04));
      const c=an.clone().add(fd.clone().multiplyScalar(0.05)); let v=nrm(top.clone().sub(c)); const k=nrm(lat.clone().sub(v.clone().multiplyScalar(lat.dot(v))));
      const ctr=c.clone().add(v.clone().multiplyScalar(0.02)); r.ring.position.copy(ctr);
      const zz=nrm(k.clone().cross(v)); r.ring.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(k,v,zz));
      const a=ctr.clone().add(v.clone().multiplyScalar(0.085+GRIP_R.ring)); between(r.strap,a,top); r.buckle.position.copy(a.clone().lerp(top,Math.min(1,0.2/Math.max(0.2,a.distanceTo(top))))); r.buckle.quaternion.copy(r.strap.quaternion); } }
  if(st.db){ ['l','r'].forEach((sd,i)=>{ const g=closeOnHandAxis(rig,sd,GRIP_R.db); const d=st.db[i]; d.position.copy(g.c); d.quaternion.setFromUnitVectors(X,g.k); }); }
  if(st.bb){
    if(M.kind==='hand'&&st.hold){ const h=st.hold; st.bb.position.copy(h.c); st.bb.quaternion.setFromUnitVectors(X,h.lat); }
    else { const hl=B.hand_l.getWorldPosition(V()), hr=B.hand_r.getWorldPosition(V());
      let c, ax=nrm(hl.clone().sub(hr));
      if(st.barMode==='back'){ const sh=B.upperarm_l.getWorldPosition(V()).add(B.upperarm_r.getWorldPosition(V())).multiplyScalar(.5); const back=V(0,0,-1).applyQuaternion(rig.base.quaternion); c=sh.add(back.multiplyScalar(0.08)).add(V(0,0.04,0)); ax=lat; }
      else if(st.barMode==='hip'){ c=B.pelvis.getWorldPosition(V()).add(V(0,0,1).applyQuaternion(rig.base.quaternion).multiplyScalar(0.16)); ax=lat; }
      else { // Stange durch beide Griffzentren, Finger umschließen sie
        const cl=gripCenter(rig,'l',GRIP_R.barbell), cr=gripCenter(rig,'r',GRIP_R.barbell); ax=nrm(cl.clone().sub(cr)); c=cl.clone().add(cr).multiplyScalar(.5);
        wrapFingers(rig,'l',c,ax,GRIP_R.barbell); wrapFingers(rig,'r',c,ax,GRIP_R.barbell); }
      st.bb.position.copy(c); st.bb.quaternion.setFromUnitVectors(X,ax); }
  }
  if(st.kb&&st.hold){ st.kb.position.copy(st.hold.c).add(V(0,0.02,0)); }
  if(st.block){ const sd=rig.side>0?'r':'l'; const h=B['hand_'+sd].getWorldPosition(V()); st.block.position.copy(h).add(V(0,-0.08,0)); st.blockW.position.copy(h).add(V(0,-0.42,0)); }
}

// ---------- Laufzeit: ein gemeinsamer Renderer, wird in den aktiven Platz gehängt
const RT={ready:null,r:null,scene:null,cam:null,ex:null,F:null,el:null,raf:0,t0:0,yaw:null,cache:new Map(),dpr:Math.min(2,window.devicePixelRatio||1)};
function setupScene(){
  const r=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:!!window.__RF3D_TEST});
  r.setPixelRatio(RT.dpr); r.outputColorSpace=THREE.SRGBColorSpace; r.shadowMap.enabled=true; r.shadowMap.type=THREE.VSMShadowMap; r.setClearColor(0xE9E9EA);
  r.domElement.className='rf3d-cv';
  RT.r=r;
}
function newScene(){
  const scene=new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff,0xc9c2bb,1.55));
  const sun=new THREE.DirectionalLight(0xffffff,2.1); sun.position.set(1.6,4.2,2.4); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-2.4,right:2.4,top:3.2,bottom:-2,near:.5,far:14}); sun.shadow.bias=-0.0004; sun.shadow.radius=7; sun.shadow.blurSamples=16;
  scene.add(sun);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.ShadowMaterial({opacity:.16})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  const ring=new THREE.Mesh(new THREE.CircleGeometry(1,64),new THREE.MeshBasicMaterial({color:0xDCDCDF})); ring.rotation.x=-Math.PI/2; ring.position.y=-0.001; ring.scale.set(1.25,0.75,1); scene.add(ring);
  return {scene,sun,ring};
}
function stepMotion(F,t){
  const M=F.M, rig=F.rig;
  if(M.kind==='hand'){
    M.fn(rig,t,F);
    if(M.label) return M.label(t);
    const T=M.T, u=((t%T)/T); const [h1,d,h2]=M.seg; let ph=u<h1?0:u<h1+d+h2?1:2;
    return M.labels[Math.min(ph,M.labels.length-1)]||'';
  }
  const fr=genericAt(M,t*1000);
  F.holdT=fr.hold; F.gripMode=M.grip;
  applyKeys(rig,fr.A,fr.B,fr.e,M.G,F);
  return fr.txt;
}
// Gerader Rücken als Standard für alle Übungen (Korrektur-Morph füllt die Lendenmulde, wie im Tuck).
// Ausnahmen: Übungen, bei denen die Wirbelsäule bewusst rund oder hohl wird.
const BACK_FILL_STD=1.15; // so gerade wie im Tuck (gemessen: Abweichung von der Geraden 0,7 cm)
const SPINE_FREE=/Katze Kuh|Cat Cow|Spine Waves|Spinal Wave|Wirbelsäulen|Jefferson|Brücke|Bridge|Rückbeuge|Kobra|Cobra|Skorpion|Superman|Schiffchen|Crunch|Sit-?Ups?|Klappmesser|Sitzende Vorbeuge|^Kind$|Kniesitz Stretch|Butterfly Reverse|^Schmetterling$|APT zu PPT/;
// Bodenschutz für alle Übungen: Knie, Fuß und Zehen dringen nie in den Boden ein (Knie wird angehoben, Fuß/Zehen abgerollt)
const FLOOR={knee:0.055, ball:0.022, toe:0.012, heel:0.06};
function floorGuard(rig){
  const B=rig.bones; let changed=false;
  for(const sd of ['l','r']){
    const hp=B['thigh_'+sd].getWorldPosition(V()), kn=B['calf_'+sd].getWorldPosition(V()), an=B['foot_'+sd].getWorldPosition(V());
    if(kn.y<FLOOR.knee&&hp.y>FLOOR.knee){ const Lt=hp.distanceTo(kn); const h=V(kn.x-hp.x,0,kn.z-hp.z); const dy=FLOOR.knee-hp.y; const hl=Math.sqrt(Math.max(0,Lt*Lt-dy*dy)); const k2=hp.clone().add(h.lengthSq()>1e-8?h.normalize().multiplyScalar(hl):V()).add(V(0,dy,0));
      aim(B['thigh_'+sd],B['calf_'+sd],k2); const kn2=B['calf_'+sd].getWorldPosition(V()); const Ls=kn.distanceTo(an); let tg=an.clone(); tg.y=Math.max(tg.y,FLOOR.heel); const d=tg.sub(kn2); if(d.y<0&&Math.abs(d.y)>Ls*0.98) d.y=-Ls*0.98; aim(B['calf_'+sd],B['foot_'+sd],kn2.clone().add(nrm(d).multiplyScalar(Ls))); changed=true; }
    // Fuß abrollen: Zehenballen und Zehenspitze über den Boden drehen (um das Sprunggelenk)
    for(const [bn,lim] of [['ball_'+sd,FLOOR.ball],['ball_leaf_'+sd,FLOOR.toe]]){ const a=B['foot_'+sd].getWorldPosition(V()); const p=B[bn].getWorldPosition(V()); if(p.y>=lim||a.y<lim) continue;
      const r=p.clone().sub(a); const L=r.length(); const hy=lim-a.y; if(Math.abs(hy)>=L) continue; const hor=V(r.x,0,r.z); const want=(hor.lengthSq()>1e-8?hor.normalize():V(0,0,1)).multiplyScalar(Math.sqrt(L*L-hy*hy)).add(V(0,hy,0));
      const q=Q().setFromUnitVectors(nrm(r),nrm(want)); rotW(B['foot_'+sd],q); changed=true; }
  }
  return changed;
}
function frame(F,t){
  const txt=stepMotion(F,t); if(!F.spineFree) setBackFill(F.rig,BACK_FILL_STD); floorGuard(F.rig); updateProps(F,F.M,F.rig);
  return txt;
}
function computeFraming(F){
  const M=F.M; const T=M.kind==='hand'?M.T:M.total/1000; const mn=V(1e9,1e9,1e9), mx=V(-1e9,-1e9,-1e9);
  const BN=M.close?['hand_l','hand_r','lowerarm_l','lowerarm_r','middle_03_l','middle_03_r','index_03_l','pinky_03_r']:['Head','hand_l','hand_r','ball_leaf_l','ball_leaf_r','pelvis','calf_l','calf_r','lowerarm_l','lowerarm_r'];
  for(let i=0;i<28;i++){ frame(F,T*i/28+0.001); for(const n of BN){ const w=F.rig.bones[n].getWorldPosition(V()); mn.min(w); mx.max(w);} }
  if(M.props&&M.props.hangboard3d) mx.y=Math.max(mx.y,boardGeo(F.rig).EY+0.35);
  if(M.close){ mn.sub(V(.12,.12,.12)); mx.add(V(.12,.12,.12)); } else { mn.y=Math.min(mn.y,0); mx.y+=0.14; }
  if(M.G&&!(M.props&&M.props.rings)) mx.y=Math.max(mx.y,M.G.y+0.12);
  if(M.kind==='hand'&&(M.fn===frontLever||M.fn===backLever)) mx.y=Math.max(mx.y,2.6);
  const c=mn.clone().add(mx).multiplyScalar(.5);
  const ext=V().subVectors(mx,mn);
  // Blickrichtung: seitliche Abläufe eher von der Seite, frontale eher von vorne
  const frontal = M.kind==='generic' ? M.steps.filter(s=>s.k.mode==='F').length>M.steps.length/2 : !!M.pull;
  const flag = M.props&&M.props.pole;
  const wall = M.props&&(M.props.campus||M.props.climbwall);
  F.yaw0 = wall?150: flag?8: frontal?24: M.kind==='hand'&&M.fn===squat?34 : 62;
  F.box={c,ext};
  if(M.yaw!=null) F.yaw0=M.yaw;
  if(M.track){ F.box.ext=V(1.3,2.45,1.1); F.trackC=c.clone(); }
}
function applyFocus(F,snap){
  const B=F.rig.bones; const k=snap?1:0.3;
  if(RT.focus){ if(!F.box0) F.box0={c:F.box.c.clone(),ext:F.box.ext.clone()};
    if(RT.focus==='hands'){ const hm=B.middle_01_l.getWorldPosition(V()).add(B.middle_01_r.getWorldPosition(V())).multiplyScalar(.5); F.box.c.lerp(hm,k); F.box.ext.set(0.55,0.45,0.55); }
    else { const pts=['Head','hand_l','hand_r','ball_leaf_l','ball_leaf_r','pelvis','calf_l','calf_r','lowerarm_l','lowerarm_r','upperarm_l','upperarm_r'].map(n=>B[n].getWorldPosition(V()));
      const mn=pts.reduce((a,p)=>a.min(p),pts[0].clone()), mx=pts.reduce((a,p)=>a.max(p),pts[0].clone());
      F.box.c.lerp(mn.clone().add(mx).multiplyScalar(.5),k); const ex=mx.sub(mn).addScalar(0.35); F.box.ext.lerp(ex,k); } }
  else { if(F.box0){ F.box.c.copy(F.box0.c); F.box.ext.copy(F.box0.ext); F.box0=null; } if(F.M.track){ F.box.c.lerp(trackCenter(F),snap?1:0.07); } }
}
// ---------- Verdeckende Geräte (Wand, Board, Hantelscheiben): automatisch oder manuell transparent
function addOcc(F,obj,P,N,mode){ (F.occ||(F.occ=[])).push({obj,P,N,mode:mode||'plane',on:false}); }
function ghostObj(o,on){ o.traverse(m=>{ if(!m.isMesh) return; if(m.material&&m.material.side===THREE.BackSide){ m.visible=!on; return; }
  if(on&&!m.userData.mat0){ m.userData.mat0=m.material; const g=m.material.clone(); g.transparent=true; g.opacity=0.16; g.depthWrite=false; m.material=g; }
  else if(!on&&m.userData.mat0){ m.material=m.userData.mat0; m.userData.mat0=null; } }); }
function updateOcc(F){ if(!F.occ) return; const cp=F.cam.position, c=F.box.c;
  for(const o of F.occ){ let on;
    if(RT.ghost===true||RT.ghost===false) on=RT.ghost;
    else if(o.mode==='side'){ const d=cp.clone().sub(c).setY(0).normalize(); on=Math.abs(d.x)>0.55; }
    else on=cp.clone().sub(o.P).dot(o.N)<-0.25; // Kamera deutlich hinter der Wand
    if(on!==o.on){ ghostObj(o.obj,on); o.on=on; } } }
// Sonne folgt dem Motiv; Schattenkamera eng um die Szene → weiche, verankerte Schatten. Bei Wandgeräten Licht von vorne, damit der Schatten auf Wand/Board fällt
function fitSun(F){ const d=(F.M.sun?V(...F.M.sun):V(1.6,4.2,2.4)); const c=F.box.c.clone(); c.y=Math.max(0,c.y-0.4);
  F.sun.position.copy(c).add(d); F.sun.target.position.copy(c); F.sun.target.updateMatrixWorld();
  const r=Math.max(1.6,F.box.ext.length()*0.75+0.6); const sc=F.sun.shadow.camera; if(sc.right!==r){ Object.assign(sc,{left:-r,right:r,top:r,bottom:-r,near:0.5,far:d.length()+r*2+2}); sc.updateProjectionMatrix(); } }
// ---------- QA-Messung am gerenderten (geskinnten) Mesh
// Rückenprofil: pro Abschnitt entlang Hüfte→Schulter der am weitesten dorsal liegende Vertex; Abweichung von der Geraden = Buckel/Knick.
// Luft: kleinster Abstand zwischen Oberschenkel-Vertices (außerhalb der Hüftbeuge) und Rumpf-Vertices der Bauchseite.
// QA: wie gut umschließt die Hand eine Achse? Abstand Griffzentrum↔Achse, Fingerglieder↔Stangenoberfläche (negativ = eingedrungen)
function gripCheck(F,which){ const rig=F.rig,B=rig.bones,out={};
  const ax={pull:()=>[BAR,X,GRIP_R.bar],bench:()=>[F.st.barPos,X,GRIP_R.barbell]}[which];
  for(const sd of ['l','r']){ let A,a,r;
    if(which==='dips'){ const x=B['hand_'+sd].getWorldPosition(V()).x; A=V(Math.sign(x)*PB.x,PB.y,0); a=Z; r=GRIP_R.pbar; }
    else if(which==='ring'){ const g=closeOnHandAxis(rig,sd,GRIP_R.ring); A=g.c; a=g.k; r=GRIP_R.ring; }
    else [A,a,r]=ax();
    const c=gripCenter(rig,sd,r); const pts=[]; for(const f of FING) for(const j of ['02','03','04_leaf']) pts.push(_axisDist(B[f+'_'+j+'_'+sd].getWorldPosition(V()),A,a)-r-FING_R);
    const tip=_axisDist(B['thumb_04_leaf_'+sd].getWorldPosition(V()),A,a)-r-FING_R;
    out[sd]={perFinger:FING.map(f=>['02','03','04_leaf'].map(j=>+((_axisDist(B[f+'_'+j+'_'+sd].getWorldPosition(V()),A,a)-r-FING_R)*1000).toFixed(0)).join('/')).join(' '),zentrumMm:+(_axisDist(c,A,a)*1000).toFixed(1),fingerMinMm:+(Math.min(...pts)*1000).toFixed(1),fingerMaxMm:+(Math.max(...pts)*1000).toFixed(1),daumenMm:+(tip*1000).toFixed(1)}; }
  return out; }
function measureBody(F){
  const rig=F.rig; rig.base.updateMatrixWorld(true); let mesh=null; rig.root.traverse(o=>{ if(o.isSkinnedMesh&&o.material&&o.material.side!==THREE.BackSide&&!mesh&&o.geometry.attributes.cloth) mesh=o; });
  const g=mesh.geometry, sI=g.attributes.skinIndex, sW=g.attributes.skinWeight, names=mesh.skeleton.bones.map(b=>b.name); mesh.skeleton.update();
  const fr=bodyFrame(rig), B=rig.bones, W=n=>B[n].getWorldPosition(V());
  const H=fr.hp, Lb=fr.sh.clone().sub(H).length(); const P=V(), out={back:[],thigh:[],belly:[]};
  for(let i=0;i<g.attributes.position.count;i++){
    let best=0,bw=0; for(let k=0;k<4;k++){ const w=sW.getComponent(i,k); if(w>bw){bw=w;best=sI.getComponent(i,k);} } const bn=names[best];
    mesh.getVertexPosition(i,P); P.applyMatrix4(mesh.matrixWorld); const d=P.clone().sub(H); const t=d.dot(fr.u)/Lb, cc=d.dot(fr.c), la=d.dot(fr.lat);
    if(/^(pelvis|spine_0[123])$/.test(bn)||/^thigh_/.test(bn)&&cc<0&&t>-0.12){ if(Math.abs(la)<0.20) out.back.push([t,cc]); }
    if(/^(pelvis|spine_0[123])$/.test(bn)&&cc>0) out.belly.push(P.clone());
    if(/^thigh_/.test(bn)){ const sd=bn.slice(-1); const h0=W('thigh_'+sd), k0=W('calf_'+sd); const ax=k0.clone().sub(h0); const L=ax.length(); const s=P.clone().sub(h0).dot(ax)/(L*L); if(s>=0.45&&s<=0.95) out.thigh.push(P.clone()); }
  }
  // Rückenprofil (dorsal = -c), Abschnitte t in [-0.12, 1.0]; Gerade durch das Profil (kleinste Quadrate) → max. Abweichung + Neigung in Welt
  const N=14, prof=[]; for(let j=0;j<N;j++){ const a=-0.12+j*(1.12/N), b=a+1.12/N; let m=Infinity; for(const [t,c] of out.back) if(t>=a&&t<b&&c<m) m=c; if(m<Infinity) prof.push([(a+b)/2*Lb,m]); }
  const n=prof.length, mx=prof.reduce((s,p)=>s+p[0],0)/n, my=prof.reduce((s,p)=>s+p[1],0)/n; let sxy=0,sxx=0; for(const [x,y] of prof){ sxy+=(x-mx)*(y-my); sxx+=(x-mx)**2; } const k=sxy/sxx;
  let dev=0,devT=0,rms=0; for(const [x,y] of prof){ const e=(y-(my+k*(x-mx)))/Math.sqrt(1+k*k); rms+=e*e; if(Math.abs(e)>Math.abs(dev)){dev=e;devT=x/Lb;} } rms=Math.sqrt(rms/n);
  const dirW=fr.u.clone().add(fr.c.clone().multiplyScalar(k)).normalize(); const backDeg=Math.asin(THREE.MathUtils.clamp(Math.abs(dirW.y),0,1))*180/Math.PI*(Math.sign(dirW.y*fr.u.y)||1);
  let gap=Infinity; for(const a of out.thigh) for(const b of out.belly){ const q=a.distanceTo(b); if(q<gap) gap=q; }
  const ang=(a,b)=>Math.acos(THREE.MathUtils.clamp(a.dot(b),-1,1))*180/Math.PI;
  const res={hipY:H.y, shY:fr.sh.y, lineDeg:Math.asin(THREE.MathUtils.clamp(fr.u.y,-1,1))*180/Math.PI, backDeg, backRmsCm:rms*100, backDevCm:dev*100, backDevAt:devT, gapCm:gap*100, prof:prof.map(([x,c])=>[+(x/Lb).toFixed(2),+(c*100).toFixed(1)])};
  for(const sd of ['l','r']){ const th=W('calf_'+sd).sub(W('thigh_'+sd)).normalize(), sh=W('foot_'+sd).sub(W('calf_'+sd)).normalize();
    res['hip_'+sd]=ang(th,fr.u.clone().negate()); res['knee_'+sd]=ang(th,sh); }
  return res;
}
function trackCenter(F){ const B=F.rig.bones; const pts=['Head','pelvis','hand_l','hand_r','foot_l','foot_r'].map(n=>B[n].getWorldPosition(V()));
  const mn=pts.reduce((a,p)=>a.min(p),pts[0].clone()), mx=pts.reduce((a,p)=>a.max(p),pts[0].clone()); return mn.add(mx).multiplyScalar(.5); }
function camFor(F,w,h){
  const a=F.yaw*D2R, fov=24*D2R, asp=w/h;
  const {c,ext}=F.box;
  const horiz=Math.abs(Math.cos(a))*ext.z+Math.abs(Math.sin(a))*ext.x;   // grob projizierte Breite
  const horiz2=Math.abs(Math.sin(a))*ext.z+Math.abs(Math.cos(a))*ext.x;
  const needH=ext.y+0.35, needW=Math.max(horiz,horiz2)+0.35;
  const d=Math.max(needH/(2*Math.tan(fov/2)), needW/(2*Math.tan(fov/2)*asp))*1.02+0.4;
  F.cam.fov=24; F.cam.aspect=asp; F.cam.updateProjectionMatrix();
  F.cam.position.set(c.x-Math.sin(a)*d, c.y+d*(F.M.camH??0.10), c.z+Math.cos(a)*d); F.cam.lookAt(c);
}
async function ensure(){
  if(RT.ready) return RT.ready;
  RT.ready=(async()=>{
    const dir=(window.RF_CONFIG&&window.RF_CONFIG.model3d)||'media3d/';
    [gBody,gHair]=await Promise.all([loadGL(dir+'male.json'),loadGL(dir+'hair.json')]);
    setupScene();
  })();
  return RT.ready;
}
function prepare(ex){
  if(RT.cache.has(ex.name)) return RT.cache.get(ex.name);
  const sc=newScene(); const rig=makeFigure(); sc.scene.add(rig.base);
  const F={rig,scene:sc.scene,sun:sc.sun,cam:new THREE.PerspectiveCamera(24,4/3,.1,60),yaw:0,ex};
  F.M=chooseMotion(ex,rig); F.opt=F.M.opt; F.spineFree=SPINE_FREE.test(ex.name)||!!F.M.spineFree;
  setupProps(sc.scene,F,F.M,rig);
  computeFraming(F); F.yaw=F.yaw0;
  sc.ring.position.set(F.box.c.x,-0.001,F.box.c.z);
  sc.sun.target.position.copy(F.box.c).setY(0); sc.scene.add(sc.sun.target); sc.sun.position.copy(F.box.c).add(V(1.6,4.2,2.4));
  if(RT.cache.size>6){ const k=RT.cache.keys().next().value; RT.cache.delete(k); }
  RT.cache.set(ex.name,F); return F;
}
function loop(now){
  RT.raf=requestAnimationFrame(loop);
  const F=RT.F, el=RT.el; if(!F||!el) return;
  if(!el.isConnected){ RT.el=null; RT.F=null; return; }
  if(document.hidden) return;
  if(now-RT.last<30) return; RT.last=now;
  const w=el.clientWidth||300, h=el.clientHeight||225;
  if(RT.w!==w||RT.h!==h){ RT.r.setSize(w,h,false); RT.w=w; RT.h=h; }
  const dt0=RT.prev?Math.min(0.1,(now-RT.prev)/1000):0; RT.prev=now; if(!RT.paused) RT.tacc+=dt0*(RT.speed||1);
  const t=RT.tacc;
  const txt=frame(F,t);
  applyFocus(F,false);
  if(RT.drag==null) F.yaw+=(F.yawT-F.yaw)*0.12;
  camFor(F,w,h); updateOcc(F); fitSun(F);
  RT.r.render(F.scene,F.cam);
  if(RT.lbl&&RT.lbl._t!==txt){ RT.lbl.textContent=txt||''; RT.lbl._t=txt; }
}
async function mount(el,ex){
  try{ await ensure(); }catch(e){ console.warn('3D nicht verfügbar',e); return false; }
  if(!el.isConnected) return false;
  const F=prepare(ex);
  if(RT.ex!==ex.name){ RT.t0=performance.now(); RT.tacc=0; RT.prev=0; RT.ex=ex.name; F.yaw=F.yawT=F.yaw0; }
  else F.yawT=F.yaw;
  RT.F=F; RT.el=el;
  const cv=RT.r.domElement; el.appendChild(cv);
  let lbl=el.querySelector('.rf3d-lbl'); if(!lbl){ lbl=document.createElement('div'); lbl.className='rf3d-lbl'; el.appendChild(lbl); } RT.lbl=lbl; lbl._t=null;
  el.classList.add('on');
  RT.w=0; RT.last=0;
  if(!cv._drag){ cv._drag=1;
    cv.addEventListener('pointerdown',e=>{RT.drag=e.clientX;});
    cv.addEventListener('pointermove',e=>{ if(RT.drag==null||!RT.F) return; RT.F.yaw-=(e.clientX-RT.drag)*0.5; RT.F.yawT=RT.F.yaw; RT.drag=e.clientX; });
    const end=()=>{RT.drag=null;}; cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end); cv.addEventListener('pointerleave',end);
  }
  if(!RT.raf) RT.raf=requestAnimationFrame(loop);
  return true;
}
// Testhilfe: Standbild einer Übung zu Zeit t
async function still(ex,t,w=480,h=360,yaw){
  await ensure(); const F=prepare(ex); F.yaw=yaw!=null?yaw:F.yaw0;
  RT.r.setSize(w,h,false); RT.w=w; RT.h=h;
  const txt=frame(F,t); applyFocus(F,true); camFor(F,w,h); updateOcc(F); fitSun(F); RT.r.render(F.scene,F.cam);
  return {url:RT.r.domElement.toDataURL('image/jpeg',.85),txt,kind:F.M.kind,period:F.M.kind==='hand'?F.M.T:F.M.total/1000};
}
function thumbTime(M){
  if(M.tl) return M.tl.keyT();
  if(M.kind==='hand'){ const [h1,d,h2]=M.seg; return M.T*(h1+d+h2/2); }
  const st=M.steps; const i=Math.min(1,st.length-1); let t=0; for(let j=0;j<i;j++) t+=st[j].mv+st[j].hold; t+=st[i].mv+Math.min(300,st[i].hold/2); return t/1000;
}
async function thumb(ex,w=400,h=300,yaw){ await ensure(); const F=prepare(ex); return still(ex,thumbTime(F.M),w,h,yaw); }
function setYaw(d){ if(RT.F){ RT.F.yawT=d==null?RT.F.yaw0:d; } }
function period(){ const M=RT.F&&RT.F.M; return M?(M.kind==='hand'?M.T:M.total/1000):0; }
window.RF3D={mount,still,ensure,thumb,setYaw,
  setSpeed(k){ RT.speed=k; }, setFocus(f){ RT.focus=f; }, setGhost(g){ RT.ghost=g; }, _int:{prepare,frame,bodyFrame,ensure,measure:measureBody,gripCheck}, setPaused(b){ RT.paused=!!b; }, seek(f){ RT.tacc=f*period(); }, info(){ return {t:RT.tacc||0,period:period()}; }};
