import * as THREE from "three";
import { createRegion } from "../world/ForestRuins.js";
import { Player } from "../player/Player.js";
import { CombatSystem } from "../combat/CombatSystem.js";
import { HUD } from "../ui/HUD.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createSky, toonify } from "../render/anime.js";
import { populateNature } from "../world/NatureAssets.js";
import { TouchControls } from "../ui/TouchControls.js";

export class Game{
 constructor(root){
  this.root=root;this.scene=new THREE.Scene();this.scene.fog=new THREE.FogExp2(0xcfe8f2,.0032);createSky(this.scene);const touch=matchMedia("(pointer:coarse)").matches;
  this.camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,600);
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.25:1.75));
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.NeutralToneMapping;this.renderer.toneMappingExposure=1.05;
  this.renderer.domElement.style.touchAction="none";this.renderer.domElement.style.position="fixed";this.renderer.domElement.style.inset="0";this.renderer.domElement.style.width="100vw";this.renderer.domElement.style.height="100dvh";root.appendChild(this.renderer.domElement);
  this.clock=new THREE.Clock();this.running=false;this.region=createRegion(this.scene);toonify(this.region.group);this.nature=null;populateNature(this.scene,this.region).then(n=>{this.nature=n;}).catch(e=>console.warn("Naturaleza no disponible",e));
  this.player=new Player(this.scene,this.camera,this.renderer.domElement);this.combat=new CombatSystem(this.scene,this.player);this.hud=new HUD(this.player,this.combat);this.touch=touch?new TouchControls(this.player,this.combat):null;
  this.lite=new URLSearchParams(location.search).has("lite");this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(this.scene,this.camera));this.bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.22,.5,.9);this.bloom.enabled=!touch;this.composer.addPass(this.bloom);this.composer.addPass(new OutputPass());
  this.onResize=()=>this.resize();window.addEventListener("resize",this.onResize);this.animate=this.animate.bind(this);this.resize();
 }
 start(){if(this.running)return;this.running=true;this.clock.start();this.animate();}
 animate(){if(!this.running)return;requestAnimationFrame(this.animate);const dt=Math.min(this.clock.getDelta(),.04);this.player.update(dt);this.combat.update(dt);this.region.update(dt);this.nature?.update(dt);this.hud.update();if(this.lite)this.renderer.render(this.scene,this.camera);else this.composer.render();}
 resize(){const w=Math.max(1,this.root.clientWidth||innerWidth),h=Math.max(1,this.root.clientHeight||innerHeight);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);this.composer?.setSize(w,h);}
 dispose(){this.running=false;window.removeEventListener("resize",this.onResize);this.player.dispose();this.combat.dispose();this.touch?.dispose();this.renderer.dispose();}
}