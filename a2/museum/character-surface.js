'use strict';
// The renderer reconstructs a tangent frame from UV derivatives when TANGENT
// is absent. A solid strand with neither has no defined frame for directional
// specular response. Fall back to the same physical material's isotropic lobe
// on that primitive. Leave its authored color, IOR, roughness and topology intact.
function applyAuthoredRoughness(root, values){
  const isotropic=new Map();
  root.traverse(object=>{
    if(!object.isMesh)return;
    const attributes=object.geometry.attributes;
    const resolve=material=>{
      const roughness=values?.[material.name];
      if(Number.isFinite(roughness)&&!material.roughnessMap)material.roughness=roughness;
      if(!(material.anisotropy>0)||attributes.tangent||attributes.uv)return material;
      if(!isotropic.has(material)){
        const copy=material.clone();
        copy.userData.missingTangentAnisotropy=material.anisotropy;
        copy.anisotropy=0;
        isotropic.set(material,copy);
      }
      return isotropic.get(material);
    };
    object.material=Array.isArray(object.material)?object.material.map(resolve):resolve(object.material);
  });
}
