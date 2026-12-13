const $ = s => document.querySelector(s);
const preview = $("#preview"), canvas = $("#captureCanvas"), ctx = canvas.getContext("2d");
let stream=null, facing="environment", mode="PHOTO", recording=false, recorder=null, chunks=[], track=null;
let zoom=1, gridOn=true, drawerOpen=false, quickOpen=false, timerValue=0, styleIndex=0;
const styles=["STANDARD","VIBRANT","RICH WARM","DRAMATIC"];
const toast = msg => { const t=$("#toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>t.classList.remove("show"),1900); };
const show = (el,on=true)=>el.classList.toggle("hidden",!on);
async function startCamera(){
  try{
    if(stream) stream.getTracks().forEach(t=>t.stop());
    stream=await navigator.mediaDevices.getUserMedia({audio:true,video:{facingMode:facing,width:{ideal:1920},height:{ideal:1080}}});
    preview.srcObject=stream; track=stream.getVideoTracks()[0];
    const caps=track.getCapabilities?.()||{};
    if(caps.zoom){$("#zoomRange").max=Math.min(25,caps.zoom.max);$("#zoomRange").min=caps.zoom.min||.5;}
    toast("Camera connected");
  }catch(e){toast("Camera unavailable — allow camera permission");console.error(e);}
}
function applyZoom(v){
  zoom=Number(v); $("#zoomValue").textContent=zoom.toFixed(1)+"x";
  document.querySelectorAll("[data-zoom]").forEach(b=>b.classList.toggle("active",Number(b.dataset.zoom)===zoom));
  const caps=track?.getCapabilities?.()||{};
  if(caps.zoom && track.applyConstraints) track.applyConstraints({advanced:[{zoom:Math.max(caps.zoom.min,Math.min(caps.zoom.max,zoom))}]}).catch(()=>{});
  else preview.style.transform=`scale(${Math.max(1,zoom)})`;
}
function setMode(m){
  if(recording && m!=="VIDEO") return;
  mode=m; document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===m));
  $("#formatBtn").innerHTML=m==="VIDEO"?"HD <b>30 FPS</b>":m==="PORTRAIT"?"ƒ <b>DEPTH</b>":"JPEG <b>24</b>";
  $("#shutter").classList.toggle("video-mode",m==="VIDEO");
  show($("#apertureBtn"),m==="PORTRAIT");
  toast(m+" MODE");
}
async function capture(){
  if(!stream){toast("Camera not ready");return;}
  if(mode==="VIDEO"){recordVideo();return;}
  if(timerValue){toast("Timer "+timerValue+"s");await new Promise(r=>setTimeout(r,timerValue*1000));}
  const w=preview.videoWidth,h=preview.videoHeight;if(!w||!h){toast("Camera is starting");return;}
  canvas.width=w;canvas.height=h;
  ctx.filter=`brightness(${1+Number($("#tone").value)/180}) sepia(${Math.max(0,Number($("#warmth").value))/220}) hue-rotate(${Number($("#warmth").value)*.25}deg)`;
  ctx.drawImage(preview,0,0,w,h);ctx.filter="none";
  canvas.toBlob(blob=>saveBlob(blob,`UltraCamera_${Date.now()}.jpg`),"image/jpeg",.94);
  toast("Photo captured");
}
function saveBlob(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
  $("#galleryGlyph").textContent="✓";
}
function recordVideo(){
  if(!recording){
    try{
      chunks=[];recorder=new MediaRecorder(stream,{mimeType:MediaRecorder.isTypeSupported("video/webm;codecs=vp9")?"video/webm;codecs=vp9":"video/webm"});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onstop=()=>saveBlob(new Blob(chunks,{type:recorder.mimeType}),`UltraCamera_${Date.now()}.webm`);
      recorder.start();recording=true;$("#shutter").classList.add("recording");toast("Recording");
    }catch(e){toast("Video recording not supported");}
  }else{recorder.stop();recording=false;$("#shutter").classList.remove("recording");toast("Video saved");}
}
$("#shutter").addEventListener("click",capture);
$("#flipBtn").onclick=()=>{facing=facing==="environment"?"user":"environment";startCamera();};
$("#zoomPill").querySelectorAll("button").forEach(b=>b.onclick=()=>applyZoom(b.dataset.zoom));
$("#zoomRange").oninput=e=>applyZoom(e.target.value);
let pressTimer;
$("#zoomPill").addEventListener("pointerdown",()=>{pressTimer=setTimeout(()=>{show($("#zoomPill"),false);show($("#zoomDial"));},420)});
["pointerup","pointerleave","pointercancel"].forEach(ev=>$("#zoomPill").addEventListener(ev,()=>clearTimeout(pressTimer)));
$("#preview").addEventListener("click",e=>{
  const r=preview.getBoundingClientRect();$("#focusBox").style.left=e.clientX+"px";$("#focusBox").style.top=e.clientY+"px";show($("#focusBox"));
  clearTimeout(window.focusTimer);window.focusTimer=setTimeout(()=>show($("#focusBox"),false),2600);
  const caps=track?.getCapabilities?.()||{};if(caps.focusMode?.includes("single-shot"))track.applyConstraints({advanced:[{focusMode:"single-shot"}]}).catch(()=>{});
});
$("#exposure").oninput=e=>{
  const v=Number(e.target.value),caps=track?.getCapabilities?.()||{};
  if(caps.exposureCompensation)track.applyConstraints({advanced:[{exposureCompensation:Math.max(caps.exposureCompensation.min,Math.min(caps.exposureCompensation.max,v))}]}).catch(()=>{});
};
$("#formatBtn").onclick=()=>toast("JPEG capture · browser camera format");
$("#drawerTop").onclick=()=>toggleQuick();
function toggleQuick(){quickOpen=!quickOpen;show($("#quickPanel"),quickOpen);}
$("#quickPanel").querySelectorAll(".segments").forEach(group=>group.addEventListener("click",e=>{
  if(e.target.tagName!=="BUTTON")return;group.querySelectorAll("button").forEach(b=>b.classList.remove("selected"));e.target.classList.add("selected");
  const setting=group.dataset.setting,val=e.target.textContent;
  if(setting==="aspect"){preview.style.objectFit=val==="1:1"?"cover":"cover";toast("Aspect "+val);}
  if(setting==="flash")setFlash(val);
  if(setting==="night")toast("Night mode: "+val+" (software preview)");
  if(setting==="live")toast("Live setting: "+val);
}));
function setFlash(val){
  const caps=track?.getCapabilities?.()||{};
  if(caps.torch){track.applyConstraints({advanced:[{torch:val==="On"}]}).then(()=>toast("Flash "+val)).catch(()=>toast("Flash unavailable"));}
  else toast("Flash not supported by this camera");
}
$("#flashQuick").onclick=()=>setFlash("On");
$("#nightQuick").onclick=()=>toast("Night mode depends on device camera");
$("#liveQuick").onclick=()=>toast("Live Photo is not available in browser camera APIs");
$("#drawerHandle").onclick=()=>toggleDrawer();
$("#drawerClose").onclick=()=>toggleDrawer(false);
function toggleDrawer(force){drawerOpen=force===undefined?!drawerOpen:force;show($("#controlDrawer"),drawerOpen);}
$("#controlDrawer").querySelectorAll("[data-control]").forEach(b=>b.onclick=()=>{
  const c=b.dataset.control;
  if(c==="grid"){gridOn=!gridOn;show($("#gridOverlay"),gridOn);toast("Grid "+(gridOn?"On":"Off"));}
  if(c==="flash")setFlash("On");
  if(c==="timer"){timerValue=timerValue===0?3:timerValue===3?10:0;toast("Timer "+(timerValue?timerValue+"s":"Off"));}
  if(c==="exposure"){show($("#focusBox"));toast("Tap preview to focus · use slider");}
  if(c==="styles"){toggleDrawer(false);openStyles();}
  if(c==="aspect"){toast("Aspect ratio: 4:3");}
  if(c==="live"||c==="night"||c==="filter")toast(c.toUpperCase()+" control is device-dependent");
});
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$("#styleClose").onclick=()=>{show($("#styleEditor"),false);show($("#modePill"));show($("#styleBadge"),false);show($("#styleDots"),false);};
function openStyles(){show($("#styleEditor"));show($("#modePill"),false);show($("#styleBadge"));show($("#styleDots"));$("#styleBadge").textContent=styles[styleIndex];}
$("#styleDots").onclick=()=>{styleIndex=(styleIndex+1)%styles.length;$("#styleBadge").textContent=styles[styleIndex];};
function updateGrade(){preview.style.filter=`brightness(${1+Number($("#tone").value)/180}) sepia(${Math.max(0,Number($("#warmth").value))/220}) hue-rotate(${Number($("#warmth").value)*.25}deg)`;}
$("#tone").oninput=updateGrade;$("#warmth").oninput=updateGrade;
$("#styleReset").onclick=()=>{$("#tone").value=0;$("#warmth").value=0;updateGrade();};
$("#apertureBtn").onclick=()=>toast("Portrait depth simulation depends on device support");
$("#galleryBtn").onclick=()=>toast("Captured files are downloaded by your browser");
window.addEventListener("deviceorientation",e=>{
  if(e.gamma==null)return;const level=Math.abs(e.gamma)<1.5&&Math.abs(e.beta||0)<1.5;$("#level").classList.toggle("levelled",level);
});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
if(!navigator.mediaDevices?.getUserMedia)toast("Open this app on HTTPS or localhost");
startCamera();
