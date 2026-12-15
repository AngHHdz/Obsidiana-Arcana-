import * as THREE from "three";

export class Player {
  constructor(scene, camera, canvas) {
    this.scene = scene; this.camera = camera; this.canvas = canvas;
    this.root = new THREE.Group(); scene.add(this.root);
    const robe = new THREE.Mesh(new THREE.CapsuleGeometry(.62, 1.25, 4, 8), new THREE.MeshStandardMaterial({ color: 0x293d58, roughness: .8 }));
    robe.position.y = 1.25; robe.castShadow = true; this.root.add(robe);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(.48, 12, 10), new THREE.MeshStandardMaterial({ color: 0x182b3d }));
    hood.position.y = 2.35; hood.castShadow = true; this.root.add(hood);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(.055, .08, 2.3, 7), new THREE.MeshStandardMaterial({ color: 0x795a36 }));
    staff.position.set(.75, 1.2, .15); staff.rotation.z = -.15; this.root.add(staff);
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(.25, 1), new THREE.MeshStandardMaterial({ color: 0x8ce7e3, emissive: 0x237e85, emissiveIntensity: 1.8 }));
    orb.position.set(.75, 2.42, .15); this.root.add(orb);
    this.keys = new Set(); this.yaw = 0; this.pitch = -.12; this.hp = 100; this.mana = 100; this.cooldowns = {};
    this.velocity = new THREE.Vector3(); this.forward = new THREE.Vector3(); this.right = new THREE.Vector3();
    this.onKeyDown = e => { this.keys.add(e.code); if (/Digit[1-6]/.test(e.code)) this.selectedSpell = Number(e.code.slice(-1)); };
    this.onKeyUp = e => this.keys.delete(e.code);
    this.onMouse = e => { if (document.pointerLockElement === canvas) { this.yaw -= e.movementX * .0025; this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY*.0018, -.75, .42); } };
    this.onClick = () => { if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); };
    window.addEventListener("keydown", this.onKeyDown); window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("mousemove", this.onMouse); canvas.addEventListener("click", this.onClick);
    this.selectedSpell = 1;
    this.camera.position.set(0, 5, 9);
  }

  update(dt) {
    const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const r = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3();
    if (this.keys.has("KeyW")) move.add(f);
    if (this.keys.has("KeyS")) move.sub(f);
    if (this.keys.has("KeyD")) move.add(r);
    if (this.keys.has("KeyA")) move.sub(r);
    if (move.lengthSq()) {
      move.normalize();
      const speed = this.keys.has("ShiftLeft") ? 13 : 7;
      this.root.position.addScaledVector(move, speed*dt);
      this.root.rotation.y = Math.atan2(move.x, move.z);
    }
    if (this.keys.has("Space")) {
      this.root.position.addScaledVector(f, 12*dt);
      this.keys.delete("Space");
    }
    this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, -118, 118);
    this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, -118, 118);
    const target = this.root.position.clone().add(new THREE.Vector3(0, 2.0, 0));
    const offset = new THREE.Vector3(Math.sin(this.yaw)*8, 3.3-this.pitch*5, Math.cos(this.yaw)*8);
    this.camera.position.lerp(target.clone().add(offset), 1-Math.exp(-7*dt));
    this.camera.lookAt(target);
    this.mana = Math.min(100, this.mana + 5*dt);
  }

  dispose() {
    window.removeEventListener("keydown", this.onKeyDown); window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("mousemove", this.onMouse); this.canvas.removeEventListener("click", this.onClick);
  }
}