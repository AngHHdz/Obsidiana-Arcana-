import * as THREE from "three";

const SPELLS = [
  { name: "Brasa", color: 0xff713b, cost: 8, damage: 18 },
  { name: "Escarcha", color: 0x83e8ff, cost: 10, damage: 14 },
  { name: "Rayo", color: 0xd8a6ff, cost: 14, damage: 26 },
  { name: "Éter", color: 0x8dffc4, cost: 12, damage: 16 },
  { name: "Ruptura", color: 0xffd36b, cost: 20, damage: 38 },
  { name: "Curación", color: 0x83ff9b, cost: 18, damage: 0 }
];

export class CombatSystem {
  constructor(scene, player) {
    this.scene = scene; this.player = player; this.projectiles = []; this.enemies = [];
    this.enemy = new THREE.Group();
    const body = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), new THREE.MeshStandardMaterial({ color: 0x596e5c, roughness: .6 }));
    body.position.y = 1.4; body.castShadow = true; this.enemy.add(body);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff5c43, emissive: 0xb51b0c, emissiveIntensity: 2 });
    for (const x of [-.42,.42]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 8), eyeMat); eye.position.set(x,1.8,.95); this.enemy.add(eye); }
    this.enemy.position.set(0,0,-35); scene.add(this.enemy);
    this.enemyHp = 100;
    this.onCast = e => { if (e.button === 0 && document.pointerLockElement) this.cast(); };
    window.addEventListener("mousedown", this.onCast);
  }

  cast() {
    const spell = SPELLS[(this.player.selectedSpell || 1)-1];
    if (this.player.mana < spell.cost) return;
    this.player.mana -= spell.cost;
    if (spell.name === "Curación") {
      this.player.hp = Math.min(100, this.player.hp + 28);
      this.flash(spell.color); return;
    }
    const direction = new THREE.Vector3(); this.player.camera.getWorldDirection(direction);
    const origin = this.player.root.position.clone().add(new THREE.Vector3(0,1.7,0)).addScaledVector(direction,1.5);
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 1), new THREE.MeshStandardMaterial({ color: spell.color, emissive: spell.color, emissiveIntensity: 1.7 }));
    mesh.position.copy(origin); this.scene.add(mesh);
    this.projectiles.push({ mesh, velocity: direction.multiplyScalar(34), life: 2.2, damage: spell.damage, color: spell.color });
  }

  flash(color) {
    const el = document.querySelector("#toast");
    el.textContent = "HECHIZO ACTIVADO"; el.style.color = "#" + color.toString(16).padStart(6,"0");
    el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 700);
  }

  update(dt) {
    for (let i = this.projectiles.length-1; i >= 0; i--) {
      const p = this.projectiles[i]; p.mesh.position.addScaledVector(p.velocity, dt); p.life -= dt;
      if (p.mesh.position.distanceTo(this.enemy.position.clone().add(new THREE.Vector3(0,1.3,0))) < 2.1 && this.enemyHp > 0) {
        this.enemyHp -= p.damage; this.scene.remove(p.mesh); this.projectiles.splice(i,1);
        if (this.enemyHp <= 0) { this.scene.remove(this.enemy); document.querySelector("#objective strong").textContent = "Guardián derrotado · Explora el santuario"; }
        continue;
      }
      if (p.life <= 0) { this.scene.remove(p.mesh); this.projectiles.splice(i,1); }
    }
    if (this.enemyHp > 0) {
      this.enemy.rotation.y += dt*.35;
      const distance = this.enemy.position.distanceTo(this.player.root.position);
      if (distance < 2.4) this.player.hp = Math.max(0, this.player.hp - dt*7);
    }
  }

  dispose() { window.removeEventListener("mousedown", this.onCast); }
}