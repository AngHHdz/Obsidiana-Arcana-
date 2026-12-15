import * as THREE from "three";

const mat=(color,roughness=.9,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// La misma función se usa en la malla y en las colisiones de personajes.
export function terrainHeight(x,z){
  const broad=Math.sin(x*.043)*.52+Math.cos(z*.037)*.46+Math.sin((x+z)*.019)*.62;
  const detail=Math.sin(x*.115+z*.073)*.13+Math.cos(z*.16-x*.092)*.10;
  const ridge=Math.pow(Math.max(0,Math.sin(x*.031+z*.024)),2)*.22;
  return broad+detail+ridge;
}
const PBR_BASE="https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/";
function loadPbrTexture(asset,map,repeat=8,colorSpace=THREE.NoColorSpace){
  const loader=new THREE.TextureLoader();loader.setCrossOrigin("anonymous");
  const url=PBR_BASE+asset+"/"+asset+"_"+map+"_1k.jpg";
  const texture=loader.load(url,undefined,undefined,error=>console.warn("Textura PBR no disponible:",url,error));
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeat,repeat);texture.anisotropy=4;texture.colorSpace=colorSpace;
  return texture;
}
function makeLeafTexture(){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;const ctx=canvas.getContext("2d");
  ctx.fillStyle="#203d2b";ctx.fillRect(0,0,256,256);
  for(let i=0;i<1700;i++){
    const x=Math.random()*256,y=Math.random()*256,w=3+Math.random()*9,h=2+Math.random()*5;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.random()*Math.PI);
    ctx.fillStyle=["#294d32","#315b39","#3d6840","#496f43","#1c3828"][(Math.random()*5)|0];
    ctx.beginPath();ctx.ellipse(0,0,w,h,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(157,178,105,.22)";ctx.lineWidth=.55;ctx.beginPath();ctx.moveTo(-w*.7,0);ctx.lineTo(w*.7,0);ctx.stroke();ctx.restore();
  }
  const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function makeGroundTexture(){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=512;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#555b42";ctx.fillRect(0,0,512,512);
  for(let i=0;i<36000;i++){
    const x=Math.random()*512,y=Math.random()*512,r=.35+Math.random()*2.4;
    const colors=["rgba(151,132,87,","rgba(31,48,29,","rgba(99,112,72,","rgba(172,157,112,"];
    ctx.fillStyle=colors[(Math.random()*colors.length)|0]+(0.025+Math.random()*.13)+")";
    ctx.beginPath();ctx.ellipse(x,y,r,r*(.35+Math.random()),Math.random()*Math.PI,0,Math.PI*2);ctx.fill();
  }
  for(let i=0;i<460;i++){ctx.strokeStyle="rgba(25,35,24,"+(Math.random()*.12)+")";ctx.lineWidth=.4+Math.random()*1.1;ctx.beginPath();ctx.moveTo(Math.random()*512,Math.random()*512);ctx.quadraticCurveTo(Math.random()*512,Math.random()*512,Math.random()*512,Math.random()*512);ctx.stroke();}
  const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(22,22);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function organicGeometry(radius=1,detail=2,seed=1){
  const geo=new THREE.IcosahedronGeometry(radius,detail),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const n=1+Math.sin(x*5.7+seed)*.105+Math.cos(y*7.3+z*3.8+seed)*.075+Math.sin(z*11.1-x*4.2)*.045;
    p.setXYZ(i,x*n,y*n,z*n);
  }
  geo.computeVertexNormals();return geo;
}
function makeMountain(radius,height,seed){
  // Malla por anillos con crestas desiguales y cimas desplazadas: evita el cono repetido.
  const radial=40,levels=18,positions=[],indices=[],colors=[];
  const tint=new THREE.Color();
  for(let iy=0;iy<=levels;iy++){
    const t=iy/levels,profile=Math.pow(Math.max(0,1-t),.72);
    const cx=Math.sin(seed*1.71)*radius*.13*t,cz=Math.cos(seed*1.13)*radius*.12*t;
    for(let ix=0;ix<=radial;ix++){
      const a=ix/radial*Math.PI*2;
      const ridge=1+.17*Math.sin(a*3+seed)+.09*Math.cos(a*5-seed*.7)+.055*Math.sin(a*9+seed*1.9);
      const erosion=.035*Math.sin(iy*1.7+a*6+seed);
      const r=radius*profile*Math.max(.55,ridge+erosion);
      const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      const y=height*t+(iy>2&&iy<levels-2?Math.sin(a*4+seed)*.22+Math.cos(a*7-seed)*.12:0);
      positions.push(x,y,z);
      const strata=.035*Math.sin(iy*.9+a*3+seed);
      tint.setHSL(.105+strata,.16,.37+strata*.6);colors.push(tint.r,tint.g,tint.b);
    }
  }
  for(let iy=0;iy<levels;iy++)for(let ix=0;ix<radial;ix++){
    const p=iy*(radial+1)+ix,q=p+radial+1;
    indices.push(p,q,p+1,p+1,q,q+1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
export function createRegion(scene){
  const group=new THREE.Group();scene.add(group);
  const groundGeo=new THREE.PlaneGeometry(260,260,180,180),groundMat=new THREE.MeshStandardMaterial({color:0xaaa58a,map:makeGroundTexture(),roughness:1});
  // Poly Haven CC0: suelo forestal escaneado, con relieve normal y rugosidad.
  groundMat.map=loadPbrTexture("forrest_ground_01","diff",20,THREE.SRGBColorSpace);
  groundMat.normalMap=loadPbrTexture("forrest_ground_01","nor_gl",20);
  groundMat.normalScale.set(.48,.48);
  groundMat.roughnessMap=loadPbrTexture("forrest_ground_01","rough",20);
  groundMat.needsUpdate=true;
  const ground=new THREE.Mesh(groundGeo,groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
  const pos=ground.geometry.attributes.position,colors=[],c=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=-pos.getY(i),h=terrainHeight(x,z);pos.setZ(i,h);
    const patch=(Math.sin(x*.17+z*.11)+Math.cos(z*.13-x*.09))*.025;
    c.setHSL(.235+patch,.24+Math.abs(patch),clamp(.31+Math.sin(x*.07+z*.05)*.035,.25,.38));colors.push(c.r,c.g,c.b);
  }
  ground.geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));ground.geometry.computeVertexNormals();ground.material.vertexColors=true;group.add(ground);

  const bark=mat(0x8a7354),barkLight=mat(0x73573a),leafA=mat(0xffffff,.98),leafB=mat(0xffffff,.98),leafC=mat(0xffffff,.98),rockMat=mat(0x77766a,.96);
  const leafTexture=makeLeafTexture();leafTexture.repeat.set(2,2);
  for(const foliage of[leafA,leafB,leafC]){foliage.map=leafTexture;foliage.color.setHex(foliage===leafA?0xb6c49a:foliage===leafB?0x9eae83:0xc0c99a);foliage.needsUpdate=true;}
  // Corteza fotogramétrica CC0 de Poly Haven.
  bark.map=loadPbrTexture("bark_brown_01","diff",2,THREE.SRGBColorSpace);
  bark.normalMap=loadPbrTexture("bark_brown_01","nor_gl",2);bark.normalScale.set(.65,.65);
  bark.roughnessMap=loadPbrTexture("bark_brown_01","rough",2);bark.needsUpdate=true;
  // Roca estratificada para los macizos montañosos.
  rockMat.map=loadPbrTexture("rock_face","diff",2,THREE.SRGBColorSpace);
  rockMat.normalMap=loadPbrTexture("rock_face","nor_gl",2);rockMat.normalScale.set(.72,.72);
  rockMat.roughnessMap=loadPbrTexture("rock_face","rough",2);rockMat.needsUpdate=true;
  const trunkGeo=new THREE.CylinderGeometry(.25,.52,5.8,9,4),branchGeo=new THREE.CylinderGeometry(.09,.18,2.8,7,2);
  const crownGeo=organicGeometry(1,3,13),trunks=new THREE.InstancedMesh(trunkGeo,bark,260),crownsA=new THREE.InstancedMesh(crownGeo,leafA,260),crownsB=new THREE.InstancedMesh(crownGeo,leafB,260),crownsC=new THREE.InstancedMesh(crownGeo,leafC,260);
  const dummy=new THREE.Object3D();let treeCount=0;
  for(let x=-112;x<=112;x+=8.5)for(let z=-112;z<=112;z+=9.5){
    if(Math.hypot(x,z)<23||Math.abs(x)<11||Math.abs(z)<9||Math.random()<.48||treeCount>=260)continue;
    const px=x+(Math.random()-.5)*6,pz=z+(Math.random()-.5)*7,s=.78+Math.random()*.85,base=terrainHeight(px,pz);
    dummy.position.set(px,base+2.85*s,pz);dummy.scale.set(.72*s,s,.72*s);dummy.rotation.set(0,Math.random()*6,0);dummy.updateMatrix();trunks.setMatrixAt(treeCount,dummy.matrix);
    dummy.position.set(px,base+6.15*s,pz);dummy.scale.set(2.0*s,2.25*s,1.8*s);dummy.rotation.set(Math.random()*.12,Math.random()*6,Math.random()*.12);dummy.updateMatrix();crownsA.setMatrixAt(treeCount,dummy.matrix);
    dummy.position.set(px-1.05*s,base+6.5*s,pz+.4*s);dummy.scale.set(1.15*s,1.35*s,1.2*s);dummy.rotation.set(0,Math.random()*6,0);dummy.updateMatrix();crownsB.setMatrixAt(treeCount,dummy.matrix);
    dummy.position.set(px+1.0*s,base+5.8*s,pz-.45*s);dummy.scale.set(1.25*s,1.5*s,1.15*s);dummy.rotation.set(0,Math.random()*6,0);dummy.updateMatrix();crownsC.setMatrixAt(treeCount,dummy.matrix);treeCount++;
  }
  for(const mesh of[trunks,crownsA,crownsB,crownsC]){mesh.count=treeCount;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);}

  const bushGeo=organicGeometry(1,1,21),rockGeo=organicGeometry(1,1,7),bushes=new THREE.InstancedMesh(bushGeo,leafB,520),rocks=new THREE.InstancedMesh(rockGeo,rockMat,210);let bi=0,ri=0;
  for(let i=0;i<760;i++){
    const x=(Math.random()-.5)*218,z=(Math.random()-.5)*218;if(Math.hypot(x,z)<20||Math.abs(x)<9||Math.abs(z)<8)continue;const y=terrainHeight(x,z);
    if(i%3){if(bi>=520)continue;dummy.position.set(x,y+.25,z);dummy.scale.set(.45+Math.random()*.8,.25+Math.random()*.45,.45+Math.random()*.8);dummy.rotation.set(Math.random(),Math.random()*6,Math.random());dummy.updateMatrix();bushes.setMatrixAt(bi++,dummy.matrix);}
    else{if(ri>=210)continue;dummy.position.set(x,y+.35,z);dummy.scale.set(.35+Math.random()*1.1,.25+Math.random()*.7,.4+Math.random()*1.2);dummy.rotation.set(Math.random(),Math.random()*6,Math.random());dummy.updateMatrix();rocks.setMatrixAt(ri++,dummy.matrix);}
  }
  bushes.count=bi;rocks.count=ri;bushes.castShadow=rocks.castShadow=true;bushes.receiveShadow=rocks.receiveShadow=true;group.add(bushes,rocks);

  // Hierba baja en pequeños grupos: aporta escala sin llenar de polígonos el móvil.
  const grassMat=new THREE.MeshStandardMaterial({color:0x82905a,roughness:1,side:THREE.DoubleSide}),grassGeo=new THREE.BufferGeometry();
  const verts=[];for(let i=0;i<3;i++){const a=i*Math.PI/3,w=.055,h=.22+i*.045;verts.push(-w,0,0,w,0,0,Math.cos(a)*.025,h,Math.sin(a)*.025);}
  grassGeo.setAttribute("position",new THREE.Float32BufferAttribute(verts,3));grassGeo.computeVertexNormals();
  const grass=new THREE.InstancedMesh(grassGeo,grassMat,900);let gi=0;
  for(let i=0;i<1300&&gi<900;i++){const x=(Math.random()-.5)*220,z=(Math.random()-.5)*220;if(Math.hypot(x,z)<17)continue;dummy.position.set(x,terrainHeight(x,z)+.015,z);dummy.rotation.y=Math.random()*6;const s=.5+Math.random()*1.5;dummy.scale.set(s,s,s);dummy.updateMatrix();grass.setMatrixAt(gi++,dummy.matrix);}
  grass.count=gi;group.add(grass);

  // Montañas erosionadas de silueta irregular, en lugar de conos idénticos.
  for(let i=0;i<42;i++){
    const a=i/42*Math.PI*2,r=119+Math.random()*12,h=20+Math.random()*24,w=10+Math.random()*10;
    const mountainMat=new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(.19+Math.random()*.035,.16,.52+Math.random()*.07),map:rockMat.map,normalMap:rockMat.normalMap,roughnessMap:rockMat.roughnessMap,normalScale:new THREE.Vector2(.8,.8),roughness:1,vertexColors:true});
    const mesh=new THREE.Mesh(makeMountain(w,h,i*2.31),mountainMat);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    // El anillo inferior se entierra ligeramente en el terreno: evita montañas flotantes.
    mesh.position.set(x,terrainHeight(x,z)-1.6,z);
    mesh.rotation.y=Math.random()*6;mesh.rotation.z=(Math.random()-.5)*.08;
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }

  // Sendero de tierra apisonada con bordes irregulares y piedras sueltas.
  const pathMat=mat(0x766b50),stoneGeo=organicGeometry(1,1,5);
  for(let i=0;i<58;i++){
    const z=-7-i*1.42,x=Math.sin(i*.16)*2+(Math.random()-.5)*.65,y=terrainHeight(x,z)+.045;
    const stone=new THREE.Mesh(stoneGeo,pathMat);stone.position.set(x,y,z);stone.rotation.set(Math.random()*.08,Math.random()*6,Math.random()*.08);stone.scale.set(1.15+Math.random()*.9,.08+Math.random()*.07,.55+Math.random()*.6);stone.receiveShadow=true;group.add(stone);
  }
  const temple=new THREE.Group(),templeBase=terrainHeight(0,-72);
  const base=new THREE.Mesh(new THREE.BoxGeometry(19,1.5,14),rockMat);base.position.y=.8;base.castShadow=true;base.receiveShadow=true;temple.add(base);
  const pillarGeo=new THREE.CylinderGeometry(1.05,1.28,10,12,2);
  for(const x of[-7,-2.4,2.4,7]){
    const p=new THREE.Mesh(pillarGeo,mat(0x858b7c));p.position.set(x,6.2,-4);p.castShadow=true;p.receiveShadow=true;temple.add(p);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(2.8,.55,2.8),mat(0xa99b77));cap.position.set(x,11.2,-4);temple.add(cap);
  }
  const roof=new THREE.Mesh(makeMountain(11,4.6,4),mat(0x344a42));roof.position.set(0,13,-4);roof.rotation.y=Math.PI/4;roof.castShadow=true;temple.add(roof);
  const door=new THREE.Mesh(new THREE.BoxGeometry(4,6,.6),mat(0x101a1a));door.position.set(0,3.8,3.1);temple.add(door);
  const lintel=new THREE.Mesh(new THREE.BoxGeometry(6,.6,1),mat(0xc4a76a));lintel.position.set(0,7,3.2);temple.add(lintel);temple.position.set(0,templeBase,-72);group.add(temple);

  const waterMat=new THREE.MeshPhysicalMaterial({color:0x246c70,roughness:.16,metalness:.08,transparent:true,opacity:.84,clearcoat:.9,clearcoatRoughness:.12});
  const water=new THREE.Mesh(new THREE.CircleGeometry(12,72),waterMat);water.rotation.x=-Math.PI/2;water.position.set(34,terrainHeight(34,-24)+.08,-24);group.add(water);
  const crystals=[],crystalMat=new THREE.MeshStandardMaterial({color:0x55c9c4,emissive:0x176c72,emissiveIntensity:1.3,roughness:.2,metalness:.25}),runeMat=new THREE.MeshBasicMaterial({color:0x9af8e9,transparent:true,opacity:.48});
  for(const[x,z,h]of[[-18,-8,5],[19,-14,7],[28,20,4],[-25,25,6]]){
    const ob=new THREE.Group(),stone=new THREE.Mesh(new THREE.OctahedronGeometry(.9,1),crystalMat);stone.scale.set(.8,h/2,.8);stone.position.y=h/2+1;stone.castShadow=true;ob.add(stone);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.35,.025,6,48),runeMat);ring.rotation.x=Math.PI/2;ring.position.y=1.5;ob.add(ring);ob.position.set(x,terrainHeight(x,z),z);group.add(ob);crystals.push({stone,ring,phase:Math.random()*Math.PI*2,baseY:stone.position.y});
  }
  const fireMat=new THREE.MeshStandardMaterial({color:0xffa45b,emissive:0xd94b19,emissiveIntensity:2});
  for(const x of[-5.5,5.5]){
    const brazier=new THREE.Group(),stem=new THREE.Mesh(new THREE.CylinderGeometry(.18,.32,1.7,8),mat(0x766344));stem.position.y=.85;brazier.add(stem);
    const flame=new THREE.Mesh(new THREE.SphereGeometry(.28,10,12),fireMat);flame.scale.set(.8,1.7,.8);flame.position.y=1.9;brazier.add(flame);
    brazier.position.set(x,templeBase,-64);group.add(brazier);
  }
  const hemi=new THREE.HemisphereLight(0xd9e8dc,0x343b2c,1.05);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe5bd,2.35);sun.position.set(-45,75,35);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=sun.shadow.camera.bottom=-100;sun.shadow.camera.right=sun.shadow.camera.top=100;sun.shadow.bias=-.00018;scene.add(sun);
  const fill=new THREE.DirectionalLight(0x9cc9d1,.42);fill.position.set(45,28,-60);scene.add(fill);
  const fireLights=[];for(const x of[-5.5,5.5]){const light=new THREE.PointLight(0xff9a52,1.7,12,2);light.position.set(x,templeBase+2.2,-64);scene.add(light);fireLights.push(light);}
  return{group,update(dt){
    const t=performance.now()*.001;
    for(const c of crystals){c.stone.position.y=c.baseY+Math.sin(t*1.4+c.phase)*.16;c.stone.rotation.y+=dt*.35;c.ring.rotation.z+=dt*.22;}
    water.material.opacity=.8+Math.sin(t*1.7)*.045;
    for(const l of fireLights)l.intensity=1.4+Math.sin(t*9+l.position.x)*.35;
  }};
}

// Alias para la colocación de assets y sus colisiones.
export const heightAt=terrainHeight;
