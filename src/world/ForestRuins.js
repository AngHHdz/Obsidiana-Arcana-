import * as THREE from "three";

const mat = (color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });

export function createRegion(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const groundMat = mat(0x536c4d);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260, 80, 80), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const pos = ground.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, Math.sin(x * 0.045) * 1.8 + Math.cos(y * 0.035) * 1.4 + Math.sin((x+y)*0.018)*2.2);
  }
  ground.geometry.computeVertexNormals();
  group.add(ground);

  const rockMat = mat(0x626b62), barkMat = mat(0x493b2d), leafMats = [mat(0x294b39), mat(0x355b40), mat(0x496747)];
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.58, 5.5, 7);
  const crownGeo = new THREE.ConeGeometry(3.1, 7, 7);
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, barkMat, 145);
  const crownMesh = new THREE.InstancedMesh(crownGeo, leafMats[0], 145);
  const dummy = new THREE.Object3D();
  let count = 0;
  for (let x = -105; x <= 105; x += 10) {
    for (let z = -105; z <= 105; z += 11) {
      if (Math.hypot(x, z) < 18 || Math.abs(x) < 9 || Math.abs(z) < 8) continue;
      if (Math.random() < 0.28 || count >= 145) continue;
      const px = x + (Math.random() - .5) * 7, pz = z + (Math.random() - .5) * 7;
      const scale = 0.75 + Math.random() * 0.8;
      dummy.position.set(px, 2.7 * scale, pz); dummy.scale.setScalar(scale); dummy.rotation.y = Math.random()*6;
      dummy.updateMatrix(); trunkMesh.setMatrixAt(count, dummy.matrix);
      dummy.position.y = 7.1 * scale; dummy.scale.set(0.8*scale, scale, 0.8*scale);
      dummy.updateMatrix(); crownMesh.setMatrixAt(count, dummy.matrix);
      count++;
    }
  }
  trunkMesh.count = crownMesh.count = count;
  trunkMesh.castShadow = crownMesh.castShadow = true;
  group.add(trunkMesh, crownMesh);

  // Anillo de montañas rocosas que enmarca la región.
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * Math.PI * 2, r = 112 + Math.random()*9;
    const h = 13 + Math.random()*22;
    const rock = new THREE.Mesh(new THREE.ConeGeometry(8 + Math.random()*8, h, 5), rockMat);
    rock.position.set(Math.cos(a)*r, h/2-1, Math.sin(a)*r);
    rock.rotation.y = Math.random()*3; rock.castShadow = true; rock.receiveShadow = true;
    group.add(rock);
  }

  // Camino de piedra hacia el santuario.
  const pathMat = mat(0x817d69);
  for (let i = 0; i < 25; i++) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(3.3, .22, 2.2), pathMat);
    stone.position.set(Math.sin(i*.18)*2, .18, -8-i*3.1);
    stone.rotation.y = Math.sin(i*.7)*.12;
    stone.receiveShadow = true; group.add(stone);
  }

  // Santuario central: geometría provisional sustituible por un modelo GLB.
  const temple = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(19, 1.5, 14), rockMat);
  base.position.y = .8; base.castShadow = true; base.receiveShadow = true; temple.add(base);
  const pillarGeo = new THREE.CylinderGeometry(1.1, 1.35, 10, 8);
  for (const x of [-7, -2.4, 2.4, 7]) {
    const p = new THREE.Mesh(pillarGeo, mat(0x8b9183));
    p.position.set(x, 6.2, -4); p.castShadow = true; temple.add(p);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(12, 5, 4), mat(0x344a42));
  roof.position.set(0, 13, -4); roof.rotation.y = Math.PI/4; roof.castShadow = true; temple.add(roof);
  temple.position.set(0, 0, -72); group.add(temple);

  const water = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshStandardMaterial({ color: 0x426f70, roughness: .22, metalness: .15 }));
  water.rotation.x = -Math.PI/2; water.position.set(34, .12, -24); group.add(water);

  const hemi = new THREE.HemisphereLight(0xd9e8dc, 0x34402c, 1.8); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe5bd, 2.5);
  sun.position.set(-45, 75, 35); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -100;
  sun.shadow.camera.right = sun.shadow.camera.top = 100;
  scene.add(sun);

  return { group, update() {} };
}