'use strict';
// Call after ordinary ramp surfaces and before the oldZ-floor check:
// if (r.spiral) { floor=spiralFloor(r.spiral,x,y,oldZ,floor,floorRadius); if (floor===null) return null; }
// Blender metres. Try every turn at this azimuth, so the lower landing cannot snap to the upper flight.
function spiralFloor(s,x,y,oldZ,floor,radius=.24) {
  const dx=x-s.center[0],dy=y-s.center[1],r=Math.hypot(dx,dy);
  if(r>s.outer+radius+.04) return floor;
  if(r<s.inner-radius-.04) return null;
  const tau=2*Math.PI,phase=((Math.atan2(dy,dx)-s.start)%tau+tau)%tau;
  const edge=r<s.inner+.045+radius || r>s.outer-.045-radius;
  const levels=[];
  for(let angle=phase;angle<s.count*s.step-1e-10;angle+=tau) {
    const h=(1+Math.floor((angle+1e-10)/s.step))*s.rise;
    levels.push(h);
    if(!edge && h<=oldZ+.29)floor=Math.max(floor,h);
  }
  for(const h of levels) {
    if(edge && h+1.04>floor+.08 && h-.30<floor+1.72)return null;
    if(!edge && h>floor+.29 && h-.30<floor+1.72)return null;
  }
  return oldZ-floor>.39 ? null : floor;
}


const {THREE:T,GLTFLoader}=Gallery3D;
const $=id=>document.getElementById(id);
const args=new URLSearchParams(location.search);
const initialCase=args.get('case');
const ids=['japan','china','tower'],mobile=matchMedia('(pointer:coarse)').matches;
let en=(args.get('lang')||navigator.language).toLowerCase().startsWith('en');
const tr=(zh,eng)=>en?eng:zh;
const names={},eras={};
const entry={japan:[-13.8,-1.4,0,.99],china:[55.6,-2.55,0,1.32],tower:[155.14,.48,0,innerWidth<innerHeight?-1.86:-1.63,.11]};
let selected=ids.includes(initialCase)?initialCase:(ids[Number(initialCase)-1]||'japan');
let guide,renderer,camera,scene,sun,hemi,composer,contact,player,live=false,previous=0,frame=0,boosted=false;
let tunnelResource,tunnelPromise,guidePromise,drag,stick,showMore=false,activeCaption=null,alpha=0;
let eco=false,high=false,loadingHall=false,currentQuality,lowTime=0,pixelScale=1,lastGPUResize=0,contextLost=false;
const keys=new Set(),rooms=new Map(),loader=new GLTFLoader(),axes={x:0,y:0},look=new T.Vector3();
const floorRadius=.24,eyeHeight=1.62;
const skies=new Map(),sightRay=new T.Ray(),box=new T.Box3(),crossing=new T.Vector3(),spotlights=new Map();
const requests=new Map(),links={},progress=new Map(),assetHeaders={"./assets/exhibit/exhibit-china-printshop.glb":["china",4002220,1940636],"./assets/exhibit/exhibit-china-typecase.glb":["china",1148312,471740],"./assets/exhibit/exhibit-japan-lamp.glb":["japan",975472,338984],"./assets/exhibit/exhibit-japan-workbench.glb":["japan",2880712,1546992],"./assets/exhibit/exhibit-mill-cotton.glb":["japan",697352,608476],"./assets/exhibit/exhibit-street-cart.glb":["china",1110036,1510476],"./assets/exhibit/exhibit-street-clock.glb":["china",7461612,2343076],"./assets/exhibit/exhibit-street-papers.glb":["china",713596,344420],"./assets/exhibit/exhibit-tower-breath.glb":["tower",989728,444480],"./assets/exhibit/exhibit-tower-pack.glb":["tower",480300,183116],"./assets/geometry/china.glb":["china",9669788,4438200],"./assets/geometry/japan.glb":["japan",11784716,4464696],"./assets/geometry/tower.glb":["tower",9206544,3534116],"./assets/geometry/tunnels.glb":["tunnels",946100,608536],"./assets/sculpture/china-counselor.glb":["china",1897660,700048],"./assets/sculpture/china-customer.glb":["china",3116868,890144],"./assets/sculpture/china-printer.glb":["china",1694868,522384],"./assets/sculpture/china-runner.glb":["china",2216344,779652],"./assets/sculpture/china-vendor.glb":["china",3280392,998996],"./assets/sculpture/china.glb":["china",2645752,920556],"./assets/sculpture/japan-carrier.glb":["japan",4628972,1259988],"./assets/sculpture/japan-clerk.glb":["japan",2113764,687500],"./assets/sculpture/japan-feeder.glb":["japan",1770904,695920],"./assets/sculpture/japan-inspector.glb":["japan",3177428,1004108],"./assets/sculpture/japan-roving.glb":["japan",1455856,498420],"./assets/sculpture/japan-winder.glb":["japan",1892248,681908],"./assets/sculpture/japan-worker.glb":["japan",2103164,704896],"./assets/sculpture/japan.glb":["japan",1789040,676416],"./assets/sculpture/tower-attendee.glb":["tower",2085960,642136],"./assets/sculpture/tower-clinician.glb":["tower",2405084,795168],"./assets/sculpture/tower-coach.glb":["tower",2136704,752840],"./assets/sculpture/tower-colleague.glb":["tower",2322660,774996],"./assets/sculpture/tower-visitor.glb":["tower",2632992,910020],"./assets/sculpture/tower.glb":["tower",2410204,916780]};
function setText(id,value){if($(id).textContent!==value)$(id).textContent=value}
function fileUrl(kind,id){
  if(kind==='museum')return './assets/guide.json?v=daylight';
  const ext=kind==='sky'||kind==='photo'?'.jpg':'.glb';
  return './assets/'+kind+'/'+id+ext;
}
const halls=document.querySelectorAll('[data-hall]'),courseHome=$('course-home');
function updateLanguage(){
  document.documentElement.lang=tr('zh-CN','en');
  document.title=tr('被改写的劳动心智 · 三馆漫游','Rewritten Minds at Work · Walkthrough');
  Object.assign(names,tr({japan:'日本计时工场',china:'民国印刷街',tower:'当代正念中庭'},
    {japan:'Japanese workshop',china:'Republican print street',tower:'Mindfulness atrium'}));
  Object.assign(eras,tr({japan:'20 世纪初 · 日本',china:'民国时期 · 中国',tower:'1979 年至当代 · 西方职场'},
    {japan:'Early 20th century · Japan',china:'Republican China',tower:'1979 to today · Western workplaces'}));
  setText('course-home',tr('← 返回课程','← Back to course'));
  setText('location-label',tr('位置图','Map'));$('location').setAttribute('aria-label',tr('切换位置图','Toggle map'));
  setText('kicker',tr('文明与交流 · 三馆漫游','THREE HALLS  /  WALKTHROUGH'));
  $('title').innerHTML=tr('被改写的<br>劳动心智','Rewritten Minds<br>at Work');
  setText('summary',mobile?tr('左手摇杆行走，右手拖动转向。靠近人物，停下读展签。','Move with the thumbstick. Drag to look. Approach a person and pause to read.'):
    tr('走进工场、印刷街与办公楼。靠近展品，停下读它的故事。','Walk from the workshop to the book trade and today’s office. Pause by an exhibit to read its story.'));
  for(const b of halls)b.querySelector('span').textContent=names[b.dataset.hall];
  for(const b of document.querySelectorAll('.lang'))b.textContent=tr('EN','中文');
  setText('enter',tr('进入展馆　↗','Enter　↗'));setText('film',tr('观看实录','Watch film'));
  setText('back',tr('入口与画质','Lobby / quality'));
  setText('focus',boosted?tr('退出近看','Zoom out'):tr('近看','Zoom in'));
  setText('interact',showMore?tr('恢复近读','Read nearby'):tr('远读展签','Read farther'));
  setText('instructions',tr('WASD / 方向键移动 · 拖动或 Q / E 转向 · Shift 快走','WASD / arrows to walk · Drag or Q / E to turn · Shift to hurry'));
  ['quality','chooser','world','stick'].forEach((id,i)=>$(id).setAttribute('aria-label',tr(['画质','选择起始展馆','展馆实景','触摸移动摇杆'],['Quality','Choose starting hall','Three-dimensional gallery','Thumbstick'])[i]));
  [...$('quality').options].forEach((q,i)=>q.textContent=tr(['节能','均衡','精细'],['Economy','Balanced','Detailed'])[i]);
  if(activeCaption)paintCaption(activeCaption);
  if(!live)status();
}
function assetSize(u){const p=assetHeaders[u];return $('quality').value==='eco'&&p[2]?p[2]:p[1];}
$('quality').onchange=status;
function status(){
  const paths=Object.keys(assetHeaders).filter(url=>assetHeaders[url][0]===selected||assetHeaders[url][0]==='tunnels');
  const size=paths.reduce((n,url)=>n+assetSize(url),0);
  if(loadingHall){
    const ready=paths.reduce((n,u)=>n+(progress.get(u)||0),0);
    const frac=size>0?Math.min(100,Math.round(ready*100/size)):0;
    setText('introstatus',frac<100?tr('正在载入 ','Downloading ')+frac+'%':tr('正在准备材质和光影…','Preparing materials and lighting…'));
    $('progress').style.setProperty('--loaded',frac+'%');
  }else if(size>0){
    setText('introstatus',tr('本馆约 ','First hall ~ ')+Math.ceil(size/1e6)+' MB'+tr('，行进时预载邻馆。',' · Other halls load as you walk.'));
  }
}
for(const b of document.querySelectorAll('.lang'))b.onclick=()=>{en=!en;updateLanguage()};
for(const b of halls)b.onclick=()=>{
  if(loadingHall)return;
  selected=b.dataset.hall;$('cover').style.backgroundImage='url("'+fileUrl('photo',selected)+'")';
  halls.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  status();
};
if(['1','2','3'].includes(initialCase))courseHome.href='../index.html#case'+initialCase;
document.querySelector('[data-hall="'+selected+'"]').click();
const choices=['eco','balanced','high'];
$('quality').value=choices.includes(args.get('quality'))?args.get('quality'):(mobile?'eco':'balanced');
updateLanguage();
function setup(){
  if(!MeshoptDecoder.supported)throw Error(tr('浏览器不支持模型解码。请观看实录。','Model decoder unavailable. Watch the film instead.'));
  const quality=$('quality').value;
  if(renderer&&quality===currentQuality)return;
  currentQuality=quality;eco=quality==='eco';high=quality==='high';
  pixelScale=1;lowTime=0;
  if(!renderer){
    loader.setMeshoptDecoder(MeshoptDecoder);
    renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:mobile?'default':'high-performance'});
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
    renderer.info.autoReset=false;
    scene=new T.Scene();scene.background=new T.Color(0x99a4a8);scene.fog=new T.FogExp2(0xaab1ab,.0063);
    camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.075,140);camera.rotation.order='YXZ';
    sun=new T.DirectionalLight(0xffe2b9,3.5);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-35,right:35,top:29,bottom:-29,near:.5,far:105});sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun,sun.target);
    hemi=new T.HemisphereLight(0xd8e5ed,0x635239,1.05);scene.add(hemi);
  }
  if(tunnelResource){
    for(const {gate} of vestibules){scene.remove(gate);dispose(gate)}
    vestibules.length=0;scene.remove(tunnelResource);dispose(tunnelResource);tunnelResource=tunnelPromise=null;
  }
  sun.shadow.map?.dispose();sun.shadow.map=null;
  const res=high?4096:eco?1024:2048;
  sun.shadow.mapSize.set(res,res);sun.shadow.bias=-.00024;sun.shadow.normalBias=eco?.038:high?.015:.023;
  if(composer){for(const pass of composer.passes)pass.dispose?.();composer.dispose();contact=null;composer=null}
  if(high&&renderer.extensions.has('EXT_color_buffer_float')){
    composer=new Gallery3D.EffectComposer(renderer);
    if(renderer.capabilities.maxSamples>=4){
      composer.renderTarget1.samples=4;
      composer.renderTarget2.samples=4;
    }
    composer.addPass(new Gallery3D.RenderPass(scene,camera));
    contact=new Gallery3D.SSAOPass(scene,camera,innerWidth,innerHeight,12);
    contact.kernelRadius=.20;contact.minDistance=.003;contact.maxDistance=.023;
    composer.addPass(contact);composer.addPass(new Gallery3D.OutputPass());
  }
  size();
}
function size(){
  if(!renderer)return;
  const pixels=high?4608000:eco?830000:2073600;
  const ratio=Math.min(devicePixelRatio||1,Math.sqrt(pixels/(innerWidth*innerHeight)),eco?1.35:1.6)*pixelScale;
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  composer?.setPixelRatio(ratio);composer?.setSize(innerWidth,innerHeight);
  if(contact){contact.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
    contact.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);}
}
addEventListener('resize',size);

function dispose(root){
  if(!root)return;
  const meshes=new Set(),mats=new Set(),textures=new Set(),rigs=new Set();
  root.traverse(o=>{if(!o.isMesh)return;if(o.skeleton)rigs.add(o.skeleton);meshes.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){
    mats.add(m);Object.values(m).forEach(t=>{if(t?.isTexture)textures.add(t);});
  }});meshes.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());textures.forEach(x=>{x.dispose();x.source?.data?.close?.();});rigs.forEach(x=>x.dispose());
}
// Linked compressed assets are fetched only for the active hall and its upcoming neighbour.
function urls(id){
  return [fileUrl('geometry',id),
    ...guide.cast.filter(p=>p.hall===id).map(p=>fileUrl('sculpture',p.id)),
    ...guide.extras.filter(p=>p.hall===id).map(p=>fileUrl('exhibit',p.id))];
}
function fetchModel(url){
  if(requests.has(url))return requests.get(url).job;
  const handle=new AbortController();
  const pack=assetHeaders[url];
  const r={handle,job:null,id:pack[0]};
  requests.set(url,r);if(r.id===warming)fetched.add(url);
  r.job=(async()=>{
    const path=(eco&&pack[2]!==0)?url.replace('./assets/','./assets-lite/'):url;
    const res=await fetch(path,{signal:handle.signal,cache:'default'});
    if(!res.ok)throw Error('HTTP '+res.status);
    let data;
    if(res.body?.getReader){
      const bytes=new Uint8Array(assetSize(url)),reader=res.body.getReader();
      let pos=0;
      for(;;){
        const chunk=await reader.read();
        if(chunk.done)break;
        bytes.set(chunk.value,pos);pos+=chunk.value.byteLength;
        if(!handle.signal.aborted){progress.set(url,pos);if(loadingHall)status()}
      }
      if(pos!==bytes.length)throw Error(tr('文件不完整，请刷新页面。','Incomplete download. Reload this page.'));
      data=bytes.buffer;
    }else data=await res.arrayBuffer();
    progress.set(url,data.byteLength);if(loadingHall)status()
    return data;
  })().catch(e=>{if(requests.get(url)===r)requests.delete(url);throw e});
  return r.job;
}
let warming=null,activeHall=null,warmSeq=0;const fetched=new Set();
function prefetch(id){
  if(warming===id)return;
  warming=id;const seq=++warmSeq;fetched.clear();
  for(const [url,r] of requests)if(r.id!==id&&r.id!==activeHall&&r.id!=='tunnels'){
    r.handle.abort();requests.delete(url);progress.delete(url);
  }
  if(!id)return;
  // Keep only compressed network bytes here. Decoding the next hall waits
  // until the opaque dogleg, so two full scenes never share GPU memory.
  const queue=urls(id).slice();
  const next=async()=>{while(warmSeq===seq&&warming===id&&queue.length){const u=queue.shift();if(!fetched.has(u))await fetchModel(u)}};
  for(let i=0;i<3;i++)next().catch(()=>{}); // Any failed request is retried on demand.
}
// The atrium shell and bronze see the open skylight. Keep this bounce
// separate from the people, the corridor materials and the room light pool.
function atriumDaylight(m){
  if(m.name==='Low-iron exterior glazing'){
    m.opacity=.025;
    m.depthWrite=false;
    m.fog=false;
    return;
  }
  const skyline=/^Metropolitan daylight/.test(m.name);
  const facade=/^(City |District glass)|city concrete/i.test(m.name);
  // Four LDR city plates already contain their own distant atmospheric
  // perspective. Avoid a second layer of exponential fog on them.
  if(skyline||facade)m.fog=false;
  if(m.name==='Lamp')return;
  m.customProgramCacheKey=()=>skyline?'city-plate':facade?'city-facade':'atrium-bounce';
  m.onBeforeCompile=shader=>{
    if(skyline){
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 city = diffuseColor.rgb;
        float overcast = min(city.r,min(city.g,city.b));
        vec3 clear = mix(vec3(.19,.63,1.42),vec3(.90,1.28,1.7),smoothstep(.68,.89,overcast));
        outgoingLight = city * mix(vec3(1.84,2.06,2.42),clear*1.43,smoothstep(.34,.60,overcast));
        #include <opaque_fragment>`);
      return;
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n'+(facade?`
        reflectedLight.indirectDiffuse *= vec3(1.75,2.05,2.68);
        reflectedLight.indirectSpecular *= vec3(1.65,2.02,2.68);
        reflectedLight.directDiffuse *= vec3(1.55,1.43,1.39);
        totalEmissiveRadiance *= vec3(1.32,1.55,1.93);
      `:`
        reflectedLight.indirectDiffuse *= vec3(2.05,1.99,2.53);
        reflectedLight.indirectSpecular *= vec3(1.57,1.63,2.13);
        reflectedLight.directDiffuse *= vec3(2.38,2.32,2.35);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.110,.108,.180);
      `));
  };
}


async function asset(url,signal){
  const data=await fetchModel(url);
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  requests.delete(url);
  const gltf=await loader.parseAsync(data,''),out=gltf.scene;
  out.animations=gltf.animations;
  if(signal?.aborted){dispose(out);throw new DOMException('Cancelled','AbortError');}
  const actor=url.includes('/sculpture/'),visited=new Set();
  out.traverse(o=>{
    if(!actor){o.updateMatrix();o.matrixAutoUpdate=false}
    if(!o.isMesh)return;
    const mats=[].concat(o.material);
    const micro=mats.every(m=>/eyelash|baby hair|ocular margin|lacrimal|brow follicle/i.test(m.name));
    o.userData.micro=micro;
    for(const m of mats){
      if(visited.has(m))continue;
      visited.add(m);
      if(url.endsWith('/geometry/tower.glb')||url.endsWith('/exhibit-tower-breath.glb'))atriumDaylight(m);
      if(url.endsWith('/tunnels.glb') && /passage wall|passage floor|overhead/i.test(m.name)){
        // Warm indirect wall bounce. Low-brightness screens still resolve
        // the grain and the corner between lights, with no extra shadow pass.
        m.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
            'outgoingLight += vec3(.020,.015,.011) * (.48 + clamp(diffuseColor.rgb*2.4,0.,1.25));\n#include <opaque_fragment>');
        };
        m.customProgramCacheKey=()=> 'corridor-bounce-v1';
      }
      if(m.map)m.map.anisotropy=Math.min(eco?2:high?8:4,renderer.capabilities.getMaxAnisotropy());
      // These glass objects otherwise force an entire extra opaque pass.
      if(m.transmission>0){
        if(m.transmission>.35){m.transparent=true;m.opacity=.20;m.depthWrite=false;}
        m.transmission=0;
      }
    }
    o.castShadow=!micro&&mats.some(m=>!m.transparent);
    o.receiveShadow=true;
  });
  out.matrixAutoUpdate=true;
  return out;
}
// Low-cost grounding where a rotating character meets a flat floor.
function actorContact(p,g){
  if(contact)return;
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v; void main(){v = uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){float a=max(1.-dot(v,v),0.);gl_FragColor=vec4(.045,.033,.024,.33*a*a);}'
  });
  const disc=new T.Mesh(new T.PlaneGeometry(1.24,.93),mat);
  disc.position.set(p.position[0],p.position[2]+.012,-p.position[1]);
  disc.rotation.x=-Math.PI/2;disc.rotation.z=p.yaw_blender_deg*Math.PI/180;g.add(disc);
}
function resetSky(){
  if(!scene)return;
  scene.environment=null;scene.background=new T.Color(0x514d45);
  for(const promise of skies.values())promise.then(v=>v.dispose(),()=>{});
  skies.clear();
}

function mount(mesh,item,group){
  mesh.position.set(item.position[0],item.position[2],-item.position[1]);
  mesh.rotation.y=item.yaw_blender_deg*Math.PI/180;
  if(item.scale)mesh.scale.set(item.scale[0],item.scale[2],item.scale[1]);
  group.add(mesh);renderer.shadowMap.needsUpdate=true;
}
async function loadSky(id){
  if(!skies.has(id))skies.set(id,new T.TextureLoader().loadAsync(fileUrl('sky',id)).then(texture=>{
    texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.SRGBColorSpace;return texture;
  }));
  return skies.get(id);
}
// Skin pigment, eyelids and anterior cornea are independently modelled.
function portraitLight(group,id){
  const seen=new Set();
  group.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material;
    if(seen.has(m))return;
    seen.add(m);
    const key=m.name.toLowerCase();
    if(/skin|ocular margin|lacrimal|tarsal tissue/.test(key)){
      const warmCast=id==='china'?.76:id==='tower'?.89:1;
      m.color.r*=warmCast;m.color.g*=id==='china'?.94:1;
      if(key.startsWith('skin')){
        m.roughness=.57;
        if(m.isMeshPhysicalMaterial){m.clearcoat=.024;m.clearcoatRoughness=.52;}
      }
    }else if(/native vermilion/.test(key)&&id==='china'){
      m.color.r*=.84;m.color.b*=.72;
    }else if(/iris |corneal/.test(key)&&m.isMeshPhysicalMaterial){
      // The physically lit tear film picks up the actual reflected
      // window light when the eyelid and viewer clear the specular angle.
      m.roughness=.19;m.clearcoat=.12;m.clearcoatRoughness=.16;m.specularIntensity=.52;
    }else if(/scleral/.test(key)){
      m.color.multiplyScalar(.91);
      m.roughness=.29;
    }
  });
}

function prepareRoomLights(id,g){
  const lights=[];
  for(const source of guide.lights[id]?.spots||[]){
    const color=id==='china'&&source.temperatureKelvin>=4600?0xffe8ca:id==='japan'&&source.temperatureKelvin>=5500?0xeaf0ff:id==='japan'?0xffd9a9:0xffbe80;
    const lamp=new T.SpotLight(color,source.intensityLumens*(id==='china'?.019:.21)/Math.PI,source.attenuationRadiusMeters,
      source.outerConeDegrees*Math.PI/180,1-source.innerConeDegrees/source.outerConeDegrees,2);
    const [x,y,z]=source.position,[tx,ty,tz]=source.target;
    lamp.position.set(x,z,-y);lamp.target.position.set(tx,tz,-ty);
    lights.push(lamp);
  }
  if(id==='japan'){
    const hall=guide.rooms.find(room=>room.room===id);
    for(const cabinet of hall.collisions.filter(c=>c.id.startsWith('north cabinet '))){
      const x=(cabinet.min[0]+cabinet.max[0])/2,front=cabinet.min[1];
      const fill=new T.SpotLight(0xffeedb,36,4.2,.79,.85,2);
      fill.name=cabinet.id+' fill';
      fill.position.set(x-.9,2.6,-front+1.72);
      fill.target.position.set(x,1.05,-front-.09);
      lights.push(fill);
    }
  }
  if(id==='china'&&guide.rooms.find(r=>r.room==='china')?.plan){
    for(const src of guide.lights.china.spots){
      const [x,y]=src.target,side=y>0?1:-1;
      const bounce=new T.SpotLight(0xffe2c8,src.id==='Consultation'?12:7.7,3.55,.52,.84,2);
      bounce.name=src.id+' reflected shopfront light';
      bounce.position.set(x-.28,1.58,-y+side*2.06);
      bounce.target.position.set(x,1.58,-y);
      lights.push(bounce);
    }
  }
  // Fixed, short-range reflected lights at the real exhibit marks. No
  // screen-space eye dots or highlights locked to the viewer.
  const room=guide.rooms.find(r=>r.room===id);
  // Candela and eye height above the reading target. Derived at 3.27 s
  // from the posed iris geometry, then judged at each real standing mark.
  const reflected={"china":[.80,-.23],"tower-visitor":[1.5,.05],"japan-inspector":[1.28,-.17],"japan": [2.2, 0.021], "japan-worker": [1.4, 0.005], "japan-clerk": [3.2, 0.022], "japan-roving": [1.55, -0.059], "japan-winder": [2.3, -0.106], "japan-feeder": [1.8, -0.124], "china-printer": [1.7, 0.004], "china-counselor": [1.55, -0.066], "tower": [2.7, 0.076], "tower-attendee": [3.6, 0.178], "tower-clinician": [2.5, 0.161]};
  for(const person of guide.cast.filter(p=>p.hall===id)){
    const marker=room.exhibits.find(e=>e.id==='PERSON-'+person.id);
    if(!marker)continue;
    const [x,y,z]=marker.anchor,a=person.yaw_blender_deg*Math.PI/180;
    const dx=-.22*Math.cos(a)+.86*Math.sin(a),dy=-.22*Math.sin(a)-.86*Math.cos(a);
    const [cd,dz]=reflected[person.id]||[.72,0];
    const pane=new T.PointLight(0xfff9ef,cd,1.65,2);
    pane.name='Reflected window '+person.id;
    pane.position.set(x+dx,z+dz+.145,-y-dy);lights.push(pane);
  }
  spotlights.set(id,lights);
}
// Planar reflection for the actual flooded polygons. Dry stones share their boundaries.
function createStreetReflection(shell) {
  if(eco||!renderer.extensions.has("EXT_color_buffer_float"))return null;
  const wet=[];
  shell.traverse(o=>{
    if(!o.isMesh)return;
    for(const mat of Array.isArray(o.material)?o.material:[o.material]){
      for(const map of [mat.map,mat.roughnessMap,mat.normalMap]){
        if(map)map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      }
      if(mat.name==='Rain-polished stone')wet.push([o,mat]);
    }
  });
  if(!wet.length)return null;
  const target=new T.WebGLRenderTarget(high?736:448,high?414:252,{type:T.HalfFloatType,depthBuffer:true});
  const mirror=new T.PerspectiveCamera(),projection=new T.Matrix4(),direction=new T.Vector3();
  const clipping=[new T.Plane(new T.Vector3(0,1,0),-.016)];
  const horizon=new T.Vector3(),last=new T.Matrix4();
  const vp=new T.Matrix4(),frustum=new T.Frustum();
  shell.updateMatrixWorld(true);
  const bounds=wet.map(([o])=>new T.Box3().setFromObject(o));
  let stamp=-10;
  for(const [object,mat] of wet){
    mat.clearcoat=.11;mat.clearcoatRoughness=.16;mat.envMapIntensity=.28;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.rainVP={value:projection};shader.uniforms.rainMap={value:target.texture};
      shader.vertexShader='uniform mat4 rainVP; varying vec4 rainCoord;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nrainCoord=rainVP*modelMatrix*vec4(transformed,1.0);');
      shader.fragmentShader='uniform sampler2D rainMap; varying vec4 rainCoord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 rainUV=rainCoord.xy/rainCoord.w*0.5+0.5;
        float grazing=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);
        vec2 uvRipple=clamp(rainUV+normal.xy*0.0007,0.001,0.999);
        vec3 reflectedStreet=texture2D(rainMap,uvRipple).rgb;
        outgoingLight=mix(outgoingLight,reflectedStreet,0.13+0.65*grazing);
        #include <opaque_fragment>
      `);
    };
    mat.customProgramCacheKey=()=> 'museum-street-puddle-v1';
    mat.needsUpdate=true;
  }
  return {
    target,
    update(t){
      camera.updateMatrixWorld();
      if(t-stamp<(last.equals(camera.matrixWorld)?.25:high?.03:.08))return;
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      if(!bounds.some(b=>frustum.intersectsBox(b)))return;
      last.copy(camera.matrixWorld);stamp=t;
      mirror.position.copy(camera.position);mirror.position.y*=-1;
      camera.getWorldDirection(direction);direction.y*=-1;
      mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
      mirror.lookAt(horizon.copy(mirror.position).add(direction));mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);mirror.updateMatrixWorld();
      projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const oldTarget=renderer.getRenderTarget(),oldPlanes=renderer.clippingPlanes;
      const oldShadow=renderer.shadowMap.needsUpdate;
      try{
        for(const [object] of wet)object.visible=false;
        renderer.clippingPlanes=clipping;renderer.setRenderTarget(target);
        renderer.shadowMap.needsUpdate=false;
        renderer.clear();renderer.render(scene,mirror);
      }finally{
        for(const [object] of wet)object.visible=true;
        renderer.setRenderTarget(oldTarget);renderer.clippingPlanes=oldPlanes;renderer.shadowMap.needsUpdate=oldShadow;
      }
    },
    dispose(){target.dispose();}
  };
}

function resident(id){
  if(rooms.has(id))return rooms.get(id);
  const controller=new AbortController(),g=new T.Group();
  const bundle={id,controller,g,performers:[],ready:false,people:0,extra:0,replaced:[],job:null,error:null};rooms.set(id,bundle);scene.add(g);
  bundle.job=(async()=>{
    try{
      const [shell,background]=await Promise.all([asset(fileUrl('geometry',id),controller.signal),loadSky(id)]);
      if(controller.signal.aborted){dispose(shell);return;}
      g.add(shell);
      if(id==='china')bundle.reflection=createStreetReflection(shell);
      bundle.background=background;prepareRoomLights(id,g);
      renderer.shadowMap.needsUpdate=true;
      const arrival=player?[player.x,player.y]:entry[id];
      const near=p=>Math.hypot(p.position[0]-arrival[0],p.position[1]-arrival[1]);
      const work=[
        ...guide.cast.filter(p=>p.hall===id).sort((a,b)=>near(a)-near(b)).map(p=>async()=>{
          const figure=await asset(fileUrl('sculpture',p.id),controller.signal);
          applyAuthoredRoughness(figure,p.roughness);portraitLight(figure,p.id);
          figure.userData.museumPerson=p.id;
          mount(figure,p,g);actorContact(p,g);bundle.people++;
          if(figure.animations.length){
            // Small independently skinned features move well outside the
            // first-pose bounds. Enclose the entire actor for view culling.
            const micro=[];figure.traverse(o=>{
              if(o.userData.micro)micro.push(o);
              if(!o.isSkinnedMesh)return;
              if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
              o.boundingSphere=o.geometry.boundingSphere.clone();
              o.boundingSphere.radius+=1.25;
            });
            const mixer=new T.AnimationMixer(figure);
            const clip=figure.animations[0];
            mixer.clipAction(clip).play();
            // A shared clock keeps a conversation in phase even when partners arrive in different HTTP requests.
            mixer.setTime(performanceTime);
            bundle.performers.push({id:p.id,mixer,clip,micro});
          }
        }),
        ...guide.extras.filter(p=>p.hall===id).map(p=>async()=>{
          const replacement=await asset(fileUrl('exhibit',p.id),controller.signal);
          const hide=new Set(p.replaceNodes||[]);
          if(hide.size)shell.traverse(o=>{
            const name=hide.has(o.userData.name)?o.userData.name:o.name;
            if(hide.has(name)){o.visible=false;bundle.replaced.push(name);}
          });
          mount(replacement,p,g);bundle.extra++;
        })
      ];
      // Bound peak memory, retaining only compressed bytes in the transfer queue.
      async function loadNext(){
        while(work.length&&!controller.signal.aborted)await work.shift()();
      }
      await Promise.all([loadNext(),loadNext(),...(eco?[]:[loadNext()])]);
      renderer.shadowMap.needsUpdate=true;
      
bundle.ready=!controller.signal.aborted;
    }catch(e){if(!controller.signal.aborted){bundle.error=e.message;$('loading').textContent=e.message;}}
  })();return bundle;
}
function evict(id){
  for(const path of urls(id))progress.delete(path);
  const r=rooms.get(id);if(!r)return;r.controller.abort();r.reflection?.dispose();
  for(const {mixer} of r.performers){mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot());}
  r.performers.length=0;scene.remove(r.g);dispose(r.g);rooms.delete(id);spotlights.delete(id);
}
let streamX=null;
const visited=new Set(),seenLabels=new Set();
// Physical sliding leaves live with the tunnels. Even a cold transfer never
// exposes the equirectangular environment through an unloaded room entrance.
const vestibules=[];
function buildVestibules(){
  if(vestibules.length)return;
  const cube=new T.BoxGeometry(1,1,1);
  const materials=[
    new T.MeshStandardMaterial({color:0x36291e,roughness:.72,emissive:0x100d0b}),
    new T.MeshStandardMaterial({color:0x574030,roughness:.63,emissive:0x1a130e}),
    new T.MeshStandardMaterial({color:0xa07947,metalness:.57,roughness:.42,emissive:0x332515})
  ];
  // Continue the existing aged wood grain over the ten battens of each leaf.
  // Reuse the resident surface and avoid an extra texture request.
  let timber;
  tunnelResource.traverse(o=>{for(const m of [].concat(o.material||[]))if(/passage wall/i.test(m.name)&&m.map)timber=m.map;});
  if(timber){
    const panel=materials[1];panel.map=timber;panel.color.setHex(0xc0aa93);
    panel.emissive.setHex(0x0f0c09);
    panel.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      #if defined(USE_MAP) && defined(USE_INSTANCING)
        vec3 leaf=(instanceMatrix*vec4(position,1.)).xyz;
        vMapUv=vec2(.5+leaf.z*.28,leaf.y*.292);
      #endif`);};
  }
  for(const path of guide.tunnels.paths)for(const [x,y] of [path[0],path.at(-1)]){
    const room=guide.rooms.find(r=>r.doors.some(d=>Math.hypot(d.center[0]-x,d.center[1]-y)<.02));
    if(!room)throw Error('未匹配廊口 '+x);
    const inward=Math.sign(room.center[0]-x),gate=new T.Group(),leaves=[];
    gate.name='Recessed passage doors '+x;gate.position.set(x-.28*inward,0,-y);
    scene.add(gate);
    for(const side of [-1,1]){
      const leaf=new T.Group(),parts=[[],[],[]];gate.add(leaf);leaves.push({leaf,side});
      // A stepped meeting stile allows the leaves to overlap without
      // coplanar surfaces. The outer panel edges extend into both reveals.
      function box(m,d,z,y,w,h,t){
        const a=new T.Matrix4().makeScale(t,h,w);
        a.setPosition(-inward*d,y,side*z);parts[m].push(a);
      }
      box(0,0,.95,1.68,1.9,4,.070);
      if(side===1)box(0,.051,0,1.68,.072,4,.034);
      for(let k=0;k<10;k++)box(1,.040,.14+k*.164,1.71,.157,3.34,.013);
      box(2,.051,.060,1.71,.012,3.43,.011);
      for(const h of [.20,2.81,2.85])box(2,.054,.92,h,1.68,.012,.011);
      for(const h of [.95,1.30])box(2,.081,.166,h,.044,.038,.066);
      box(2,.123,.166,1.125,.028,.40,.028);
      parts.forEach((matrices,k)=>{
        const batch=new T.InstancedMesh(cube,materials[k],matrices.length);
        matrices.forEach((m,j)=>batch.setMatrixAt(j,m));leaf.add(batch);
      });
    }
    vestibules.push({room:room.room,x,y,gate,leaves,open:0});
  }
}
function updateVestibules(dt,initial=false){
  for(const door of vestibules){
    const room=rooms.get(door.room);
    const pass=room?.ready&&room.g.visible;
    // When the room is retired the bend already hides this end from view.
    door.open=!pass?0:initial?1:Math.min(1,door.open+dt/.88);
    door.gate.visible=door.open<1;
    if(door.gate.visible){
      const offset=1.91*T.MathUtils.smootherstep(door.open,0,1);
      for(const {leaf,side} of door.leaves)leaf.position.z=side*offset;
    }
  }
}
function waitingAtDoor(x,y){
  const d=vestibules.find(d=>d.open<1&&Math.abs(x-d.x)<.80&&Math.abs(y-d.y)<1.8);
  if(d)$('loading').textContent=rooms.get(d.room)?.error||(tr('正在载入 ','Loading ')+names[d.room]);
  return !!d;
}

function stream(){
  const walking=player.x-(streamX??player.x);streamX=player.x;
  let id=stageAt(player.x)?.room;
  const offset=player.x<72?0:1;
  const x=player.x-72*offset;
  // Switch inside the opaque transverse section, while neither hall is
  // visible. A 1.4 m hysteresis band prevents repeated loads on turns.
  if(!id){
    if(x<35||player.y>.70)id=ids[offset];
    else if(x>39||player.y<-.70)id=ids[offset+1];
    else id=activeHall||ids[offset];
  }
  if(id!==activeHall){
    seenLabels.clear();
    activeHall=id;
    for(const key of rooms.keys())if(key!==id){evict(key);renderer.renderLists.dispose();resetSky();}
    if(warming!==id)prefetch(id);
  }
  const r=resident(id);r.g.visible=r.ready;
  const i=ids.indexOf(id),dx=player.x-i*72;
  r.fromCenter=Math.abs(dx);
  if(!r.ready)return;
  visited.add(id);
  if(warming===id)prefetch(null);
  if(player.z>.60||!walking)return;
  // One existing, decoded room plus at most one compressed transfer.
  // Do not cancel a speculative transfer when circling back across the
  // hall. Change the destination only at a real corridor.
  const heading=Math.sign(walking),ahead=dx*heading,target=ids[i+heading];
  if(!target)return;
  if(ahead>=24&&ahead<32){prefetch(target);return}
  if(warming||Math.abs(dx)>24)return;
  const net=navigator.connection;
  if(net?.saveData)return;
  const limited=net?.type==='cellular'||['slow-2g','2g'].includes(net?.effectiveType);
  const near=ahead>=16&&Math.abs(player.y-heading*4)<7;
  const early=!limited&&!visited.has(target)&&
    (ahead>=2||seenLabels.size>=2&&ahead>=-9);
  if(early||near)prefetch(target);
}
function world(){
  if(!guidePromise)guidePromise=fetch(fileUrl('museum','guide.json')).then(r=>{
    if(!r.ok)throw Error('HTTP '+r.status);return r.json();
  }).then(data=>{
    guide=data;
    for(const r of guide.rooms){
      r.actors=guide.cast.filter(a=>a.hall===r.room);
      r.candidates=r.exhibits.map(e=>({
        id:e.id,title:e.title,titleEn:e.titleEn,zh:e.text,en:e.en,room:r.room,
        anchor:e.anchor,person:e.kind==='person',
        label:e.kind==='person'?[e.anchor[0],e.anchor[1],e.anchor[2]+.44]:
          (e.label||[e.anchor[0],e.anchor[1],e.anchor[2]+.56]),
        position:new T.Vector3(e.anchor[0],e.anchor[2],-e.anchor[1]),
        screen:new T.Vector3(),focus:new T.Vector3()
      }));
    }
    return data;
  }).catch(e=>{guidePromise=null;throw e});
  return guidePromise;
}
const points=[],cones=[],pasLights=[];
function preparePassageLights(){
  for(const p of [...points,...cones]){scene.remove(p);if(p.target)scene.remove(p.target);}
  points.length=cones.length=pasLights.length=0;
  // Fixed-size light pools prevent shader recompiles and pixel work for
  // dozens of distant bulbs. Copy the nearest real sources, fading the last slots.
  for(let j=0;j<(eco?4:high?9:6);j++){
    const p=new T.PointLight(0xffbc70,0,1,2);points.push(p);scene.add(p);
  }
  for(let j=0;j<(eco?3:high?9:5);j++){
    const p=new T.SpotLight(0xffe3bd,0,1,.7,.7,2);cones.push(p);scene.add(p,p.target);
  }
  for(const s of guide.tunnels.lamps){
    const l=new T.PointLight(0xffbc70,s.watt*.24,5.4,2);
    l.position.set(s.pos[0],s.pos[2],-s.pos[1]);pasLights.push(l);
  }
}
const lastLights=new T.Vector3(Infinity,0,0);
let lastLightRoom=null;
function poolLights(room){
  if(lastLightRoom===room&&lastLights.distanceToSquared(camera.position)<.001)return;
  lastLightRoom=room;lastLights.copy(camera.position);
  const opts=spotlights.get(room?.id)||[];
  for(const [sources,dest] of [[opts.filter(l=>l.isSpotLight),cones],[pasLights.concat(opts.filter(l=>l.isPointLight)),points]]){
    for(const s of sources)s.userData.distance=(s.target||s).position.distanceTo(camera.position);
    sources.sort((a,b)=>a.userData.distance-b.userData.distance);
    const threshold=sources[dest.length]?.userData.distance??1000;
    dest.forEach((p,j)=>{
      const s=sources[j];
      if(!s){p.intensity=0;return;}
      const d=s.userData.distance;
      p.intensity=s.intensity*T.MathUtils.smoothstep(threshold-d,0,1.8)*(1-T.MathUtils.smoothstep(d,19,32));
      p.position.copy(s.position);p.color.copy(s.color);p.distance=s.distance;
      if(p.target){
        p.target.position.copy(s.target.position);p.angle=s.angle;p.penumbra=s.penumbra;
      }
    });
  }
}

function stageAt(x){
  return guide.rooms.find(room=>Math.abs(x-room.center[0])<=24.03);
}
function light(){
  const r=stageAt(player.x);
  const idx=activeHall;
  const center=guide.rooms.find(room=>room.room===idx).center[0];
  const away=Math.abs(player.x-center);
  const bright=1-T.MathUtils.smoothstep(away,24,30);
  const background=rooms.get(idx)?.background;
  if(background&&scene.background!==background){scene.background=background;scene.environment=background;
    scene.backgroundRotation.y=({japan:1.84,china:.65,tower:2.15})[idx];scene.environmentRotation.y=scene.backgroundRotation.y;
  }
  scene.backgroundIntensity=idx==='japan'?.8:1.05;
  hemi.intensity=.19+.44*(1-bright)+(idx==='japan'?.29:idx==='china'?.58:.51)*bright;
  scene.environmentIntensity=(idx==='japan'?.49:idx==='tower'?.75:.65)*bright;
  const northlight=guide.lights[idx]?.northlightSun;
  sun.intensity=(northlight?.webIntensity??(idx==='japan'?3.86:idx==='tower'?3.07:2.51))*bright;
  if(sun.userData.room!==idx){
    sun.userData.room=idx;
    if(northlight){
      const [x,y,z]=northlight.position,[tx,ty,tz]=northlight.target;
      sun.position.set(x,z,-y);sun.target.position.set(tx,tz,-ty);
    }else{
      sun.position.set(center-(idx==='japan'?18:13),idx==='japan'?13:30,idx==='japan'?37:-24);
      sun.target.position.set(center,1,0);
    }
    sun.color.setHex(idx==='japan'?0xffe6c5:idx==='china'?0xffe9ca:0xffe7c7);
    renderer.shadowMap.needsUpdate=true;
  }
  setText('where',r?names[r.room]:tr('转场暗廊','Passage'));
  const hall=rooms.get(idx);poolLights(hall?.ready?hall:null);
}
function allowed(x,y,oldZ){
  if(waitingAtDoor(x,y))return null;
  const r=stageAt(x);
  const bodyFrom=oldZ+.12,bodyTo=oldZ+1.69;
  if(!r){
    if(x<24||x>120||x>=48&&x<=96)return null;
    let inside=false;
    for(const path of guide.tunnels.paths)for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],loX=Math.min(a[0],b[0]),hiX=Math.max(a[0],b[0]),loY=Math.min(a[1],b[1]),hiY=Math.max(a[1],b[1]);
      const half=guide.tunnels.clear_width/2-floorRadius;
      if(x>=loX-half&&x<=hiX+half&&y>=loY-half&&y<=hiY+half)inside=true;
    }
    return inside&&oldZ<.36?0:null;
  }
  if(!rooms.get(r.room)?.ready){
    const pending=rooms.get(r.room);
    $('loading').textContent=pending?.error||(tr('正在载入 ','Loading ')+names[r.room]);
    return null;
  }
  if(x<-23.7||x>167.68||Math.abs(y)>16.65)return null;
  let floor=0;
  for(const ramp of r.ramps){
    const q=ramp.quad,bx=q.map(v=>v[0]),by=q.map(v=>v[1]);
    if(x<Math.min(...bx)-.035||x>Math.max(...bx)+.035||y<Math.min(...by)-.035||y>Math.max(...by)+.035)continue;
    const d=q.find(v=>Math.abs(v[0]-q[0][0])>.02);
    const h=d?q[0][2]+(x-q[0][0])/(d[0]-q[0][0])*(d[2]-q[0][2]):q[0][2];
    if(h<=oldZ+.29)floor=Math.max(floor,h);
  }
  if(r.spiral){
    floor=spiralFloor(r.spiral,x,y,oldZ,floor,floorRadius);
    if(floor===null)return null;
  }
  if(oldZ-floor>.39)return null;
  for(const c of r.collisions){
    if(bodyFrom>=c.max[2]||bodyTo<=c.min[2])continue;
    if(x>c.min[0]-floorRadius&&x<c.max[0]+floorRadius&&y>c.min[1]-floorRadius&&y<c.max[1]+floorRadius)return null;
  }
  for(const p of r.actors){
    if(Math.abs(floor-p.position[2])<.7&&Math.hypot(p.position[0]-x,p.position[1]-y)<.40)return null;
  }
  return floor;
}
function walk(dt){
  player.yaw+=dt*(Number(keys.has('KeyE'))-Number(keys.has('KeyQ')))*1.5;
  let forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-axes.y;
  let right=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+axes.x;
  const len=Math.max(1,Math.hypot(forward,right));const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?4.5:2.45;
  forward=forward/len*speed*dt;right=right/len*speed*dt;
  const dx=Math.sin(player.yaw)*forward+Math.cos(player.yaw)*right;
  const dy=Math.cos(player.yaw)*forward-Math.sin(player.yaw)*right;
  if(dx||dy){
    const hx=allowed(player.x+dx,player.y,player.z);if(hx!==null){player.x+=dx;player.z=hx;}
    const hy=allowed(player.x,player.y+dy,player.z);if(hy!==null){player.y+=dy;player.z=hy;}
  }
  camera.position.set(player.x,player.z+eyeHeight,-player.y);camera.rotation.set(player.pitch,-player.yaw,0,'YXZ');camera.updateMatrixWorld();
}
let planKey='',planTime=-1;
function setPlan(active){
  $('location').setAttribute('aria-expanded',String(active));
  $('plan').hidden=!active;
  planKey='';
}
$('location').onclick=()=>setPlan($('plan').hidden);
// Redraw only an expanded, changing plan. Dimensions use real guide metres.
function drawPlan(time){
  if($('plan').hidden||time-planTime<80)return;
  planTime=time;
  const r=stageAt(player.x),level=Math.round(player.z/3.5);
  const key=[en,r?.room,level,player.x.toFixed(1),player.y.toFixed(1),player.yaw.toFixed(2)].join();
  if(planKey===key)return;
  planKey=key;
  const passage=player.x<72?0:1,center=r?.center[0]??(passage*72+36),scale=r?9.5:16;
  const ctx=$('plan-map').getContext('2d'),X=x=>290+(x-center)*scale,Y=y=>170-y*scale;
  const trace=pts=>{ctx.beginPath();for(const [x,y] of pts)ctx.lineTo(X(x),Y(y));};
  const rect=(a,b,color)=>{ctx.fillStyle=color;ctx.fillRect(X(a[0]),Y(b[1]),Math.max(1,(b[0]-a[0])*scale),Math.max(1,(b[1]-a[1])*scale))};
  ctx.clearRect(0,0,580,340);
  ctx.lineJoin='round';ctx.lineCap='square';
  const gate=(x,y,id,dir)=>{
    if(!ids[id])return;
    const px=X(x)+29*dir,py=Y(y);
    ctx.fillStyle='#e3c285';ctx.fillRect(px-26,py-17,52,34);
    ctx.font='bold 25px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#142a2b';ctx.fillText('0'+(id+1),px,py+1);
  };
  let legend=tr('▲ 位置　● 人物　数字为邻馆','▲ You　● People　 No. = next hall');
  if(!r){
    const path=guide.tunnels.paths[passage];trace(path);ctx.lineWidth=scale*3.5;ctx.strokeStyle='#456061';ctx.stroke();
    gate(...path[0].slice(0,2),passage,-1);gate(...path.at(-1).slice(0,2),passage+1,1);
  }else{
    if(r.room!=='china')legend=tr((level+1)+'层　▲ 位置　● 人物　○ 其他楼层','L'+(level+1)+'　▲ You　● People　○ Other levels');
    const half=r.room==='china'?7:16.5,floor=level*3.5;
    rect([center-24,-half],[center+24,half],level?'#1c3335':'#415d5f');
    ctx.save();
    ctx.beginPath();ctx.rect(X(center-24),Y(half),48*scale,half*2*scale);ctx.clip();
    for(const ramp of r.ramps)if(ramp.quad.some(v=>Math.abs(v[2]-floor)<.3)){
      trace(ramp.quad);ctx.closePath();ctx.fillStyle='#688181';ctx.fill();
    }
    for(const c of r.collisions)if(c.min[2]<floor+1.45&&c.max[2]>floor+.24)rect(c.min,c.max,'#15282a');
    if(r.spiral){
      const s=r.spiral;ctx.beginPath();ctx.arc(X(s.center[0]),Y(s.center[1]),scale*(s.inner+s.outer)/2,0,Math.PI*2);
      ctx.strokeStyle='#9aadaa';ctx.lineWidth=scale*(s.outer-s.inner);ctx.stroke();
    }
    ctx.restore();
    for(const a of r.actors){
      const [x,y,z]=a.position,here=Math.abs(z-floor)<.6;
      ctx.beginPath();ctx.arc(X(x),Y(y),8,0,Math.PI*2);
      ctx.lineWidth=2;ctx.fillStyle=here?'#f0cc84':'#142a2b';ctx.strokeStyle=here?'#0d2123':'#e3c285';
      ctx.fill();ctx.stroke();
    }
    if(!level)for(const {center:[x,y]} of r.doors){
      const dir=Math.sign(x-center);
      gate(x,y,ids.indexOf(r.room)+dir,dir);
    }
  }
  setText('guide-legend',legend);
  ctx.save();ctx.translate(X(player.x),Y(player.y));ctx.rotate(player.yaw);
  ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(11,10);ctx.lineTo(0,6);ctx.lineTo(-11,10);
  ctx.closePath();ctx.fillStyle='#f8f7ee';ctx.lineWidth=3;ctx.strokeStyle='#142a2b';ctx.fill();ctx.stroke();ctx.restore();
}

const delta=new T.Vector3(),screen=new T.Vector3();
function paintCaption(item){
  setText('caption-title',tr(item.title,item.titleEn||item.title));
  setText('caption',item.zh);
  setText('english',en&&item.person?item.en.replace(item.titleEn+' — ',''):item.en);
  setText('era',eras[item.room]);
}
function captions(dt){
  const r=stageAt(player.x);let best=null,bestScore=-Infinity;
  if(r&&!boosted&&$('plan').hidden){
    camera.getWorldDirection(look);
    for(const e of r.candidates){
      const dist=delta.copy(e.position).sub(camera.position).length();
      if(dist>(showMore?8:5)||dist<.28)continue;
      const cos=delta.normalize().dot(look);
      screen.copy(e.position).project(camera);
      if(cos<(showMore?.40:.68)||screen.z<=-1||screen.z>=1||Math.abs(screen.x)>.80||Math.abs(screen.y)>.75)continue;
      sightRay.set(camera.position,delta);
      const blocked=r.collisions.some(c=>{
        box.min.set(c.min[0],c.min[2],-c.max[1]);box.max.set(c.max[0],c.max[2],-c.min[1]);
        const hit=sightRay.intersectBox(box,crossing);
        return !!hit&&camera.position.distanceTo(hit)<dist-.34;
      });
      if(blocked)continue;
      const score=-Math.acos(Math.min(1,Math.max(-1,cos)))*8-dist*.10+(e===activeCaption?.13:0);
      if(score>bestScore){bestScore=score;best=e;
        e.screen.set(e.label[0],e.label[2],-e.label[1]).project(camera);e.focus.copy(screen);}
    }
  }
  const same=activeCaption===best;
  if(!same&&activeCaption&&alpha>.012)alpha=Math.max(0,alpha-dt*3.1);
  else if(best){
    if(!same){alpha=0;paintCaption(best)}
    activeCaption=best;alpha=Math.min(1,alpha+dt*.80);
  }else{activeCaption=null;alpha=0}
  if(activeCaption?.person&&alpha>.5)seenLabels.add(activeCaption.id);
  const card=$('label');
  card.hidden=alpha<.012;
  if(!activeCaption||card.hidden)return;
  const s=activeCaption.screen,w=card.offsetWidth,h=card.offsetHeight;
  const pad=12,minTop=innerHeight<500?49:62,maxBottom=innerHeight-65;
  let x=innerWidth*(s.x+1)*.5,y=innerHeight*(1-s.y)*.5;
  if(activeCaption.person){
    const face=activeCaption.focus,fx=innerWidth*(1+face.x)*.5,fy=innerHeight*(1-face.y)*.5;
    const gap=Math.min(innerWidth*.11,102);
    if(fx>w+gap+pad){x=fx-gap-w*.5;y=fy+h*.28;}
    else if(innerWidth-fx>w+gap+pad){x=fx+gap+w*.5;y=fy+h*.28;}
    else if(fy>minTop+h+gap)y=Math.min(y,fy-gap);
    else if(fy+gap+h<maxBottom)y=fy+gap+h;
    else if(innerWidth>innerHeight)x=fx>innerWidth*.5?pad+w/2:innerWidth-pad-w/2;
    else y=fy<innerHeight*.55?maxBottom:minTop+h;
  }
  const clamp=(a,b,v)=>Math.max(a,Math.min(b,v));
  const px=Math.round(clamp(pad,innerWidth-w-pad,x-w/2)),py=Math.round(clamp(minTop,maxBottom-h,y-h));
  card.style.transform='translate('+px+'px,'+py+'px)';card.style.opacity=alpha.toFixed(3);
}
let performanceTime=0,lastShadow=0;
function performances(dt){
  performanceTime+=dt;
  const r=rooms.get(activeHall);
  if(!r?.ready||!r.g.visible)return;
  // Stop distant motion within the passage and ease it back at the exit.
  const rate=1-T.MathUtils.smoothstep(r.fromCenter||0,24,29);
  if(!rate)return;
  for(const p of r.performers){
    const dist=p.mixer.getRoot().position.distanceTo(camera.position);
    const fine=high||dist<(boosted?17:eco?7:9);
    if(p.fine!==fine){for(const o of p.micro)o.visible=fine;p.fine=fine}
    p.elapsed=(p.elapsed||0)+dt*rate;
    if(high||dist<9||p.elapsed>1/(eco?12:20)){p.mixer.update(p.elapsed);p.elapsed=0}
  }
  if(performanceTime-lastShadow>1/(eco?4:high?16:8)){
    lastShadow=performanceTime;renderer.shadowMap.needsUpdate=true;
  }
}
let nextFrame=0;
function loop(t){
  if(!live||document.hidden){frame=0;return;}
  frame=requestAnimationFrame(loop);
  const interval=1000/(eco?30:high?90:60);
  if(previous&&t<nextFrame-1)return;
  nextFrame=t+interval-Math.max(0,Math.min(interval*.90,t-nextFrame));
  const raw=previous?(t-previous)/1000:0,dt=Math.min(.065,raw);previous=t;
  if(raw>.044&&raw<.12)lowTime+=raw;else lowTime=Math.max(0,lowTime-dt*.7);
  if(!high&&lowTime>3&&pixelScale>.71&&t-lastGPUResize>8000){
    lowTime=0;pixelScale=Math.max(.70,pixelScale*.86);lastGPUResize=t;size();
  }
  walk(dt);stream();updateVestibules(dt);performances(dt);light();drawPlan(t);captions(dt);renderer.info.reset();
  if(player.x>47&&player.x<97)rooms.get('china')?.reflection?.update(performanceTime);
  if(composer)composer.render();else renderer.render(scene,camera);
  const r=rooms.get(activeHall);
  if(r?.ready)setText('loading','');
  else if(r&&!r.error){
    if(!r.paths)r.paths=urls(activeHall);
    const size=r.paths.reduce((n,path)=>n+assetSize(path),0);
    const done=r.paths.reduce((n,path)=>n+(progress.get(path)||0),0);
    const pct=Math.min(100,Math.floor(100*done/size));
    setText('loading',names[activeHall]+' · '+(pct===100?tr('准备光影…','Preparing light…'):tr('载入 ','Loading ')+pct+'%'));
  }
  else if(r?.error)setText('loading',tr('载入失败。请返回入口再试。','Load failed. Return to the lobby to retry.'));
}
function showBusy(busy){
  loadingHall=busy;
  for(const b of [...halls,$('quality'),$('enter')])b.disabled=busy;
  $('progress').hidden=!busy;status();
}
function clean(){
  for(const id of rooms.keys())evict(id);
  for(const r of requests.values())r.handle.abort();
  requests.clear();progress.clear();visited.clear();seenLabels.clear();resetSky();
  activeHall=warming=lastLightRoom=null;warmSeq++;
  renderer?.renderLists.dispose();
}
async function begin(){
  if(loadingHall||live)return;
  showBusy(true);let error='';
  try{
    if(contextLost)throw Error('Context lost');
    setup();await world();preparePassageLights();
    if(!tunnelPromise)tunnelPromise=asset(fileUrl('geometry','tunnels')).then(g=>{tunnelResource=g;scene.add(g)}).catch(e=>{tunnelPromise=null;throw e});
    else progress.set(fileUrl('geometry','tunnels'),assetSize(fileUrl('geometry','tunnels')));
    activeHall=selected;prefetch(selected);
    const room=resident(selected);
    await Promise.all([room.job,tunnelPromise]);
    if(contextLost||!room.ready||room.error)throw Error(room.error||'Load failed');
    const [x,y,z,yaw,pitch=0]=entry[selected];player={x,y,z,yaw,pitch};
    buildVestibules();stream();updateVestibules(0,true);
    walk(0);light();setText('loading','');
    showMore=boosted=false;alpha=0;activeCaption=null;
    // Keep the photograph and progress visible through the first GPU upload.
    status();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    if(!contextLost&&selected==='china')room.reflection?.update(performanceTime);
    if(composer)composer.render();else renderer.render(scene,camera);
    if(contextLost)throw Error('Context lost');
    live=true;previous=nextFrame=0;
    $('focus').setAttribute('aria-pressed','false');$('interact').setAttribute('aria-pressed','false');updateLanguage();
    $('lobby').hidden=true;$('visitor').hidden=false;
    if(!frame)frame=requestAnimationFrame(loop);
  }catch(e){
    error=contextLost?tr('显存不足，请刷新后试用节能档。','Refresh and try Economy mode.'):
      tr('未能进入。请重试或观看实录。','Could not enter. Retry or watch the film.')+' '+e.message;
    clean();
  }
  showBusy(false);if(error)setText('introstatus',error);
}
function releaseInput(){
  keys.clear();axes.x=axes.y=0;stick=null;drag=null;
  $('stick').firstElementChild.style.transform='';
}
function leave(){
  setPlan(false);const room=activeHall;live=false;cancelAnimationFrame(frame);frame=0;
  streamX=null;releaseInput();$('lobby').hidden=false;$('visitor').hidden=true;showMore=false;
  if(document.pointerLockElement)document.exitPointerLock();
  if(camera){camera.fov=65;camera.updateProjectionMatrix()}
  clean();
  if(room)document.querySelector('[data-hall="'+room+'"]').click();
  status();$('enter').focus();
}
$('enter').addEventListener('click',begin);$('back').addEventListener('click',leave);
function toggleFocus(){
  setPlan(false);boosted=!boosted;camera.fov=boosted?36:65;camera.updateProjectionMatrix();
  $('focus').setAttribute('aria-pressed',String(boosted));updateLanguage();
}
$('focus').onclick=toggleFocus;
$('interact').onclick=()=>{setPlan(false);if(boosted)toggleFocus();showMore=!showMore;$('interact').setAttribute('aria-pressed',String(showMore));updateLanguage()};
addEventListener('keydown',e=>{
  if(!live)return;
  if(['KeyQ','KeyE','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();keys.add(e.code)}
  if(e.code==='KeyM'&&!e.repeat)setPlan($('plan').hidden);
  if(e.code==='Escape'){if($('plan').hidden)leave();else setPlan(false)}
  if(e.code==='KeyZ'&&!e.repeat)toggleFocus();
});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',releaseInput);
document.addEventListener('visibilitychange',()=>{
  releaseInput();cancelAnimationFrame(frame);frame=previous=nextFrame=0;
  if(live&&!document.hidden)frame=requestAnimationFrame(loop);
});
$('world').addEventListener('webglcontextlost',()=>{
  contextLost=true;leave();setText('introstatus',tr('画面中断。请刷新页面并选节能档。','Graphics interrupted. Reload and select Economy mode.'));
});

const canvas=$('world');
canvas.addEventListener('pointerdown',e=>{if(!live)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};});
canvas.addEventListener('pointermove',e=>{if(!live||!drag||e.pointerId!==drag.id)return;
  player.yaw+=(e.clientX-drag.x)*.005;player.pitch=Math.max(-1.15,Math.min(1.15,player.pitch-(e.clientY-drag.y)*.004));
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};
});
canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
const pad=$('stick');function moveStick(e){if(stick!==e.pointerId)return;
  const box=pad.getBoundingClientRect();let x=(e.clientX-box.left-box.width/2)/32,y=(e.clientY-box.top-box.height/2)/32;
  const m=Math.max(1,Math.hypot(x,y));axes.x=x/m;axes.y=y/m;pad.firstElementChild.style.transform='translate('+axes.x*21+'px,'+axes.y*21+'px)';
}
pad.addEventListener('pointerdown',e=>{stick=e.pointerId;pad.setPointerCapture(e.pointerId);moveStick(e);});
pad.addEventListener('pointermove',moveStick);for(const type of ['pointerup','pointercancel'])pad.addEventListener(type,()=>{stick=null;axes.x=axes.y=0;pad.firstElementChild.style.transform='';});

if(args.get('start')==='1')begin();
