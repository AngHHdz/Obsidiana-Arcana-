import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { toonify } from "../render/anime.js";
import { terrainHeight } from "../world/ForestRuins.js";

const SPELLS=[
 {name:"Brasa",color:0xff713b,cost:8,damage:22,speed:42,radius:.34},
 {name:"Escarcha",color:0x83e8ff,cost:10,damage:17,speed:34,radius:.42},
 {name:"Rayo",color:0x9deaff,cost:16,damage:38,speed:62,radius:.2},
 {name:"Éter",color:0x8dffc4,cost:14,damage:28,speed:25,radius:.58},
 {name:"Ruptura",color:0xffd36b,cost:22,damage:58,speed:23,radius:.72},
 {name:"Curación",color:0x83ff9b,cost:18,damage:0}
];

export class CombatSystem{
 constructor(scene,player){
  this.scene=scene;this.player=player;this.projectiles=[];this.particles=[];this.beams=[];this.shockwaves=[];this.cooldowns=Array(6).fill(0);
  this.enemyHp=260;this.enemyMaxHp=260;this.enemyAttack=0;this.enemy=this.createEnemy();this.enemy.position.set(0,terrainHeight(0,-35),-35);scene.add(this.enemy);
  this.onCast=e=>{if(e.button===0&&document.pointerLockElement===this.player.canvas)this.cast();};
  this.onKeyCast=e=>{if(e.code==="KeyQ")this.cast();};
  window.addEventListener("mousedown",this.onCast);window.addEventListener("keydown",this.onKeyCast);this.updateBossBar();
 }
 createEnemy(){
  const root=new THREE.Group(),fallback=new THREE.Group(),stone=new THREE.MeshStandardMaterial({color:0x343e40,roughness:.9,metalness:.08}),armor=new THREE.MeshStandardMaterial({color:0x68736a,roughness:.62,metalness:.18}),gold=new THREE.MeshStandardMaterial({color:0x9d8050,roughness:.4,metalness:.55}),glow=new THREE.MeshStandardMaterial({color:0xff633e,emissive:0xc82b14,emissiveIntensity:2.6});
  root.add(fallback);
  const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;fallback.add(m);return m;};
  add(new THREE.DodecahedronGeometry(1.45,1),stone,0,2.05,0,1.05,1.25,.9);add(new THREE.BoxGeometry(2.35,.55,1.25),armor,0,3.05,0);add(new THREE.SphereGeometry(.78,16,12),stone,0,3.85,.08,1,1.1,.9);
  add(new THREE.ConeGeometry(.32,1.05,7),gold,-.48,4.5,-.03).rotation.z=-.42;add(new THREE.ConeGeometry(.32,1.05,7),gold,.48,4.5,-.03).rotation.z=.42;
  for(const side of[-1,1]){add(new THREE.SphereGeometry(.16,12,10),glow,side*.3,3.95,.76);const arm=add(new THREE.DodecahedronGeometry(.68,0),armor,side*1.65,2.15,0,.8,1.45,.85);arm.rotation.z=side*.18;add(new THREE.CylinderGeometry(.35,.5,1.25,7),stone,side*.55,.65,0,.9,1,.9);add(new THREE.BoxGeometry(.52,.22,.65),gold,side*.56,.23,.12);for(let i=0;i<3;i++)add(new THREE.ConeGeometry(.13,.55,5),gold,side*(1.85+i*.12),1.35-i*.18,.22).rotation.z=side*.55;}
  const rune=add(new THREE.TorusGeometry(2.5,.045,8,64),glow,0,1.1,0);rune.rotation.x=Math.PI/2;const rune2=add(new THREE.TorusGeometry(2.9,.025,6,64),gold,0,.22,0);rune2.rotation.x=Math.PI/2;root.userData.rune=rune;
  new GLTFLoader().load("/Obsidiana-Arcana-/assets/models/Skeleton_Warrior.glb",gltf=>{const model=gltf.scene;model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),scale=5.1/Math.max(size.y,.001);model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);model.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});toonify(model,{outline:.04/scale});root.add(model);fallback.visible=false;if(gltf.animations.length){
    root.userData.mixer=new THREE.AnimationMixer(model);root.userData.actions={};
    const find=pattern=>gltf.animations.find(a=>pattern.test(a.name));
    for(const [name,pattern] of Object.entries({idle:/idle|breath/i,walk:/walk|move/i,attack:/attack|strike/i})) {const clip=find(pattern);if(clip)root.userData.actions[name]=root.userData.mixer.clipAction(clip);}
    const initial=root.userData.actions.idle||root.userData.actions.walk||root.userData.mixer.clipAction(gltf.animations[0]);initial.play();root.userData.currentAction=initial;
  }},undefined,e=>console.warn("No se pudo cargar Skeleton_Warrior.glb; se mantiene el guardián alternativo.",e));
  return root;
 }
 cast(){
  const index=(this.player.selectedSpell||1)-1,spell=SPELLS[index];
  if(this.cooldowns[index]>0||this.player.mana<spell.cost||this.player.hp<=0)return;
  this.player.mana-=spell.cost;this.cooldowns[index]=[.35,.8,1.4,2.1,4.2,3.8][index];
  if(index===5){this.player.hp=Math.min(100,this.player.hp+32);this.burst(this.player.root.position.clone().add(new THREE.Vector3(0,1.4,0)),spell.color,22,4);this.flash("VITALIDAD RESTAURADA",spell.color);return;}
  if(index===2){this.castLightning(spell);return;}
  const direction=new THREE.Vector3();this.player.camera.getWorldDirection(direction).normalize();
  const origin=this.player.root.position.clone().add(new THREE.Vector3(0,1.65,0)).addScaledVector(direction,1.25);
  const isIce=index===1,isRupture=index===4,isEther=index===3;
  const radius=isRupture?.72:isIce?.34:.25;
  const geometry=isIce?new THREE.OctahedronGeometry(radius,1):new THREE.SphereGeometry(radius,20,14);
  const coreMat=new THREE.MeshStandardMaterial({color:spell.color,emissive:spell.color,emissiveIntensity:isRupture?1.5:2.8,roughness:.18,metalness:isEther?.42:.08});
  const mesh=new THREE.Mesh(geometry,coreMat);mesh.position.copy(origin);mesh.castShadow=true;
  const aura=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({color:spell.color,transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false}));
  aura.scale.setScalar(isRupture?2.2:1.8);mesh.add(aura);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(isRupture?1.05:.42,.025,6,32),new THREE.MeshBasicMaterial({color:spell.color,transparent:true,opacity:.72,blending:THREE.AdditiveBlending,depthWrite:false}));
  ring.rotation.x=Math.PI/2;mesh.add(ring);
  if(isEther){const second=ring.clone();second.scale.setScalar(1.55);second.rotation.y=.8;mesh.add(second);}
  const light=new THREE.PointLight(spell.color,isRupture?3.2:2.2,7,2);mesh.add(light);
  this.scene.add(mesh);
  this.projectiles.push({mesh,velocity:direction.multiplyScalar(spell.speed),life:isRupture?2.8:2.2,damage:spell.damage,color:spell.color,spell:index,trailTimer:0});
  this.flash(spell.name.toUpperCase(),spell.color);
 }

 // Descarga continua de segmentos ramificados, desde la palma hasta el punto de impacto.
 createLightningGeometry(start,end,seed=1){
  const positions=[],direction=end.clone().sub(start),length=direction.length(),axis=direction.clone().normalize();
  const basisA=new THREE.Vector3().crossVectors(axis,new THREE.Vector3(0,1,0));
  if(basisA.lengthSq()<.01)basisA.set(1,0,0);basisA.normalize();
  const basisB=new THREE.Vector3().crossVectors(axis,basisA).normalize();
  let previous=start.clone();const steps=Math.max(12,Math.ceil(length/1.35)),points=[start.clone()];
  for(let i=1;i<steps;i++){
   const t=i/steps,spread=Math.sin(t*Math.PI)*(.22+length*.012),p=start.clone().lerp(end,t);
   p.addScaledVector(basisA,(Math.random()-.5)*spread*2).addScaledVector(basisB,(Math.random()-.5)*spread*2);
   points.push(p);
  }
  points.push(end.clone());
  for(let i=1;i<points.length;i++){positions.push(...points[i-1].toArray(),...points[i].toArray());}
  // Ramificaciones laterales que nacen de los quiebres principales.
  for(let i=3;i<steps-2;i+=3){
   const base=points[i],side=(Math.random()-.5)*2,up=(Math.random()-.5)*2;
   const tip=base.clone().addScaledVector(basisA,side*(.5+Math.random()*1.4)).addScaledVector(basisB,up*(.5+Math.random()*1.2)).addScaledVector(axis,(Math.random()-.5)*1.4);
   const mid=base.clone().lerp(tip,.55).addScaledVector(basisA,(Math.random()-.5)*.45);
   positions.push(...base.toArray(),...mid.toArray(),...mid.toArray(),...tip.toArray());
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));return geo;
 }
 castLightning(spell){
  const direction=new THREE.Vector3();this.player.camera.getWorldDirection(direction).normalize();
  const origin=new THREE.Vector3();this.player.castHand.getWorldPosition(origin);
  const maxRange=42;let end=origin.clone().addScaledVector(direction,maxRange),hit=false;
  if(this.enemyHp>0){
   const center=this.enemy.position.clone().add(new THREE.Vector3(0,2.25,0)),along=center.clone().sub(origin).dot(direction);
   const closest=origin.clone().addScaledVector(direction,THREE.MathUtils.clamp(along,0,maxRange));
   if(along>0&&along<maxRange&&center.distanceTo(closest)<3.2){end=center;hit=true;}
  }
  const outerGeo=this.createLightningGeometry(origin,end),coreGeo=outerGeo.clone();
  const outer=new THREE.LineSegments(outerGeo,new THREE.LineBasicMaterial({color:0x36bfff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));
  const core=new THREE.LineSegments(coreGeo,new THREE.LineBasicMaterial({color:0xf4ffff,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false}));
  this.scene.add(outer,core);
  const flash=new THREE.PointLight(0x54cfff,5,12,2);flash.position.copy(end);this.scene.add(flash);
  this.beams.push({outer,core,flash,life:.24,max:.24,hit,damage:spell.damage,end:end.clone()});
  if(hit){this.enemyHp=Math.max(0,this.enemyHp-spell.damage);this.burst(end,spell.color,30,5);this.enemy.scale.setScalar(1.08);this.updateBossBar();if(this.enemyHp<=0)this.defeatEnemy();}
  this.flash("DESCARGA ELÉCTRICA",spell.color);
 }
 burst(position,color,count=18,power=3){
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.65,.045,8,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
  ring.rotation.x=Math.PI/2;ring.position.copy(position);ring.position.y=Math.max(position.y,terrainHeight(position.x,position.z)+.08);this.scene.add(ring);
  this.shockwaves.push({mesh:ring,life:.55,max:.55});
  for(let i=0;i<count;i++){
   const size=.035+Math.random()*.075,mesh=new THREE.Mesh(new THREE.SphereGeometry(size,8,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}));
   mesh.position.copy(position);this.scene.add(mesh);
   const velocity=new THREE.Vector3(Math.random()-.5,.15+Math.random()*1.2,Math.random()-.5).normalize().multiplyScalar(power*(.25+Math.random()*.8));
   this.particles.push({mesh,velocity,life:.35+Math.random()*.55,maxLife:.9,gravity:5});
  }
 }
 hitEnemy(projectile){
  if(this.enemyHp<=0)return false;const target=this.enemy.position.clone().add(new THREE.Vector3(0,2.1,0));if(projectile.mesh.position.distanceTo(target)>2.65)return false;
  this.enemyHp=Math.max(0,this.enemyHp-projectile.damage);this.burst(target,projectile.color,projectile.spell===4?38:18,projectile.spell===4?7:4);this.enemy.scale.setScalar(1.08);this.updateBossBar();if(this.enemyHp<=0)this.defeatEnemy();return true;
 }
 defeatEnemy(){this.scene.remove(this.enemy);document.querySelector("#objective strong").textContent="Guardián derrotado · Santuario liberado";this.flash("GUARDIÁN DERROTADO",0xffd36b);}
 updateBossBar(){const ratio=Math.max(0,this.enemyHp/this.enemyMaxHp),meter=document.querySelector("#boss-meter"),value=document.querySelector("#boss-value");if(meter)meter.style.width=(ratio*100)+"%";if(value)value.textContent=Math.ceil(ratio*100)+"%";}
 flash(text,color){const el=document.querySelector("#toast");if(!el)return;el.textContent=text;el.style.color="#"+color.toString(16).padStart(6,"0");el.classList.add("show");clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>el.classList.remove("show"),850);}
 update(dt){
  this.cooldowns=this.cooldowns.map(v=>Math.max(0,v-dt));
  if(this.enemyHp>0){if(this.enemy.userData.mixer)this.enemy.userData.mixer.update(dt);this.enemy.userData.rune.rotation.z+=dt*.55;const faceYaw=Math.atan2(this.player.root.position.x-this.enemy.position.x,this.player.root.position.z-this.enemy.position.z);let turn=((faceYaw-this.enemy.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;this.enemy.rotation.y+=turn*(1-Math.exp(-4*dt));this.enemy.scale.lerp(new THREE.Vector3(1,1,1),Math.min(1,dt*8));const delta=this.player.root.position.clone().sub(this.enemy.position);delta.y=0;const distance=delta.length();if(distance>5.2){delta.normalize();this.enemy.position.addScaledVector(delta,Math.min(distance-5.2,dt*1.7));if(this.enemy.userData.actions?.walk&&this.enemy.userData.currentAction!==this.enemy.userData.actions.walk){const next=this.enemy.userData.actions.walk;next.reset().fadeIn(.2).play();this.enemy.userData.currentAction?.fadeOut(.2);this.enemy.userData.currentAction=next;}}else if(this.enemy.userData.actions?.idle&&this.enemy.userData.currentAction!==this.enemy.userData.actions.idle){const next=this.enemy.userData.actions.idle;next.reset().fadeIn(.2).play();this.enemy.userData.currentAction?.fadeOut(.2);this.enemy.userData.currentAction=next;}this.enemy.position.y=terrainHeight(this.enemy.position.x,this.enemy.position.z);if(distance<=5.2){this.enemyAttack-=dt;if(this.enemyAttack<=0){this.enemyAttack=1.15;this.player.hp=Math.max(0,this.player.hp-8);this.burst(this.player.root.position.clone().add(new THREE.Vector3(0,1,0)),0xff6a48,9,2.5);}}}
  for(let i=this.projectiles.length-1;i>=0;i--){
   const p=this.projectiles[i];p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.rotation.x+=dt*2.1;p.mesh.rotation.y+=dt*2.8;p.life-=dt;p.trailTimer-=dt;
   const aura=p.mesh.children[0];if(aura)aura.scale.setScalar(1.55+Math.sin(performance.now()*.018)*.18);
   if(p.trailTimer<=0){p.trailTimer=.045;const trail=new THREE.Mesh(new THREE.SphereGeometry(.045+Math.random()*.035,7,6),new THREE.MeshBasicMaterial({color:p.color,transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false}));trail.position.copy(p.mesh.position);this.scene.add(trail);this.particles.push({mesh:trail,velocity:new THREE.Vector3((Math.random()-.5)*.6,(Math.random()-.5)*.6,(Math.random()-.5)*.6),life:.2+Math.random()*.16,maxLife:.36,gravity:0});}
   if(this.enemyHp>0&&this.hitEnemy(p)){this.removeProjectile(p);this.projectiles.splice(i,1);continue;}if(p.life<=0){this.removeProjectile(p);this.projectiles.splice(i,1);}
  }
  for(let i=this.shockwaves.length-1;i>=0;i--){const e=this.shockwaves[i];e.life-=dt;const t=1-e.life/e.max;e.mesh.scale.setScalar(.15+t*3.8);e.mesh.material.opacity=Math.max(0,1-t);if(e.life<=0){this.scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();this.shockwaves.splice(i,1);}}

  for(let i=this.beams.length-1;i>=0;i--){const b=this.beams[i];b.life-=dt;const opacity=Math.max(0,b.life/b.max);b.outer.material.opacity=.82*opacity;b.core.material.opacity=opacity;b.flash.intensity=5*opacity;if(b.life<=0){this.scene.remove(b.outer,b.core,b.flash);b.outer.geometry.dispose();b.core.geometry.dispose();b.outer.material.dispose();b.core.material.dispose();b.flash.dispose();this.beams.splice(i,1);}}
  for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];p.mesh.position.addScaledVector(p.velocity,dt);p.velocity.y-=(p.gravity||0)*dt;p.velocity.multiplyScalar(Math.max(0,1-dt*2.8));p.life-=dt;const fade=Math.max(0,p.life/(p.maxLife||.9));p.mesh.material.opacity=fade;p.mesh.scale.multiplyScalar(Math.max(0,1-dt*1.35));if(p.life<=0){this.scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();this.particles.splice(i,1);}}
 }
 removeProjectile(p){this.scene.remove(p.mesh);p.mesh.traverse(n=>{if(n.isMesh){n.geometry?.dispose();if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material?.dispose();}if(n.isLight)n.dispose?.();});}
 dispose(){window.removeEventListener("mousedown",this.onCast);window.removeEventListener("keydown",this.onKeyCast);clearTimeout(this.toastTimer);for(const p of this.projectiles)this.removeProjectile(p);for(const e of this.shockwaves){this.scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();}for(const p of this.particles){this.scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();}for(const b of this.beams){this.scene.remove(b.outer,b.core,b.flash);b.outer.geometry.dispose();b.core.geometry.dispose();b.outer.material.dispose();b.core.material.dispose();b.flash.dispose();}}
}