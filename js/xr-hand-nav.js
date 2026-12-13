// Quest 3 native WebXR hand joints + desktop MediaPipe, sharing one gesture classifier.
const $=id=>document.getElementById(id);
const readout=$('xrReadout');
import {Gesture,GestureEngine,dist} from './gestures.js';
function classify(points,engine){
  const wrist=points.wrist,index=points.index,thumb=points.thumb;
  if(!wrist||!index||!thumb)return Gesture.NONE;
  const palm=Math.hypot(index.x-wrist.x,index.y-wrist.y,index.z-wrist.z);
  return engine.update({
    WALK:dist(thumb,index,palm),
    TURN_RIGHT:dist(thumb,points.pinky,palm),
    TURN_LEFT:dist(thumb,points.ring,palm)
  });
}
const jointNames={thumb:'thumb-tip',index:'index-finger-tip',pinky:'pinky-finger-tip',ring:'ring-finger-tip',wrist:'wrist'};
const renderer=window.renderer,scene=window.scene,cam=window.cam,world=window.worldRoot,ctl=window.ctl;
if(!renderer||!scene||!cam||!world)throw new Error('FLOAT viewer did not expose its Three.js scene.');
// Rig is separate from the point-cloud transform root. Both the model and physical head pose
// are scaled exactly once by 1/70 when XR begins.
const rig=new THREE.Group();scene.add(rig);rig.add(cam);
const beacon=new THREE.Mesh(new THREE.SphereGeometry(.45,12,8),new THREE.MeshBasicMaterial({color:0x65d6a6}));
beacon.position.set(.65,-.55,-3.0);cam.add(beacon);
let desktopCameraPose=null;const desktopCameraClip={near:cam.near,far:cam.far};
const engine=new GestureEngine();
let session=null,referenceSpace=null,desktopStream=null,desktopDetector=null,desktopRunning=false,lastVideoTime=-1;
let desktopWalk=false,desktopTurn=0,lastFrame=performance.now();
const SCALE=1/70,SPAWN={x:-2459.6,y:-6721.9,z:1.2}; // Seaport / Pier 15–17 FLOAT test area
let saved={worldScale:world.scale.clone(),worldRotation:world.rotation.clone(),rigScale:rig.scale.clone(),rigPosition:rig.position.clone(),rigRotation:rig.rotation.clone()};
function setStatus(s){readout.textContent=s}
function stopDesktop(){
  desktopRunning=false;desktopStream?.getTracks().forEach(t=>t.stop());desktopStream=null;
  $('webcam')?.pause?.();if($('webcam'))$('webcam').srcObject=null;
  desktopDetector?.close?.();desktopDetector=null;engine.reset();$('handPreview').style.display='none';const c=$('desktopHandCanvas');if(c)c.getContext('2d').clearRect(0,0,c.width,c.height);
  $('stopDesktopHands').disabled=true;$('startDesktopHands').disabled=false;
}
function applyGesture(g){
  if(session){xrGesture=g;return}
  desktopGesture=g;
}
let xrGesture=Gesture.NONE,desktopGesture=Gesture.NONE;
function enterXRMode(){
  desktopCameraPose={position:cam.position.clone(),quaternion:cam.quaternion.clone(),up:cam.up.clone()};
  ctl.enabled=false;
  // Convert the source's Z-up local-metre city frame to WebXR's Y-up frame.
  world.scale.setScalar(SCALE);world.rotation.set(-Math.PI/2,0,0);
  rig.scale.setScalar(SCALE);
  rig.rotation.set(0,0,0);
  rig.position.set(SPAWN.x*SCALE,SPAWN.z*SCALE,-SPAWN.y*SCALE);
  cam.position.set(0,0,0);cam.rotation.set(0,0,0);cam.up.set(0,1,0);cam.near=.002;cam.far=1800;cam.updateProjectionMatrix();
  engine.reset();xrGesture=Gesture.NONE;setStatus('VR active · 1:70 scale · waiting for hands');
}
function exitXRMode(){
  world.scale.set(1,1,1);world.rotation.set(0,0,0);
  rig.scale.set(1,1,1);rig.position.set(0,0,0);rig.rotation.set(0,0,0);
  if(desktopCameraPose){cam.position.copy(desktopCameraPose.position);cam.quaternion.copy(desktopCameraPose.quaternion);cam.up.copy(desktopCameraPose.up)}cam.near=desktopCameraClip.near;cam.far=desktopCameraClip.far;cam.updateProjectionMatrix();
  ctl.enabled=true;ctl.update();engine.reset();xrGesture=Gesture.NONE;
  setStatus('Desktop view · original full-scene scale');
}
async function enterVR(){
  if(!navigator.xr)throw new Error('WebXR is unavailable. Open this GitHub Pages URL in Quest Browser over HTTPS.');
  if(!await navigator.xr.isSessionSupported('immersive-vr'))throw new Error('This browser does not support immersive-vr.');
  stopDesktop();
  // The feature is optional so the session can explain a missing hand feature rather than failing silently.
  session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking','local-floor']});
  try{renderer.xr.setReferenceSpaceType('local-floor')}catch{}
  await renderer.xr.setSession(session);
  try{referenceSpace=await session.requestReferenceSpace('local-floor')}
  catch{referenceSpace=await session.requestReferenceSpace('local')}
  enterXRMode();
  const hasFeature=session.enabledFeatures?.includes('hand-tracking');
  setStatus(hasFeature===false?'VR active · hand-tracking feature not reported':'VR active · show your hands');
  session.addEventListener('end',()=>{session=null;referenceSpace=null;exitXRMode()},{once:true});
}
function readXRHands(frame){
  if(!frame||!referenceSpace||!session)return Gesture.NONE;
  const candidates=[];
  for(const source of session.inputSources){
    if(!source.hand)continue;
    const p={};
    for(const [key,name] of Object.entries(jointNames)){
      const joint=source.hand.get(name),pose=joint&&frame.getJointPose(joint,referenceSpace);
      if(pose)p[key]=pose.transform.position;
    }
    if(Object.keys(p).length===5)candidates.push({points:p,hand:source.handedness||'hand'});
  }
  if(!candidates.length){engine.reset();return Gesture.NONE}
  // Both hands are sampled. One unambiguous command wins by the fixed WALK > RIGHT > LEFT priority.
  const measures=candidates.map(c=>{
    const p=c.points,s=Math.hypot(p.index.x-p.wrist.x,p.index.y-p.wrist.y,p.index.z-p.wrist.z);
    return {hand:c.hand,values:{WALK:dist(p.thumb,p.index,s),TURN_RIGHT:dist(p.thumb,p.pinky,s),TURN_LEFT:dist(p.thumb,p.ring,s)}};
  });
  const values={WALK:Infinity,TURN_RIGHT:Infinity,TURN_LEFT:Infinity};
  for(const item of measures)for(const key of Object.keys(values))values[key]=Math.min(values[key],item.values[key]);
  const g=engine.update(values),chosen=measures.find(x=>x.values[g]===values[g]);
  $('xrReadout').textContent=`VR · ${chosen?.hand||'hands'} · ${g==='NONE'?'no pinch':g} · 1:70`;
  return g;
}
function updateXRLocomotion(dt){
  const g=xrGesture;
  if(g===Gesture.WALK){
    const d=new THREE.Vector3();cam.getWorldDirection(d);d.y=0;
    if(d.lengthSq()>0){d.normalize();rig.position.addScaledVector(d,(1.15/70)*dt)}
  }else if(g===Gesture.RIGHT)rig.rotateY(-1.0*dt);
  else if(g===Gesture.LEFT)rig.rotateY(1.0*dt);
}
window.__xrFrameHook=(time,frame)=>{
  const now=performance.now(),dt=Math.min((now-lastFrame)/1000,.05);lastFrame=now;
  if(session&&frame){xrGesture=readXRHands(frame);updateXRLocomotion(dt)}
  else if(!session&&desktopGesture!==Gesture.NONE){
    const dir=new THREE.Vector3();cam.getWorldDirection(dir);dir.z=0;
    if(dir.lengthSq())dir.normalize();
    if(desktopGesture===Gesture.WALK)cam.position.addScaledVector(dir,2.0*dt);
    else if(desktopGesture===Gesture.RIGHT)cam.rotation.z-=.8*dt;
    else if(desktopGesture===Gesture.LEFT)cam.rotation.z+=.8*dt;
    if(window.render)window.render();
  }
};

$('enterXR').addEventListener('click',()=>enterVR().catch(e=>setStatus('VR error · '+e.message)));
$('resetXR').addEventListener('click',()=>{
  if(session){rig.position.set(SPAWN.x*SCALE,SPAWN.z*SCALE,-SPAWN.y*SCALE);rig.rotation.set(0,0,0);engine.reset();xrGesture=Gesture.NONE}
  else{cam.position.copy(desktopCameraPose.position);cam.quaternion.copy(desktopCameraPose.quaternion);ctl.target.set(0,0,0);ctl.update();window.render()}
});
$('startDesktopHands').addEventListener('click',async()=>{
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('Camera requires HTTPS or localhost.');
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480},audio:false});
    desktopStream=stream;
    const vision=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
    const fileset=await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
    const opts={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numHands:2};
    try{desktopDetector=await vision.HandLandmarker.createFromOptions(fileset,opts)}
    catch{opts.baseOptions.delegate='CPU';desktopDetector=await vision.HandLandmarker.createFromOptions(fileset,opts)}
    const video=$('desktopHandVideo');video.playsInline=true;video.muted=true;video.srcObject=stream;await video.play();$('handPreview').style.display='block';const draw=$('desktopHandCanvas'),ctx=draw.getContext('2d');
    desktopRunning=true;$('startDesktopHands').disabled=true;$('stopDesktopHands').disabled=false;
    setStatus('Desktop · camera active · pinch to navigate');
    const tick=()=>{
      if(!desktopRunning||session)return;
      if(video.currentTime!==lastVideoTime){
        lastVideoTime=video.currentTime;const result=desktopDetector.detectForVideo(video,performance.now());
        draw.width=video.videoWidth||640;draw.height=video.videoHeight||480;ctx.clearRect(0,0,draw.width,draw.height);
        const options=[];
        for(let i=0;i<(result.landmarks||[]).length;i++){
          const l=result.landmarks[i],p={thumb:l[4],index:l[8],ring:l[16],pinky:l[20],wrist:l[0]};
          const s=Math.hypot(p.index.x-p.wrist.x,p.index.y-p.wrist.y,p.index.z-p.wrist.z);
          options.push({hand:result.handednesses?.[i]?.[0]?.categoryName||'hand',values:{WALK:dist(p.thumb,p.index,s),TURN_RIGHT:dist(p.thumb,p.pinky,s),TURN_LEFT:dist(p.thumb,p.ring,s)}});
          for(const point of l){ctx.beginPath();ctx.arc(point.x*draw.width,point.y*draw.height,4,0,Math.PI*2);ctx.fillStyle='#b8e3ce';ctx.fill()}
        }
        const values={WALK:Infinity,TURN_RIGHT:Infinity,TURN_LEFT:Infinity};
        for(const item of options)for(const key of Object.keys(values))values[key]=Math.min(values[key],item.values[key]);
        desktopGesture=options.length?engine.update(values):Gesture.NONE;
        const selected=options.find(o=>o.values[desktopGesture]===values[desktopGesture]);
        if(selected)setStatus(`Desktop · ${selected.hand} · ${desktopGesture}`);
        else{engine.reset();desktopGesture=Gesture.NONE;setStatus('Desktop · no hand / no pinch · stopped')}
      }
      requestAnimationFrame(tick);
    };tick();
  }catch(e){stopDesktop();setStatus('Camera error · '+e.message)}
});
$('stopDesktopHands').addEventListener('click',()=>{stopDesktop();desktopGesture=Gesture.NONE;setStatus('Desktop · camera stopped')});
window.addEventListener('beforeunload',stopDesktop);
