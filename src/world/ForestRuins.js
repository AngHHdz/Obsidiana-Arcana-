import * as THREE from "three";

const mat = (color, roughness = .9, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

export function createRegion(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const groundGeo = new THREE.PlaneGeometry(260,260,100,100);
  const groundMat = new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,vertexColors:true});
  const ground = new THREE.Mesh(groundGeo,groundMat);
  ground.rotation.x=-Math.PI/2; ground.receiveShadow=true;
  const pos=ground.geometry.attributes.position, colors=[];
  const color=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i);
    const height=Math.sin(x*.045)*1.8+Math.cos(y*.035)*1.4+Math.sin((x+y)*.018)*2.2;
    pos.setZ(i,height);
    const variation=Math.sin(x*.12)*Math.cos(y*.1)*.045;
    color.setHSL(.27+variation,.32,.25+Math.max(0,Math.sin(x*.07+y*.05))*.07);
    colors.push(color.r,color.g,color.b);
  }
  ground.geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  ground.geometry.computeVertexNormals();
  group.add(ground);

  const rockMat=mat(0x626b62),barkMat=mat(0x493b2d);
  const leafMats=[mat(0x294b39),mat(0x355b40),mat(0x496747)];
  const trunkGeo=new THREE.CylinderGeometry(.35,.58,5.5,7);
  const crownGeo=new THREE.ConeGeometry(3.1,7,7);
  const trunkMesh=new THREE.InstancedMesh(trunkGeo,barkMat,210);
  const crownMesh=new THREE.InstancedMesh(crownGeo,leafMats[0],210);
  const dummy=new THREE.Object3D();let count=0;
  for(let x=-108;x<=108;x+=9)for(let z=-108;z<=108;z+=10){
    if(Math.hypot(x,z)<20||Math.abs(x)<10||Math.abs(z)<8)continue;
    if(Math.random()<.36||count>=210)continue;
    const px=x+(Math.random()-.5)*7,pz=z+(Math.random()-.5)*7,scale=.75+Math.random()*.85;
    dummy.position.set(px,2.7*scale,pz);dummy.scale.setScalar(scale);dummy.rotation.y=Math.random()*6;dummy.updateMatrix();trunkMesh.setMatrixAt(count,dummy.matrix);
    dummy.position.y=7.1*scale;dummy.scale.set(.8*scale,scale,.8*scale);dummy.updateMatrix();crownMesh.setMatrixAt(count,dummy.matrix);count++;
  }
  trunkMesh.count=crownMesh.count=count;
  trunkMesh.castShadow=crownMesh.castShadow=true;trunkMesh.receiveShadow=true;group.add(trunkMesh,crownMesh);

  // Rocas y picos en el horizonte para cerrar el escenario.
  for(let i=0;i<42;i++){
    const a=i/42*Math.PI*2,r=112+Math.random()*10,h=15+Math.random()*25;
    const rock=new THREE.Mesh(new THREE.ConeGeometry(8+Math.random()*9,h,5),rockMat);
    rock.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);rock.rotation.y=Math.random()*3;
    rock.castShadow=true;rock.receiveShadow=true;group.add(rock);
  }

  // Camino de losas hacia el santuario.
  const pathMat=mat(0x817d69);
  for(let i=0;i<30;i++){
    const stone=new THREE.Mesh(new THREE.BoxGeometry(3.3,.22,2.2),pathMat);
    stone.position.set(Math.sin(i*.18)*2,.18,-8-i*3.1);stone.rotation.y=Math.sin(i*.7)*.12;
    stone.receiveShadow=true;group.add(stone);
  }

  // Santuario central con contrafuertes y detalles de piedra.
  const temple=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(19,1.5,14),rockMat);
  base.position.y=.8;base.castShadow=true;base.receiveShadow=true;temple.add(base);
  const pillarGeo=new THREE.CylinderGeometry(1.1,1.35,10,8);
  for(const x of[-7,-2.4,2.4,7]){
    const p=new THREE.Mesh(pillarGeo,mat(0x8b9183));p.position.set(x,6.2,-4);p.castShadow=true;temple.add(p);
    const capital=new THREE.Mesh(new THREE.BoxGeometry(3, .7, 3),mat(0xb5a47c));capital.position.set(x,11.2,-4);temple.add(capital);
  }
  const roof=new THREE.Mesh(new THREE.ConeGeometry(12,5,4),mat(0x344a42));
  roof.position.set(0,13,-4);roof.rotation.y=Math.PI/4;roof.castShadow=true;temple.add(roof);
  const doorway=new THREE.Mesh(new THREE.BoxGeometry(4,6,.6),mat(0x101a1a));
  doorway.position.set(0,3.8,3.1);temple.add(doorway);
  const lintel=new THREE.Mesh(new THREE.BoxGeometry(6,.6,1),mat(0xc4a76a));lintel.position.set(0,7,3.2);temple.add(lintel);
  temple.position.set(0,0,-72);group.add(temple);

  const waterMat=new THREE.MeshStandardMaterial({color:0x246c70,roughness:.18,metalness:.2,transparent:true,opacity:.9});
  const water=new THREE.Mesh(new THREE.CircleGeometry(12,64),waterMat);
  water.rotation.x=-Math.PI/2;water.position.set(34,.12,-24);group.add(water);

  // Obeliscos arcanos alrededor del claro.
  const crystals=[];
  const crystalMat=new THREE.MeshStandardMaterial({color:0x55c9c4,emissive:0x176c72,emissiveIntensity:1.4,roughness:.2,metalness:.22});
  const runeMat=new THREE.MeshBasicMaterial({color:0x9af8e9,transparent:true,opacity:.55});
  for(const [x,z,h] of [[-18,-8,5],[19,-14,7],[28,20,4],[-25,25,6]]){
    const obelisk=new THREE.Group();
    const stone=new THREE.Mesh(new THREE.OctahedronGeometry(.9,0),crystalMat);
    stone.scale.set(.8,h/2,.8);stone.position.y=h/2+1;stone.castShadow=true;obelisk.add(stone);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.35,.035,6,36),runeMat);
    ring.rotation.x=Math.PI/2;ring.position.y=1.5;obelisk.add(ring);
    obelisk.position.set(x,0,z);group.add(obelisk);crystals.push({obelisk,stone,ring,phase:Math.random()*Math.PI*2});
  }

  // Braseros y runas de acceso al templo.
  const fireMat=new THREE.MeshStandardMaterial({color:0xffa45b,emissive:0xd94b19,emissiveIntensity:2});
  for(const x of[-5.5,5.5]){
    const brazier=new THREE.Group();
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.18,.32,1.7,8),mat(0x766344));stem.position.y=.85;brazier.add(stem);
    const flame=new THREE.Mesh(new THREE.IcosahedronGeometry(.34,1),fireMat);flame.position.y=1.9;brazier.add(flame);
    brazier.position.set(x,0,-64);group.add(brazier);
  }

  const hemi=new THREE.HemisphereLight(0xd9e8dc,0x34402c,1.55);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe5bd,2.25);
  sun.position.set(-45,75,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.left=sun.shadow.camera.bottom=-100;sun.shadow.camera.right=sun.shadow.camera.top=100;
  sun.shadow.bias=-.00015;scene.add(sun);

  return {
    group,
    update(dt){
      const t=performance.now()*.001;
      for(const c of crystals){c.stone.position.y=3+Math.sin(t*1.4+c.phase)*.18;c.stone.rotation.y+=dt*.45;c.ring.rotation.z+=dt*.35;}
      water.material.opacity=.82+Math.sin(t*1.7)*.06;
    }
  };
}