import * as THREE from "three";

const SPELLS = [
  { name: "Brasa", color: 0xff713b, cost: 8, damage: 22, speed: 42, radius: .34 },
  { name: "Escarcha", color: 0x83e8ff, cost: 10, damage: 17, speed: 34, radius: .42 },
  { name: "Rayo", color: 0xd8a6ff, cost: 16, damage: 34, speed: 62, radius: .2 },
  { name: "Éter", color: 0x8dffc4, cost: 14, damage: 28, speed: 25, radius: .58 },
  { name: "Ruptura", color: 0xffd36b, cost: 22, damage: 58, speed: 23, radius: .72 },
  { name: "Curación", color: 0x83ff9b, cost: 18, damage: 0 }
];

export class CombatSystem {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.projectiles = [];
    this.particles = [];
    this.cooldowns = Array(6).fill(0);
    this.enemyHp = 260;
    this.enemyMaxHp = 260;
    this.enemyAttack = 0;
    this.enemy = this.createEnemy();
    this.enemy.position.set(0, 0, -35);
    scene.add(this.enemy);
    this.onCast = e => {
      if (e.button === 0 && document.pointerLockElement === this.player.canvas) this.cast();
    };
    this.onKeyCast = e => {
      if (e.code === "KeyQ") this.cast();
    };
    window.addEventListener("mousedown", this.onCast);
    window.addEventListener("keydown", this.onKeyCast);
    this.updateBossBar();
  }

  createEnemy() {
    const root = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x343e40, roughness: .9, metalness: .08 });
    const armor = new THREE.MeshStandardMaterial({ color: 0x68736a, roughness: .62, metalness: .18 });
    const gold = new THREE.MeshStandardMaterial({ color: 0x9d8050, roughness: .4, metalness: .55 });
    const glow = new THREE.MeshStandardMaterial({ color: 0xff633e, emissive: 0xc82b14, emissiveIntensity: 2.6 });
    const add = (geo, mat, x, y, z, sx=1, sy=1, sz=1) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow = true; m.receiveShadow = true; root.add(m); return m;
    };
    add(new THREE.DodecahedronGeometry(1.45, 1), stone, 0, 2.05, 0, 1.05, 1.25, .9);
    add(new THREE.BoxGeometry(2.35,.55,1.25), armor, 0, 3.05, 0);
    add(new THREE.SphereGeometry(.78,16,12), stone, 0, 3.85, .08, 1, 1.1, .9);
    add(new THREE.ConeGeometry(.32,1.05,7), gold, -.48, 4.5, -.03).rotation.z = -.42;
    add(new THREE.ConeGeometry(.32,1.05,7), gold, .48, 4.5, -.03).rotation.z = .42;
    for (const side of [-1,1]) {
      add(new THREE.SphereGeometry(.16,12,10), glow, side*.3, 3.95, .76);
      const arm = add(new THREE.DodecahedronGeometry(.68,0), armor, side*1.65, 2.15, 0, .8,1.45,.85);
      arm.rotation.z = side*.18;
      add(new THREE.CylinderGeometry(.35,.5,1.25,7), stone, side*.55,.65,0,.9,1,.9);
      add(new THREE.BoxGeometry(.52,.22,.65), gold, side*.56,.23,.12);
      for (let i=0;i<3;i++) add(new THREE.ConeGeometry(.13,.55,5),gold,side*(1.85+i*.12),1.35-i*.18,.22).rotation.z = side*.55;
    }
    const rune = add(new THREE.TorusGeometry(2.5,.045,8,64), glow, 0, 1.1, 0);
    rune.rotation.x = Math.PI/2;
    const rune2 = add(new THREE.TorusGeometry(2.9,.025,6,64), gold, 0, .22, 0);
    rune2.rotation.x = Math.PI/2;
    root.userData.rune = rune;
    return root;
  }

  cast() {
    const index = (this.player.selectedSpell || 1) - 1;
    const spell = SPELLS[index];
    if (this.cooldowns[index] > 0 || this.player.mana < spell.cost || this.player.hp <= 0) return;
    this.player.mana -= spell.cost;
    this.cooldowns[index] = [0.35,0.8,1.4,2.1,4.2,3.8][index];

    if (spell.name === "Curación") {
      this.player.hp = Math.min(100, this.player.hp + 32);
      this.burst(this.player.root.position.clone().add(new THREE.Vector3(0,1.4,0)), spell.color, 22, 4);
      this.flash("VITALIDAD RESTAURADA", spell.color);
      return;
    }

    const direction = new THREE.Vector3();
    this.player.camera.getWorldDirection(direction).normalize();
    const origin = this.player.root.position.clone().add(new THREE.Vector3(0,1.8,0)).addScaledVector(direction,1.4);
    const geometry = index === 4 ? new THREE.IcosahedronGeometry(.85,1) : new THREE.IcosahedronGeometry(spell.radius,1);
    const material = new THREE.MeshStandardMaterial({ color: spell.color, emissive: spell.color, emissiveIntensity: index===2?3.5:2.1, roughness:.22, metalness:.15 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(origin); mesh.castShadow = true; this.scene.add(mesh);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(index===4?1.1:.48,.035,6,24), new THREE.MeshBasicMaterial({color:spell.color,transparent:true,opacity:.85}));
    halo.position.copy(origin); halo.quaternion.copy(this.player.camera.quaternion); this.scene.add(halo);

    this.projectiles.push({
      mesh, halo, velocity: direction.multiplyScalar(spell.speed), life: index===4?2.8:2.2,
      damage: spell.damage, color: spell.color, spell:index, trail: []
    });
    this.flash(spell.name.toUpperCase(), spell.color);
  }

  burst(position, color, count=12, power=3) {
    for (let i=0;i<count;i++) {
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(.055+Math.random()*.07,0),
        new THREE.MeshBasicMaterial({color,transparent:true}));
      mesh.position.copy(position);
      this.scene.add(mesh);
      const v = new THREE.Vector3(Math.random()-.5,Math.random()-.2,Math.random()-.5).normalize().multiplyScalar(power*(.35+Math.random()));
      this.particles.push({mesh,velocity:v,life:.45+Math.random()*.45,max:.9});
    }
  }

  hitEnemy(projectile) {
    if (this.enemyHp <= 0) return;
    const target = this.enemy.position.clone().add(new THREE.Vector3(0,2.1,0));
    const distance = projectile.mesh.position.distanceTo(target);
    if (distance > 2.65) return false;
    this.enemyHp = Math.max(0,this.enemyHp-projectile.damage);
    if (projectile.spell===1) this.enemy.userData.frozenUntil = 1.2;
    this.burst(target,projectile.color,projectile.spell===4?38:18,projectile.spell===4?7:4);
    this.enemy.scale.setScalar(1.08);
    this.updateBossBar();
    if (this.enemyHp <= 0) {
      this.scene.remove(this.enemy);
      document.querySelector("#objective strong").textContent = "Guardián derrotado · Santuario liberado";
      this.flash("GUARDIÁN DERROTADO",0xffd36b);
    }
    return true;
  }

  updateBossBar() {
    const ratio = Math.max(0,this.enemyHp/this.enemyMaxHp);
    const meter = document.querySelector("#boss-meter");
    const value = document.querySelector("#boss-value");
    if (meter) meter.style.width = (ratio*100)+"%";
    if (value) value.textContent = Math.ceil(ratio*100)+"%";
  }

  flash(text,color) {
    const el = document.querySelector("#toast");
    if (!el) return;
    el.textContent = text;
    el.style.color = "#"+color.toString(16).padStart(6,"0");
    el.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove("show"), 850);
  }

  update(dt) {
    this.cooldowns = this.cooldowns.map(v=>Math.max(0,v-dt));
    if (this.enemyHp > 0) {
      this.enemy.userData.rune.rotation.z += dt*.55;
      this.enemy.rotation.y = Math.sin(performance.now()*.0005)*.16;
      this.enemy.scale.lerp(new THREE.Vector3(1,1,1),Math.min(1,dt*8));
      const delta = this.player.root.position.clone().sub(this.enemy.position);
      const distance = delta.length();
      if (distance > 5.2) {
        delta.y = 0; delta.normalize();
        this.enemy.position.addScaledVector(delta,Math.min(distance-5.2,dt*1.7));
      } else {
        this.enemyAttack -= dt;
        if (this.enemyAttack <= 0) {
          this.enemyAttack = 1.15;
          this.player.hp = Math.max(0,this.player.hp-8);
          this.burst(this.player.root.position.clone().add(new THREE.Vector3(0,1,0)),0xff6a48,9,2.5);
        }
      }
    }

    for (let i=this.projectiles.length-1;i>=0;i--) {
      const p=this.projectiles[i];
      p.mesh.position.addScaledVector(p.velocity,dt);
      p.halo.position.copy(p.mesh.position);
      p.halo.rotation.z += dt*4;
      p.life -= dt;
      p.trail.push(p.mesh.position.clone());
      if (p.trail.length>4) p.trail.shift();
      if (this.enemyHp>0 && this.hitEnemy(p)) {
        this.scene.remove(p.mesh,p.halo);
        p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.halo.geometry.dispose(); p.halo.material.dispose();
        this.projectiles.splice(i,1);
        continue;
      }
      if (p.life<=0) {
        this.scene.remove(p.mesh,p.halo);
        p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.halo.geometry.dispose(); p.halo.material.dispose();
        this.projectiles.splice(i,1);
      }
    }

    for (let i=this.particles.length-1;i>=0;i--) {
      const p=this.particles[i];
      p.mesh.position.addScaledVector(p.velocity,dt);
      p.velocity.multiplyScalar(Math.max(0,1-dt*2.8));
      p.life-=dt; p.mesh.scale.multiplyScalar(Math.max(0,1-dt*1.8));
      if (p.life<=0) { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); this.particles.splice(i,1); }
    }
  }

  dispose() {
    window.removeEventListener("mousedown",this.onCast);
    window.removeEventListener("keydown",this.onKeyCast);
    clearTimeout(this.toastTimer);
  }
}