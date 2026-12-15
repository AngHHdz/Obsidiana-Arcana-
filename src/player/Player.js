import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { toonify } from "../render/anime.js";
import { terrainHeight } from "../world/ForestRuins.js";

const material=(color,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});

export class Player {
  constructor(scene,camera,canvas){
    this.scene=scene;this.camera=camera;this.canvas=canvas;this.root=new THREE.Group();scene.add(this.root);this.visual=new THREE.Group();this.root.add(this.visual);
    const robeMat=material(0x202b43,.88),trimMat=material(0xb59a5c,.42,.35),darkMat=material(0x101522,.8),skinMat=material(0xb98262,.85);
    const glowMat=new THREE.MeshStandardMaterial({color:0x9ff8ed,emissive:0x28b8ad,emissiveIntensity:2.4,roughness:.22,metalness:.15});
    this.robe=new THREE.Mesh(new THREE.CapsuleGeometry(.58,1.22,5,16),robeMat);this.robe.position.y=1.18;this.robe.castShadow=true;this.visual.add(this.robe);
    const hem=new THREE.Mesh(new THREE.CylinderGeometry(.78,.9,.24,16),darkMat);hem.position.y=.35;hem.castShadow=true;this.visual.add(hem);
    const belt=new THREE.Mesh(new THREE.TorusGeometry(.59,.055,8,32),trimMat);belt.rotation.x=Math.PI/2;belt.position.y=1.02;this.visual.add(belt);
    this.cape=new THREE.Mesh(new THREE.ConeGeometry(.82,1.8,12,2,true),darkMat);this.cape.position.set(0,1.35,-.43);this.cape.rotation.x=-.16;this.cape.castShadow=true;this.visual.add(this.cape);
    const hood=new THREE.Mesh(new THREE.SphereGeometry(.47,20,16),darkMat);hood.scale.set(1,1.12,.95);hood.position.y=2.3;hood.castShadow=true;this.visual.add(hood);
    const face=new THREE.Mesh(new THREE.SphereGeometry(.29,18,14),skinMat);face.scale.set(.9,.85,.72);face.position.set(0,2.25,.32);this.visual.add(face);
    const hoodFront=new THREE.Mesh(new THREE.ConeGeometry(.42,.65,10),darkMat);hoodFront.position.set(0,2.58,.22);hoodFront.rotation.x=.42;this.visual.add(hoodFront);
    for(const side of[-1,1]){
      const pauldron=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),trimMat);pauldron.scale.set(1.2,.62,1);pauldron.position.set(side*.53,1.83,0);pauldron.castShadow=true;this.visual.add(pauldron);
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.58,4,8),robeMat);arm.position.set(side*.72,1.48,.05);arm.rotation.z=side*-.25;arm.castShadow=true;this.visual.add(arm);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(.15,12,10),skinMat);hand.position.set(side*.82,1.13,.15);this.visual.add(hand);
    }
    const staffGroup=new THREE.Group();staffGroup.position.set(.73,1.1,.12);staffGroup.rotation.z=-.12;this.visual.add(staffGroup);
    const staff=new THREE.Mesh(new THREE.CylinderGeometry(.045,.075,2.45,10),material(0x795331,.48));staff.position.y=.5;staff.castShadow=true;staffGroup.add(staff);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.27,.045,8,28),trimMat);ring.position.y=1.72;ring.rotation.x=Math.PI/2;staffGroup.add(ring);
    this.orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.22,2),glowMat);this.orb.position.y=1.72;this.orb.castShadow=true;staffGroup.add(this.orb);this.staffGroup=staffGroup;
    // Punto de origen del rayo: palma derecha, separado del bastón.
    this.castHand=new THREE.Object3D();this.castHand.position.set(-.82,1.18,.34);this.root.add(this.castHand);

    this.keys=new Set();this.yaw=0;this.pitch=-.12;this.hp=100;this.mana=100;this.cooldowns={};this.selectedSpell=1;this.velocityY=0;this.grounded=true;this.walkTime=0;this.velocity=new THREE.Vector3();this.rootYaw=Math.PI;this.locomotion="idle";this.root.position.set(0,terrainHeight(0,10),10);
    this.onKeyDown=e=>{if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();this.keys.add(e.code);if(/Digit[1-6]/.test(e.code))this.selectSpell(Number(e.code.slice(-1)));};
    this.onKeyUp=e=>this.keys.delete(e.code);
    this.onMouse=e=>{if(document.pointerLockElement===canvas){this.yaw-=e.movementX*.0025;this.pitch=THREE.MathUtils.clamp(this.pitch-e.movementY*.0018,-.7,.38);}};
    this.onClick=()=>{if(document.pointerLockElement!==canvas)canvas.requestPointerLock?.();};
    this.onSpellClick=e=>{const button=e.target.closest("[data-spell]");if(button)this.selectSpell(Number(button.dataset.spell));};
    window.addEventListener("keydown",this.onKeyDown,{passive:false});window.addEventListener("keyup",this.onKeyUp);document.addEventListener("mousemove",this.onMouse);canvas.addEventListener("click",this.onClick);document.querySelector("#spellbar")?.addEventListener("click",this.onSpellClick);
    this.camera.position.set(0,5,9);
    this.loadMageModel();
  }
  loadMageModel(){
    const loader=new GLTFLoader();
    loader.load("/Obsidiana-Arcana-/assets/models/Mage.glb",gltf=>{
      const model=gltf.scene;model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
      const scale=2.85/Math.max(size.y,.001);model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      model.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;node.frustumCulled=true;}});
      this.modelRoot=new THREE.Group();this.root.add(this.modelRoot);toonify(model,{outline:.035/scale});this.modelRoot.add(model);this.visual.visible=false;
      if(gltf.animations.length){
        this.modelMixer=new THREE.AnimationMixer(model);this.modelActions={};
        const choose=(pattern)=>gltf.animations.find(a=>pattern.test(a.name));
        const clips={idle:choose(/idle|breath/i),walk:choose(/walk|move/i),run:choose(/run|sprint/i),jump:choose(/jump|leap/i),cast:choose(/cast|spell|attack/i)};
        for(const [name,clip] of Object.entries(clips))if(clip)this.modelActions[name]=this.modelMixer.clipAction(clip);
        const first=this.modelActions.idle||this.modelActions.walk||this.modelMixer.clipAction(gltf.animations[0]);
        this.currentAction=first;first.play();
      }
    },undefined,error=>console.warn("No se pudo cargar Mage.glb; se mantiene el modelo alternativo.",error));
  }
  selectSpell(index){if(index<1||index>6)return;this.selectedSpell=index;document.querySelectorAll(".spell").forEach((el,i)=>el.classList.toggle("active",i+1===index));}
  setLocomotion(next){
    if(!this.modelActions)return;
    const action=this.modelActions[next]||this.modelActions.idle||this.modelActions.walk;
    if(!action||action===this.currentAction)return;
    action.reset().fadeIn(.22).play();this.currentAction?.fadeOut(.22);this.currentAction=action;
  }
  update(dt){
    const forward=new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw)),right=new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw)),input=new THREE.Vector3();
    if(this.keys.has("KeyW")||this.keys.has("ArrowUp"))input.add(forward);
    if(this.keys.has("KeyS")||this.keys.has("ArrowDown"))input.sub(forward);
    if(this.keys.has("KeyD")||this.keys.has("ArrowRight"))input.add(right);
    if(this.keys.has("KeyA")||this.keys.has("ArrowLeft"))input.sub(right);
    const moving=input.lengthSq()>.001,sprinting=this.keys.has("ShiftLeft")||this.keys.has("ShiftRight");
    if(moving)input.normalize();
    const maxSpeed=sprinting?8.2:5.1,desired=input.multiplyScalar(maxSpeed);
    const response=moving?7.5:10.5;
    this.velocity.lerp(desired,1-Math.exp(-response*dt));
    if(this.velocity.length()<.035&&!moving)this.velocity.set(0,0,0);
    this.root.position.addScaledVector(this.velocity,dt);
    const actualSpeed=Math.hypot(this.velocity.x,this.velocity.z);
    if(actualSpeed>.12){
      const desiredYaw=Math.atan2(this.velocity.x,this.velocity.z);
      let delta=((desiredYaw-this.rootYaw+Math.PI*3)%(Math.PI*2))-Math.PI;
      this.rootYaw+=delta*(1-Math.exp(-10*dt));
    }else{
      let delta=((this.yaw+Math.PI-this.rootYaw+Math.PI*3)%(Math.PI*2))-Math.PI;
      this.rootYaw+=delta*(1-Math.exp(-5*dt));
    }
    this.root.rotation.y=this.rootYaw;
    if(this.keys.has("Space")&&this.grounded){this.velocityY=6.8;this.grounded=false;this.keys.delete("Space");}
    const floorY=terrainHeight(this.root.position.x,this.root.position.z);
    this.velocityY-=17*dt;this.root.position.y+=this.velocityY*dt;
    if(this.root.position.y<=floorY){this.root.position.y=floorY;this.velocityY=0;this.grounded=true;}
    this.root.position.x=THREE.MathUtils.clamp(this.root.position.x,-108,108);this.root.position.z=THREE.MathUtils.clamp(this.root.position.z,-108,108);
    const walkRate=sprinting?13:9.5;this.walkTime+=dt*(actualSpeed>.12?walkRate:2.0);
    const gait=Math.min(1,actualSpeed/5.1),bob=this.grounded?Math.sin(this.walkTime*2)*.025*gait:0;
    this.robe.position.y=1.18+bob;this.cape.rotation.x=-.16+(actualSpeed>.12?Math.sin(this.walkTime)*.12*gait:0);
    this.cape.rotation.z=actualSpeed>.12?-Math.sin(this.walkTime)*.055*gait:0;
    this.staffGroup.rotation.z=-.12+(actualSpeed>.12?Math.sin(this.walkTime*2)*.035*gait:0);
    this.orb.rotation.y+=dt*1.8;this.orb.scale.setScalar(1+Math.sin(performance.now()*.004)*.08);
    const slopeX=terrainHeight(this.root.position.x+.5,this.root.position.z)-terrainHeight(this.root.position.x-.5,this.root.position.z);
    const slopeZ=terrainHeight(this.root.position.x,this.root.position.z+.5)-terrainHeight(this.root.position.x,this.root.position.z-.5);
    const airborne=!this.grounded,leanZ=THREE.MathUtils.clamp(-this.velocity.x*.018,-.12,.12);
    this.root.rotation.z=THREE.MathUtils.lerp(this.root.rotation.z,leanZ+Math.atan2(slopeX,1.0),1-Math.exp(-5*dt));
    this.root.rotation.x=THREE.MathUtils.lerp(this.root.rotation.x,-Math.atan2(slopeZ,1.0)+(airborne?-.06:0),1-Math.exp(-5*dt));
    const state=airborne?"jump":actualSpeed>.35?(sprinting?"run":"walk"):"idle";
    if(state!==this.locomotion){this.locomotion=state;this.setLocomotion(state);}
    if(this.modelMixer)this.modelMixer.update(dt);
    if(this.modelRoot){this.modelRoot.position.y=airborne?Math.sin(performance.now()*.008)*.018:0;this.modelRoot.rotation.z=THREE.MathUtils.lerp(this.modelRoot.rotation.z,leanZ*.5,1-Math.exp(-6*dt));}
    const target=this.root.position.clone().add(new THREE.Vector3(0,1.8,0)),offset=new THREE.Vector3(Math.sin(this.yaw)*8,3.3-this.pitch*5,Math.cos(this.yaw)*8);
    this.camera.position.lerp(target.clone().add(offset),1-Math.exp(-7*dt));
    const aimTarget=target.clone().add(new THREE.Vector3(-Math.sin(this.yaw),0,-Math.cos(this.yaw)).multiplyScalar(8));
    this.camera.lookAt(aimTarget);this.mana=Math.min(100,this.mana+5*dt);
  }
  dispose(){window.removeEventListener("keydown",this.onKeyDown);window.removeEventListener("keyup",this.onKeyUp);document.removeEventListener("mousemove",this.onMouse);this.canvas.removeEventListener("click",this.onClick);document.querySelector("#spellbar")?.removeEventListener("click",this.onSpellClick);}
}