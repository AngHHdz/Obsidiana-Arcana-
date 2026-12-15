import * as THREE from "three";

// Controles táctiles: joystick a la izquierda, arrastrar a la derecha para mirar, botones de lanzar y saltar.
export class TouchControls{
  constructor(player,combat){
    this.player=player;this.combat=combat;
    const el=this.el=document.createElement("div");el.id="touch";
    el.innerHTML='<div id="stick"><i></i></div><button id="t-fire" type="button">✦</button><button id="t-jump" type="button">▲</button>';
    document.body.appendChild(el);
    const stick=el.querySelector("#stick"),knob=stick.querySelector("i"),keys=player.keys;let sid=null,lid=null,lx=0,ly=0;
    const setKeys=(dx,dy)=>{const f=(c,on)=>on?keys.add(c):keys.delete(c);f("KeyW",dy<-.35);f("KeyS",dy>.35);f("KeyA",dx<-.35);f("KeyD",dx>.35);f("ShiftLeft",Math.hypot(dx,dy)>.95);};
    const move=e=>{const r=stick.getBoundingClientRect(),dx=THREE.MathUtils.clamp((e.clientX-r.left-r.width/2)/(r.width/2),-1,1),dy=THREE.MathUtils.clamp((e.clientY-r.top-r.height/2)/(r.height/2),-1,1);knob.style.transform=`translate(${dx*38}px,${dy*38}px)`;setKeys(dx,dy);};
    stick.addEventListener("pointerdown",e=>{sid=e.pointerId;stick.setPointerCapture(sid);move(e);});
    stick.addEventListener("pointermove",e=>{if(e.pointerId===sid)move(e);});
    const end=e=>{if(e.pointerId!==sid)return;sid=null;knob.style.transform="";setKeys(0,0);};
    stick.addEventListener("pointerup",end);stick.addEventListener("pointercancel",end);
    el.querySelector("#t-fire").addEventListener("pointerdown",e=>{e.preventDefault();combat.cast();});
    el.querySelector("#t-jump").addEventListener("pointerdown",e=>{e.preventDefault();keys.add("Space");});
    this.onDown=e=>{if(e.pointerType!=="touch"||lid!==null||e.target.closest("#touch,#spellbar,#start-screen"))return;lid=e.pointerId;lx=e.clientX;ly=e.clientY;};
    this.onMove=e=>{if(e.pointerId!==lid)return;player.yaw-=(e.clientX-lx)*.005;player.pitch=THREE.MathUtils.clamp(player.pitch-(e.clientY-ly)*.004,-.7,.38);lx=e.clientX;ly=e.clientY;};
    this.onUp=e=>{if(e.pointerId===lid)lid=null;};
    window.addEventListener("pointerdown",this.onDown);window.addEventListener("pointermove",this.onMove);window.addEventListener("pointerup",this.onUp);window.addEventListener("pointercancel",this.onUp);
  }
  dispose(){window.removeEventListener("pointerdown",this.onDown);window.removeEventListener("pointermove",this.onMove);window.removeEventListener("pointerup",this.onUp);window.removeEventListener("pointercancel",this.onUp);this.el.remove();}
}
