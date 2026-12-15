import * as THREE from "three";

// Degradado de 4 tonos: da el sombreado plano típico del anime.
const ramp=new THREE.DataTexture(new Uint8Array([95,155,215,255]),4,1,THREE.RedFormat);
ramp.minFilter=ramp.magFilter=THREE.NearestFilter;ramp.needsUpdate=true;
export const gradientMap=ramp;

const inks=new Map();
// Contorno: copia de la malla con las caras invertidas, inflada a lo largo de la normal.
export function ink(width){
  let m=inks.get(width);
  if(!m){
    m=new THREE.MeshBasicMaterial({color:0x1b1530,side:THREE.BackSide});
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace("#include <begin_vertex>",`vec3 transformed=position+normalize(normal)*${width.toFixed(5)};`);};
    m.customProgramCacheKey=()=>"ink"+width;inks.set(width,m);
  }
  return m;
}
export function toonMaterial(m){
  return new THREE.MeshToonMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,transparent:m.transparent,opacity:m.opacity,side:m.side,gradientMap:ramp});
}
// Convierte materiales PBR a toon y (opcional) añade contorno.
export function toonify(root,{outline=0}={}){
  const meshes=[];root.traverse(o=>{if(o.isMesh&&!o.userData.anime)meshes.push(o);});
  for(const o of meshes){
    o.userData.anime=true;
    if(!Array.isArray(o.material)&&o.material.type==="MeshStandardMaterial")o.material=toonMaterial(o.material);
    if(outline&&!o.isInstancedMesh){
      const h=o.isSkinnedMesh?new THREE.SkinnedMesh(o.geometry,ink(outline)):new THREE.Mesh(o.geometry,ink(outline));
      if(o.isSkinnedMesh)h.bind(o.skeleton,o.bindMatrix);
      h.userData.anime=true;h.frustumCulled=false;o.add(h);
    }
  }
}
export function createSky(scene){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(480,24,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:"varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 c=mix(vec3(.80,.93,.97),vec3(.28,.56,.93),pow(h,.55));float s=max(dot(p,normalize(vec3(-.45,.75,.35))),0.);c+=vec3(1.,.86,.6)*pow(s,300.)*1.3+vec3(1.,.9,.7)*pow(s,8.)*.12;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"
  }));
  sky.renderOrder=-1;scene.add(sky);return sky;
}
