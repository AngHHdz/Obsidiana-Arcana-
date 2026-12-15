import * as THREE from "three";
import { createRegion } from "../world/ForestRuins.js";
import { Player } from "../player/Player.js";
import { CombatSystem } from "../combat/CombatSystem.js";
import { HUD } from "../ui/HUD.js";

export class Game{
 constructor(root){
  this.root=root;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x8c9d91);this.scene.fog=new THREE.FogExp2(0x8c9d91,.0048);
  this.camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,600);
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));this.renderer.setSize(innerWidth,innerHeight);
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.12;
  this.renderer.physicallyCorrectLights=true;this.renderer.domElement.style.touchAction="none";root.appendChild(this.renderer.domElement);
  this.clock=new THREE.Clock();this.running=false;this.region=createRegion(this.scene);
  this.player=new Player(this.scene,this.camera,this.renderer.domElement);this.combat=new CombatSystem(this.scene,this.player);this.hud=new HUD(this.player,this.combat);
  this.onResize=()=>this.resize();window.addEventListener("resize",this.onResize);this.animate=this.animate.bind(this);this.resize();
 }
 start(){if(this.running)return;this.running=true;this.renderer.domElement.requestPointerLock?.();this.clock.start();this.animate();}
 animate(){if(!this.running)return;requestAnimationFrame(this.animate);const dt=Math.min(this.clock.getDelta(),.04);this.player.update(dt);this.combat.update(dt);this.region.update(dt);this.hud.update();this.renderer.render(this.scene,this.camera);}
 resize(){const w=innerWidth,h=innerHeight;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);}
 dispose(){this.running=false;window.removeEventListener("resize",this.onResize);this.player.dispose();this.combat.dispose();this.renderer.dispose();}
}