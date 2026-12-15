import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { toonify, toonMaterial, ink } from "../render/anime.js";
import { heightAt } from "./ForestRuins.js";

const BASE=import.meta.env.BASE_URL,loader=new GLTFLoader();
const load=path=>new Promise(res=>loader.load(BASE+"assets/"+path,res,undefined,e=>{console.warn("No se pudo cargar "+path,e);res(null);}));
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;

// Mide el modelo y devuelve la transformación que lo deja con la altura pedida y apoyado en y=0.
function fit(gltf,height){
  const model=gltf.scene;model.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),k=height/Math.max(size.y,.001);
  return new THREE.Matrix4().makeScale(k,k,k).multiply(new THREE.Matrix4().makeTranslation(-c.x,-b.min.y,-c.z));
}
// Una sola InstancedMesh por pieza (y su contorno): cientos de árboles con pocas llamadas de dibujo.
function instanced(group,gltf,height,placements,{shadows=true,outline=.05}={}){
  if(!gltf||!placements.length)return;
  const F=fit(gltf,height),k=F.elements[0],P=new THREE.Matrix4(),M=new THREE.Matrix4();
  gltf.scene.traverse(o=>{
    if(!o.isMesh)return;
    const mat=o.material.type==="MeshStandardMaterial"?toonMaterial(o.material):o.material;
    const part=new THREE.InstancedMesh(o.geometry,mat,placements.length),line=new THREE.InstancedMesh(o.geometry,ink(outline/k),placements.length);
    placements.forEach((p,i)=>{P.compose(p.pos,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.rot),new THREE.Vector3(p.s,p.s,p.s));M.copy(P).multiply(F).multiply(o.matrixWorld);part.setMatrixAt(i,M);line.setMatrixAt(i,M);});
    part.frustumCulled=line.frustumCulled=false;part.castShadow=shadows;part.receiveShadow=true;group.add(part,line);
  });
}

export async function populateNature(scene,region){
  const group=new THREE.Group(),mixers=[];scene.add(group);
  const names=["tree_single_A","tree_single_B","trees_A_large","trees_B_large","trees_A_medium","rock_single_A","rock_single_B","rock_single_C","rock_single_D","rock_single_E","hills_A_trees","hills_B_trees","hills_C_trees","mountain_A_grass","mountain_B_grass_trees","mountain_C_grass_trees","building_home_A_blue","building_home_B_red","building_well_blue","tent","cloud_big","cloud_small"];
  const [fox,knight,barbarian,...rest]=await Promise.all([load("models/Fox.glb"),load("models/Knight.glb"),load("models/Barbarian.glb"),...names.map(n=>load(`world/${n}.gltf`))]);
  const A=Object.fromEntries(names.map((n,i)=>[n,rest[i]]));
  if(!A.tree_single_A&&!A.rock_single_A)return null;
  // Se ocultan los árboles, arbustos, rocas y montañas geométricas del mapa original.
  region.group.traverse(o=>{if(o.isInstancedMesh||(o.geometry?.type==="ConeGeometry"&&o.geometry.parameters.radius>=8))o.visible=false;});

  const R=seeded(11),ok=(x,z)=>Math.hypot(x,z)>16&&Math.abs(x)>7&&Math.hypot(x-34,z+24)>15&&Math.hypot(x,z+72)>16&&Math.hypot(x+38,z+34)>14;
  const spots=(n,fn=ok,r=105)=>{const out=[];for(let t=0;out.length<n&&t<n*30;t++){const x=(R()*2-1)*r,z=(R()*2-1)*r;if(fn(x,z))out.push({pos:new THREE.Vector3(x,heightAt(x,z),z),rot:R()*6.28,s:.75+R()*.6});}return out;};
  const ring=(n,r0,r1,y=0)=>Array.from({length:n},(_,i)=>{const a=i/n*6.283+R()*.2,r=r0+R()*(r1-r0);return{pos:new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r),rot:R()*6.28,s:.85+R()*.5};});
  const split=(list,k)=>list.filter((_,i)=>i%k===0);
  const trees=spots(190);
  instanced(group,A.tree_single_A,9,split(trees,3));
  instanced(group,A.tree_single_B,8,trees.filter((_,i)=>i%3===1));
  instanced(group,A.trees_A_large,11,trees.filter((_,i)=>i%6===2));
  instanced(group,A.trees_B_large,11,trees.filter((_,i)=>i%6===5));
  instanced(group,A.trees_A_medium,8,spots(26));
  const rocks=spots(110,ok,110);
  ["rock_single_A","rock_single_B","rock_single_C","rock_single_D","rock_single_E"].forEach((n,i)=>instanced(group,A[n],1.6,rocks.filter((_,j)=>j%5===i)));
  instanced(group,A.hills_A_trees,16,ring(16,118,128),{shadows:false});instanced(group,A.hills_B_trees,16,ring(16,120,130),{shadows:false});instanced(group,A.hills_C_trees,18,ring(14,124,134),{shadows:false});
  instanced(group,A.mountain_A_grass,46,ring(10,150,170),{shadows:false,outline:.12});instanced(group,A.mountain_B_grass_trees,52,ring(9,155,175),{shadows:false,outline:.12});instanced(group,A.mountain_C_grass_trees,58,ring(9,160,180),{shadows:false,outline:.12});

  // Aldea.
  const hy=heightAt(-38,-34),v=(x,z,r=0,s=1)=>({pos:new THREE.Vector3(x,heightAt(x,z),z),rot:r,s});
  instanced(group,A.building_home_A_blue,7,[v(-38,-34,.5),v(-46,-26,.9)]);instanced(group,A.building_home_B_red,7,[v(-30,-40,-.4)]);
  instanced(group,A.building_well_blue,3,[v(-37,-26)]);instanced(group,A.tent,4,[v(-28,-30,2.6)]);
  const live=[];
  const spawn=(gltf,h,x,z,clipRe,rot=0)=>{
    if(!gltf)return null;
    const holder=new THREE.Group(),model=clone(gltf.scene);model.updateMatrixWorld(true);
    const b=new THREE.Box3().setFromObject(model),k=h/Math.max(b.getSize(new THREE.Vector3()).y,.001);
    model.scale.setScalar(k);model.position.y=-b.min.y*k;toonify(model,{outline:.04/k});
    model.traverse(o=>{if(o.isMesh)o.castShadow=true;});
    holder.add(model);holder.position.set(x,heightAt(x,z),z);holder.rotation.y=rot;group.add(holder);
    const mixer=new THREE.AnimationMixer(model),clip=gltf.animations.find(a=>clipRe.test(a.name))||gltf.animations[0];
    if(clip)mixer.clipAction(clip).play();mixers.push(mixer);return holder;
  };
  // Aldeanos y zorros.
  spawn(knight,2.7,-34,-30,/idle/i,.8);spawn(barbarian,2.9,-41,-30,/idle/i,-.6);
  for(let i=0;i<5;i++){const x=R()*120-60,z=R()*120-60;if(!ok(x,z))continue;const f=spawn(fox,1.1,x,z,/walk/i);if(f)live.push({f,tx:x,tz:z,wait:0});}

  // Nubes a la deriva.
  const clouds=[];
  for(const [name,h,n] of [["cloud_big",16,7],["cloud_small",10,8]]){
    const g=A[name];if(!g)continue;const F=fit(g,h);
    for(let i=0;i<n;i++){const c=new THREE.Group();g.scene.traverse(o=>{if(!o.isMesh)return;const m=new THREE.Mesh(o.geometry,new THREE.MeshBasicMaterial({map:o.material.map,color:0xffffff,fog:false}));m.applyMatrix4(F.clone().multiply(o.matrixWorld));c.add(m);});c.position.set(R()*360-180,62+R()*28,R()*360-180);c.scale.setScalar(1.5+R()*1.5);group.add(c);clouds.push(c);}
  }
  return{update(dt){
    mixers.forEach(m=>m.update(dt));
    for(const c of clouds){c.position.x+=dt*1.6;if(c.position.x>190)c.position.x=-190;}
    for(const a of live){
      const p=a.f.position,dx=a.tx-p.x,dz=a.tz-p.z,d=Math.hypot(dx,dz);
      if(d<1){a.wait-=dt;if(a.wait<=0){a.tx=THREE.MathUtils.clamp(p.x+(Math.random()-.5)*30,-100,100);a.tz=THREE.MathUtils.clamp(p.z+(Math.random()-.5)*30,-100,100);a.wait=Math.random()*3;}continue;}
      p.x+=dx/d*1.7*dt;p.z+=dz/d*1.7*dt;p.y=heightAt(p.x,p.z);
      a.f.rotation.y+=Math.atan2(Math.sin(Math.atan2(dx,dz)-a.f.rotation.y),Math.cos(Math.atan2(dx,dz)-a.f.rotation.y))*Math.min(1,6*dt);
    }
  }};
}
