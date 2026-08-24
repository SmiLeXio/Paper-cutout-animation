"use strict";

import { createElement, Undo2, Redo2, ExternalLink, RotateCcw, MousePointer2, Maximize2, Ellipsis, SkipBack, Play, Pause, X, GripVertical, Eye, EyeOff, Lock, LockOpen, Bird, Egg, Bone, Search, Type, Star, StickyNote, Footprints, MoveRight, Sparkles, Waves, Activity, Focus, PenLine } from "lucide";
const LUCIDE = { Undo2, Redo2, ExternalLink, RotateCcw, MousePointer2, Maximize2, Ellipsis, SkipBack, Play, Pause, X, GripVertical, Eye, EyeOff, Lock, LockOpen, Bird, Egg, Bone, Search, Type, Star, StickyNote, Footprints, MoveRight, Sparkles, Waves, Activity, Focus, PenLine };
function iconMarkup(name, className="") { const svg=createElement(LUCIDE[name]||Star,{class:`icon ${className}`,"aria-hidden":"true"}); return svg.outerHTML; }
function hydrateIcons(root=document) { root.querySelectorAll("[data-icon]").forEach(el=>{el.innerHTML=iconMarkup(el.dataset.icon);}); }

const STORAGE_KEY = "paper-stage-project-v1";
const DURATION = 8000;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const clone = (v) => JSON.parse(JSON.stringify(v));
const uid = (p = "id") => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const snap = (v) => Math.round(v / 100) * 100;

const PRESETS = {
  slide: { name: "滑入画面", desc: "从旁边进入", icon: "MoveRight", category: "出现", cls: "enter", duration: 1000, amount: 80 },
  pop: { name: "弹出来", desc: "轻快地出现", icon: "Sparkles", category: "出现", cls: "enter", duration: 700, amount: 60 },
  float: { name: "轻轻漂浮", desc: "自然待机", icon: "Waves", category: "待机", cls: "idle", duration: 3000, amount: 45 },
  wiggle: { name: "纸片抖动", desc: "手工定格感", icon: "Activity", category: "待机", cls: "idle", duration: 2400, amount: 38 },
  pulse: { name: "放大强调", desc: "吸引注意", icon: "Focus", category: "强调", cls: "emphasis", duration: 900, amount: 45 },
  path: { name: "轨迹画笔", desc: "画出运动路线", icon: "PenLine", category: "自定义", cls: "path", duration: 2000 },
  fade: { name: "慢慢淡出", desc: "柔和离开", icon: "EyeOff", category: "离开", cls: "exit", duration: 900, amount: 50 },
  fly: { name: "飞出画面", desc: "快速退场", icon: "ExternalLink", category: "离开", cls: "exit", duration: 900, amount: 85 }
};

const ASSETS = {
  rockLeft: `<path d="M0 105 24 49 61 26l36 14 28-40 53 25 50 80z" fill="#9aab9f" stroke="#e3d7b2" stroke-width="7"/><path d="m25 50 43 23 29-33 32 33 49-48" fill="none" stroke="#71877c" stroke-width="3" opacity=".7"/>`,
  rockRight: `<path d="M0 94 36 47 89 33 121 4l45 24 43-12 42 31 62 47z" fill="#a9b8aa" stroke="#e5d9b5" stroke-width="7"/><path d="m40 48 50 17 31-61 44 49 44-37" fill="none" stroke="#788d81" stroke-width="3" opacity=".7"/>`,
  crow: `<path d="M35 116C9 95 6 50 30 26 52 4 89 11 101 37l24 8-22 11c1 32-15 61-42 71z" fill="#26383b" stroke="#e7d7ae" stroke-width="6"/><path d="M34 67c26-22 50-11 59 16-15 16-34 22-58 16z" fill="#344a4c" stroke="#15282b" stroke-width="2"/><circle cx="77" cy="32" r="6" fill="#e6d49d"/><circle cx="78" cy="32" r="2" fill="#172326"/><path d="m31 112-14 26m44-13 6 20" stroke="#dacba7" stroke-width="5"/>`,
  egg: `<ellipse cx="55" cy="65" rx="45" ry="58" fill="#ddc58f" stroke="#f1dfb5" stroke-width="7"/><path d="M34 22 47 48l-13 19 29 11-10 37M72 18 61 49l22 22-19 17" fill="none" stroke="#9e8051" stroke-width="4"/><circle cx="50" cy="66" r="16" fill="#846c49" opacity=".65"/>`,
  claw: `<g fill="none" stroke="#ead7a9" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"><path d="M84 134 59 94 45 49"/><path d="M83 134 88 78 92 19"/><path d="m84 134 31-51 29-43"/></g><g fill="#5a4b39"><path d="m35 32 10 17 4-27z"/><path d="m86 19 7 1 3-20z"/><path d="m139 43 6-3 11-25z"/><path d="m79 135 9-2 2 25z"/></g>`,
  bone: `<path d="M26 20c-20-16-34 13-13 23l39 31-36 39c-18 15 4 39 20 20l34-42 34 39c15 19 39-3 20-20L87 74l39-34c18-17-8-37-22-18L69 59 37 21c-3-4-7-5-11-1z" fill="#ead7a9" stroke="#f4e5bd" stroke-width="5"/>`,
  magnifier: `<circle cx="70" cy="66" r="50" fill="#86a9a2" fill-opacity=".22" stroke="#e7d4a5" stroke-width="12"/><path d="m106 104 54 67" stroke="#e5d2a3" stroke-width="18" stroke-linecap="round"/><path d="m106 104 54 67" stroke="#3b4541" stroke-width="11" stroke-linecap="round"/><path d="M40 48c14-22 41-28 61-12" fill="none" stroke="#fff8d9" stroke-width="5" opacity=".65"/>`,
  dino: `<path d="M38 122c12-48 29-74 58-82 17-5 29-20 43-27 31-16 80-10 96 15l42 10-32 18c-11 15-35 18-58 16l-8 31c32 12 62 8 91-8 41-23 78-17 96 1-57 1-90 35-129 45-24 6-46 4-65-3l-13 45h-31l9-55-42 12-12 43H51l13-55z" fill="#344b3f" stroke="#ead7aa" stroke-width="7" stroke-linejoin="round"/><path d="M145 25c28-9 63-5 82 13l-29 8" fill="none" stroke="#1c3028" stroke-width="3"/><circle cx="204" cy="30" r="5" fill="#e7d39d"/><path d="m223 47 28-7-22 17" fill="#f2dfb0"/><path d="m89 93 39 21 24-14m20 37 24 37m-40-44-28 53" fill="none" stroke="#22382f" stroke-width="4"/>`,
  title: `<rect x="4" y="4" width="246" height="72" rx="5" fill="#ead59d" stroke="#f5e5bd" stroke-width="6"/><text x="127" y="37" text-anchor="middle" font-size="18" font-weight="900" fill="#263e38">恐龙与鸟类</text><text x="127" y="59" text-anchor="middle" font-size="11" fill="#60746d">藏在化石里的秘密</text>`,
  star: `<path d="m45 3 11 27 29 2-23 18 7 29-24-16-25 16 8-29L5 32l29-2z" fill="#efc85e" stroke="#fff0bf" stroke-width="5"/>`,
  arrow: `<path d="M6 30h69L57 12l13-9 36 37-36 37-13-10 18-18H6z" fill="#e4765d" stroke="#f6d1b8" stroke-width="5"/>`,
  note: `<path d="M5 5h100v79L83 106H5z" fill="#f0dc92" stroke="#fff0bd" stroke-width="6"/><path d="M83 106V83h22M24 31h60M24 51h47M24 71h55" fill="none" stroke="#a58b48" stroke-width="4"/>`,
  footprint: `<ellipse cx="54" cy="70" rx="22" ry="34" fill="#384e44" stroke="#e6d4aa" stroke-width="5"/><circle cx="24" cy="31" r="12" fill="#384e44" stroke="#e6d4aa" stroke-width="4"/><circle cx="52" cy="20" r="13" fill="#384e44" stroke="#e6d4aa" stroke-width="4"/><circle cx="82" cy="31" r="12" fill="#384e44" stroke="#e6d4aa" stroke-width="4"/>`
};

const ASSET_ICONS = { rockLeft:"Activity", rockRight:"Activity", crow:"Bird", egg:"Egg", claw:"Footprints", bone:"Bone", magnifier:"Search", dino:"Activity", title:"Type", star:"Star", arrow:"MoveRight", note:"StickyNote", footprint:"Footprints" };
const labels = { rockLeft:"左侧岩石", rockRight:"右侧岩石", crow:"乌鸦", egg:"化石蛋", claw:"恐龙脚爪", bone:"骨骼", magnifier:"放大镜", dino:"霸王龙", title:"标题", star:"星标", arrow:"箭头", note:"纸条", footprint:"足迹" };

function makeDemo(){ return {
  name:"恐龙与鸟的秘密", duration:DURATION, fps:30, paper:62,
  layers:[
    {id:"rockL",asset:"rockLeft",name:"左侧岩石",x:80,y:472,w:228,h:105,r:0,s:1,opacity:1,visible:true,locked:true},
    {id:"rockR",asset:"rockRight",name:"右侧岩石",x:805,y:485,w:313,h:94,r:0,s:1,opacity:1,visible:true,locked:true},
    {id:"title",asset:"title",name:"标题",x:480,y:69,w:254,h:80,r:-1,s:1,opacity:1,visible:true,locked:false},
    {id:"crow",asset:"crow",name:"乌鸦",x:118,y:304,w:125,h:145,r:-3,s:1,opacity:1,visible:true,locked:false},
    {id:"egg",asset:"egg",name:"化石蛋",x:286,y:329,w:110,h:130,r:1,s:1,opacity:1,visible:true,locked:false},
    {id:"claw",asset:"claw",name:"恐龙脚爪",x:439,y:328,w:165,h:160,r:0,s:1,opacity:1,visible:true,locked:false},
    {id:"bone",asset:"bone",name:"骨骼",x:563,y:330,w:140,h:145,r:2,s:1,opacity:1,visible:true,locked:false},
    {id:"magnifier",asset:"magnifier",name:"放大镜",x:678,y:332,w:170,h:180,r:-8,s:1,opacity:1,visible:true,locked:false},
    {id:"dino",asset:"dino",name:"霸王龙",x:820,y:282,w:375,h:190,r:1,s:1,opacity:1,visible:true,locked:false}
  ],
  actions:[
    {id:"a1",layerId:"crow",preset:"float",start:0,duration:8000,amount:35,direction:"up",loop:true},
    {id:"a2",layerId:"magnifier",preset:"wiggle",start:1000,duration:3000,amount:28,direction:"right",loop:false},
    {id:"a3",layerId:"dino",preset:"pulse",start:4200,duration:1000,amount:34,direction:"right",loop:false},
    {id:"a4",layerId:"title",preset:"pop",start:200,duration:700,amount:40,direction:"up",loop:false}
  ]
}; }

function safeGet(key){ try { return localStorage.getItem(key); } catch { return null; } }
function safeSet(key,value){ try { localStorage.setItem(key,value); return true; } catch { return false; } }
function isValidPath(path){
  return Array.isArray(path)&&path.length>=2&&path.length<=128&&path[0].x===0&&path[0].y===0&&path.every((p,i)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.u)&&(i===0?p.u===0:p.u>path[i-1].u))&&path.at(-1).u===1;
}
function isValidProject(value){
  if(!value||!Array.isArray(value.layers)||!Array.isArray(value.actions)||!Number.isFinite(value.paper)||value.paper<0||value.paper>100)return false;
  const numbers=["x","y","w","h","r","s","opacity"],layerOk=l=>l&&typeof l.id==="string"&&l.id&&typeof l.name==="string"&&Object.hasOwn(ASSETS,l.asset)&&numbers.every(k=>Number.isFinite(l[k]))&&l.w>0&&l.h>0&&typeof l.visible==="boolean"&&typeof l.locked==="boolean";
  if(!value.layers.every(layerOk))return false;const layerIds=new Set(value.layers.map(l=>l.id));if(layerIds.size!==value.layers.length)return false;
  const actionIds=new Set(value.actions.map(a=>a?.id));if(actionIds.size!==value.actions.length)return false;
  return value.actions.every(a=>a&&typeof a.id==="string"&&a.id&&Object.hasOwn(PRESETS,a.preset)&&layerIds.has(a.layerId)&&Number.isFinite(a.start)&&Number.isFinite(a.duration)&&a.start>=0&&a.duration>0&&a.start+a.duration<=DURATION&&(a.preset==="path"?isValidPath(a.path):Number.isFinite(a.amount)));
}
let project;
try { const saved=JSON.parse(safeGet(STORAGE_KEY)||"null"); project=isValidProject(saved)?saved:makeDemo(); } catch { project=makeDemo(); }
let ui = { selectedLayerId:"dino", selectedActionId:null, time:0, playing:false, pathMode:false, pathDraft:null };
let undoStack = [], redoStack = [], raf = 0, playStartedAt = 0, playStartTime = 0, saveTimer = 0;

function ease(t){ return t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2; }
function directionVector(dir, amount){ return {left:[-amount,0],right:[amount,0],up:[0,-amount],down:[0,amount]}[dir] || [amount,0]; }
function samplePath(path,u){
  if(!path?.length)return {x:0,y:0};
  if(u<=0)return path[0];if(u>=1)return path.at(-1);
  let lo=0,hi=path.length-1;while(lo+1<hi){const mid=(lo+hi)>>1;if(path[mid].u<u)lo=mid;else hi=mid;}
  const a=path[lo],b=path[hi],p=(u-a.u)/Math.max(.0001,b.u-a.u);return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p};
}
function evaluateLayer(layer, rawTime, skipActionId=null){
  const fps = Math.round(14-project.paper*.055);
  const t = project.paper > 28 ? Math.floor(rawTime/(1000/fps))*(1000/fps) : rawTime;
  const out = {x:layer.x,y:layer.y,r:layer.r,s:layer.s,opacity:layer.opacity};
  project.actions.filter(a=>a.layerId===layer.id&&a.id!==skipActionId).sort((a,b)=>a.start-b.start).forEach(a=>{
    const p = clamp((t-a.start)/a.duration,0,1), active=t>=a.start&&t<=a.start+a.duration;
    const amount=(a.amount||50)/100, v=directionVector(a.direction||"right",180*amount);
    if(a.preset==="path"&&t>=a.start){
      const point=samplePath(a.path,p);out.x+=point.x;out.y+=point.y;
    } else if(a.preset==="slide"){
      if(t<a.start) out.opacity=0;
      else if(active){out.x-=v[0]*(1-ease(p));out.y-=v[1]*(1-ease(p));out.opacity*=p;}
    } else if(a.preset==="pop"){
      if(t<a.start) out.opacity=0;
      else if(active){const bounce=1-Math.pow(1-p,2)*Math.cos(p*Math.PI*3);out.s*=.25+.75*bounce;out.opacity*=clamp(p*3,0,1);}
    } else if(a.preset==="fade"){
      if(t>a.start+a.duration) out.opacity=0; else if(active) out.opacity*=1-ease(p);
    } else if(a.preset==="fly"){
      if(t>a.start+a.duration) out.opacity=0; else if(active){out.x+=v[0]*ease(p)*2;out.y+=v[1]*ease(p)*2;out.r+=p*18*amount;out.opacity*=1-p;}
    } else if(active && a.preset==="float"){
      const phase=(t-a.start)/1100*Math.PI*2;out.y+=Math.sin(phase)*12*amount;out.r+=Math.sin(phase*.7)*2.2*amount;
    } else if(active && a.preset==="wiggle"){
      const phase=(t-a.start)/230*Math.PI*2;out.x+=Math.sin(phase)*5*amount;out.r+=Math.sin(phase)*4*amount;
    } else if(active && a.preset==="pulse"){
      const bump=Math.sin(p*Math.PI);out.s*=1+bump*.3*amount;out.r+=Math.sin(p*Math.PI*2)*2*amount;
    }
  });
  return out;
}

function assetMarkup(layer){ return ASSETS[layer.asset] || ASSETS.star; }
function trajectoryMarkup(points,anchor,cls){
  if(!points?.length)return "";const d=points.map((p,i)=>`${i?"L":"M"}${(anchor.x+p.x).toFixed(1)} ${(anchor.y+p.y).toFixed(1)}`).join(" ");
  return `<path class="trajectory-path ${cls}" d="${d}"/><circle class="trajectory-start" cx="${anchor.x}" cy="${anchor.y}" r="4"/>`;
}
function renderTrajectory(){
  const root=$("#trajectoryRoot"),stage=$("#stage"),hint=$("#stageHint"),select=$("#selectToolBtn");
  stage.classList.toggle("path-armed",ui.pathMode&&!ui.pathDraft);stage.classList.toggle("path-drawing",!!ui.pathDraft);select?.classList.toggle("active",!ui.pathMode);
  hint.textContent=ui.pathDraft?"松开生成轨迹 · Esc 取消":ui.pathMode?"从纸片开始，按住画出路线":"拖动纸片调整位置";
  if(ui.pathDraft){root.innerHTML=trajectoryMarkup(ui.pathDraft.points,ui.pathDraft.anchor,"draft");return;}
  const action=project.actions.find(a=>a.id===ui.selectedActionId&&a.preset==="path"),layer=action&&project.layers.find(l=>l.id===action.layerId);
  if(!action||!layer){root.innerHTML="";return;}
  const anchor=evaluateLayer(layer,action.start,action.id);root.innerHTML=trajectoryMarkup(action.path,anchor,"saved");
}
function renderStage(){
  const root=$("#sceneRoot"), selection=$("#selectionRoot");
  root.innerHTML=project.layers.filter(l=>l.visible).map(layer=>{
    const v=evaluateLayer(layer,ui.time);
    return `<g class="stage-object ${layer.locked?"locked":""}" data-layer-id="${layer.id}" opacity="${v.opacity}" transform="translate(${v.x} ${v.y}) rotate(${v.r}) scale(${v.s}) translate(${-layer.w/2} ${-layer.h/2})" filter="url(#paperShadow)"><g>${assetMarkup(layer)}</g></g>`;
  }).join("");
  const layer=project.layers.find(l=>l.id===ui.selectedLayerId&&l.visible);
  if(layer){const v=evaluateLayer(layer,ui.time);selection.innerHTML=`<g transform="translate(${v.x} ${v.y}) rotate(${v.r}) scale(${v.s}) translate(${-layer.w/2} ${-layer.h/2})"><rect class="selection-box" x="-5" y="-5" width="${layer.w+10}" height="${layer.h+10}" rx="4"/><circle class="selection-handle" cx="${layer.w+5}" cy="${layer.h+5}" r="5"/></g>`;} else selection.innerHTML="";
  renderTrajectory();
  const shadow=$("#shadowFilter"); if(shadow){shadow.setAttribute("dy",String(3+project.paper*.07));shadow.setAttribute("stdDeviation",String(2+project.paper*.045));}
  $$(".stage-object",root).forEach(el=>el.addEventListener("pointerdown",onObjectPointerDown));
}

function renderLayers(){
  const panel=$("#layersPanel");
  panel.innerHTML=`<div class="section-label">场景里的纸片 · ${project.layers.length}</div>`+clone(project.layers).reverse().map(l=>`<div class="layer-row ${l.id===ui.selectedLayerId?"selected":""}" data-select-layer="${l.id}"><button class="drag-handle" data-drag-layer="${l.id}" title="拖动调整层级（Alt+↑/↓）" aria-label="拖动调整${l.name}的层级，或按 Alt 加上下方向键"><span data-icon="GripVertical"></span></button><span class="layer-thumb">${iconMarkup(ASSET_ICONS[l.asset]||"Star")}</span><span class="layer-info"><b>${l.name}</b><small>${l.locked?"已锁定":"可拖动"}</small></span><button class="mini-btn ${l.visible?"":"off"}" data-layer-cmd="visible" data-id="${l.id}" title="${l.visible?"隐藏":"显示"}" aria-label="${l.visible?"隐藏":"显示"}" aria-pressed="${l.visible}">${iconMarkup(l.visible?"Eye":"EyeOff")}</button><button class="mini-btn ${l.locked?"":"off"}" data-layer-cmd="lock" data-id="${l.id}" title="${l.locked?"解锁":"锁定"}" aria-label="${l.locked?"解锁":"锁定"}" aria-pressed="${l.locked}">${iconMarkup(l.locked?"Lock":"LockOpen")}</button></div>`).join("");
  $$('[data-select-layer]',panel).forEach(el=>el.addEventListener("click",e=>{if(e.target.closest("button"))return;ui.selectedLayerId=el.dataset.selectLayer;ui.selectedActionId=null;renderAll();}));
  $$('[data-layer-cmd]',panel).forEach(btn=>btn.addEventListener("click",e=>{e.stopPropagation();layerCommand(btn.dataset.layerCmd,btn.dataset.id);}));
  $$('[data-drag-layer]',panel).forEach(handle=>{handle.addEventListener("pointerdown",e=>startLayerReorder(e,handle));handle.addEventListener("keydown",e=>keyboardLayerReorder(e,handle));});
}

function renderAssets(){
  const assetIcons={star:"Star",arrow:"MoveRight",note:"StickyNote",footprint:"Footprints"};
  $("#assetsPanel").innerHTML=`<div class="section-label">点击加入画面</div><div class="asset-grid">${["star","arrow","note","footprint"].map(a=>`<button class="asset-card" data-add-asset="${a}"><span>${iconMarkup(assetIcons[a])}</span><b>${labels[a]}</b></button>`).join("")}</div>`;
  $$('[data-add-asset]').forEach(btn=>btn.addEventListener("click",()=>addAsset(btn.dataset.addAsset)));
}
function renderActions(){
  const selected=project.layers.find(l=>l.id===ui.selectedLayerId);
  $("#selectedName").textContent=selected?selected.name:"还没选择纸片";
  const groups=["出现","待机","自定义","强调","离开"];
  $("#actionCategories").innerHTML=groups.map(group=>`<section class="action-section"><div class="action-section-title">${group}</div><div class="action-grid">${Object.entries(PRESETS).filter(([,p])=>p.category===group).map(([id,p])=>`<button class="action-card ${p.cls} ${id==="path"&&ui.pathMode?"active":""}" data-preset="${id}" aria-pressed="${id==="path"&&ui.pathMode}" ${selected?"":"disabled"}><span class="action-icon">${iconMarkup(p.icon)}</span><span><b>${p.name}</b><small>${p.desc}</small></span></button>`).join("")}</div></section>`).join("");
  $$('[data-preset]').forEach(btn=>btn.addEventListener("click",()=>addAction(btn.dataset.preset)));
  const action=project.actions.find(a=>a.id===ui.selectedActionId);
  $("#actionLibrary").classList.toggle("hidden",!!action);$("#actionInspector").classList.toggle("hidden",!action);
  if(action) renderInspector(action);
  $("#paperSlider").value=project.paper;$("#paperValue").textContent=`${project.paper}%`;
}
function renderInspector(a){
  const p=PRESETS[a.preset],pathInfo=a.preset==="path"?`<div class="path-summary"><b>${a.path.length} 个轨迹点</b><small>拖动时间块可改变开始时间</small></div>`:`<div class="field"><div class="field-head"><span>动作大小</span><output>${a.amount}%</output></div><input data-action-field="amount" type="range" min="10" max="100" value="${a.amount}"/></div>`;
  $("#actionInspector").innerHTML=`<button class="inspector-back" id="backActions">← 选择其他动作</button><div class="inspector-title"><span class="action-icon">${iconMarkup(p.icon)}</span><div><h3>${p.name}</h3><small>${project.layers.find(l=>l.id===a.layerId)?.name||"纸片"}</small></div></div>${pathInfo}<div class="field"><div class="field-head"><span>持续时间</span><output>${(a.duration/1000).toFixed(1)} 秒</output></div><input data-action-field="duration" type="range" min="200" max="${DURATION-a.start}" step="100" value="${a.duration}"/></div>${["slide","fly"].includes(a.preset)?`<div class="field"><div class="field-head"><span>方向</span></div><div class="direction-group">${[["left","←"],["right","→"],["up","↑"],["down","↓"]].map(([d,i])=>`<button data-direction="${d}" class="${a.direction===d?"active":""}">${i}</button>`).join("")}</div></div>`:""}<button class="danger-btn" id="removeAction">删除这个动作</button>`;
  $("#backActions").onclick=()=>{ui.selectedActionId=null;renderActions();renderTimeline();renderStage();};
  $$('[data-action-field]').forEach(input=>input.addEventListener("change",()=>{const field=input.dataset.actionField;commit(()=>{a[field]=Number(input.value);});}));
  $$('[data-direction]').forEach(btn=>btn.addEventListener("click",()=>commit(()=>{a.direction=btn.dataset.direction;})));
  $("#removeAction").onclick=removeSelectedAction;
}

function renderTimeline(){
  const timeline=$("#timeline");timeline.className="timeline";
  timeline.innerHTML=`<div class="ruler-row"><div class="ruler-label"></div><div class="ruler-track">${Array.from({length:9},(_,i)=>`<span class="tick" style="left:${i/8*100}%">${i}s</span>`).join("")}</div></div>${clone(project.layers).reverse().map(l=>`<div class="timeline-lane"><div class="lane-label"><span class="lane-dot"></span>${l.name}</div><div class="lane-track" data-track-layer="${l.id}">${project.actions.filter(a=>a.layerId===l.id).map(a=>{const p=PRESETS[a.preset];return `<div class="action-block ${p.cls} ${a.id===ui.selectedActionId?"selected":""}" data-action-id="${a.id}" style="left:${a.start/DURATION*100}%;width:${a.duration/DURATION*100}%"><i class="block-handle left" data-handle="left"></i><span>${iconMarkup(p.icon,"block-icon")} ${p.name}</span><i class="block-handle right" data-handle="right"></i></div>`}).join("")}</div></div>`).join("")}<div class="playhead" id="playhead"></div>`;
  $$('.lane-track').forEach(track=>track.addEventListener("pointerdown",e=>{if(e.target.closest('.action-block'))return;startSeekDrag(e,track);}));
  const ruler=$('.ruler-track'); if(ruler)ruler.addEventListener("pointerdown",e=>startSeekDrag(e,ruler));
  $$('.action-block').forEach(block=>block.addEventListener("pointerdown",e=>startBlockDrag(e,block)));
  updatePlayhead();
}
function updatePlayhead(){
  const head=$("#playhead");if(head)head.style.left=`calc(142px + (100% - 142px) * ${ui.time/DURATION})`;
  $("#timeDisplay").textContent=`${formatTime(ui.time)} / 00:08.0`;
}
function formatTime(ms){return `00:${String(Math.floor(ms/1000)).padStart(2,"0")}.${Math.floor(ms%1000/100)}`;}
function renderAll(){renderLayers();renderAssets();renderActions();renderStage();renderTimeline();updateButtons();hydrateIcons();}
function updateButtons(){$("#undoBtn").disabled=!undoStack.length;$("#redoBtn").disabled=!redoStack.length;const play=$("#playBtn");play.innerHTML=iconMarkup(ui.playing?"Pause":"Play");play.setAttribute("aria-label",ui.playing?"暂停":"播放");play.title=ui.playing?"暂停播放（空格）":"播放/暂停（空格）";}

function commit(mutator){undoStack.push(clone(project));if(undoStack.length>50)undoStack.shift();redoStack=[];mutator();markDirty();renderAll();}
function undo(){cancelPathMode(false);if(!undoStack.length){renderAll();return;}redoStack.push(clone(project));project=undoStack.pop();ui.selectedActionId=null;markDirty();renderAll();}
function redo(){cancelPathMode(false);if(!redoStack.length){renderAll();return;}undoStack.push(clone(project));project=redoStack.pop();ui.selectedActionId=null;markDirty();renderAll();}
function markDirty(){clearTimeout(saveTimer);$("#saveStatus").textContent="保存中";saveTimer=setTimeout(()=>{saveTimer=0;saveProject();},500);}
function saveProject(){const ok=safeSet(STORAGE_KEY,JSON.stringify(project));$("#saveStatus").textContent=ok?"已保存":"仅本次有效";return ok;}
function toast(msg){const el=document.createElement("div");el.className="toast";el.textContent=msg;document.body.append(el);setTimeout(()=>el.remove(),1800);}

function cancelPathMode(refresh=true){
  if(!ui.pathMode&&!ui.pathDraft)return;ui.pathMode=false;ui.pathDraft=null;if(refresh)renderAll();
}
function pointSegmentDistance(p,a,b){
  const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(!l)return Math.hypot(p.x-a.x,p.y-a.y);
  const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/l,0,1),x=a.x+t*dx,y=a.y+t*dy;return Math.hypot(p.x-x,p.y-y);
}
function simplifyPoints(points,epsilon=2){
  if(points.length<3)return points;let max=0,index=0;for(let i=1;i<points.length-1;i++){const d=pointSegmentDistance(points[i],points[0],points.at(-1));if(d>max){max=d;index=i;}}
  if(max<=epsilon)return [points[0],points.at(-1)];const left=simplifyPoints(points.slice(0,index+1),epsilon),right=simplifyPoints(points.slice(index),epsilon);return left.slice(0,-1).concat(right);
}
function normalizedPath(points){
  const distances=[0];let total=0;for(let i=1;i<points.length;i++){total+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);distances.push(total);}
  return {total,path:points.map((p,i)=>({x:+p.x.toFixed(1),y:+p.y.toFixed(1),u:i===points.length-1?1:+(distances[i]/Math.max(1,total)).toFixed(6)}))};
}
function beginPathMode(){
  const layer=project.layers.find(l=>l.id===ui.selectedLayerId);if(!layer)return;stopPlayback();
  const duration=Math.min(2000,DURATION),start=Math.min(snap(ui.time),DURATION-duration);ui.time=start;ui.selectedActionId=null;ui.pathMode=true;ui.pathDraft=null;renderAll();
}
function appendPathPoint(e,force=false){
  const d=ui.pathDraft;if(!d||e.pointerId!==d.pointerId)return;const p=svgPoint(e),next={x:p.x-d.origin.x,y:p.y-d.origin.y},last=d.points.at(-1);
  if(!force&&Math.hypot(next.x-last.x,next.y-last.y)<4)return;if(d.points.length<128)d.points.push(next);else d.points[d.points.length-1]=next;renderTrajectory();
}
function onPathPointerDown(e){
  if(!ui.pathMode)return;e.preventDefault();e.stopImmediatePropagation();if(ui.pathDraft||!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0))return;
  const hit=e.target.closest?.(".stage-object"),layer=project.layers.find(l=>l.id===ui.selectedLayerId&&l.visible);if(!layer){cancelPathMode();return;}
  if(hit?.dataset.layerId!==layer.id){toast("请从选中的纸片上开始画");return;}
  const anchor=evaluateLayer(layer,ui.time),origin=svgPoint(e);ui.pathDraft={pointerId:e.pointerId,layerId:layer.id,start:ui.time,duration:Math.min(2000,DURATION-ui.time),anchor:{x:anchor.x,y:anchor.y},origin,points:[{x:0,y:0}]};
  try{$("#stage").setPointerCapture(e.pointerId);}catch{}renderStage();
}
function onPathPointerMove(e){if(!ui.pathDraft||e.pointerId!==ui.pathDraft.pointerId)return;e.preventDefault();e.stopImmediatePropagation();appendPathPoint(e);}
function onPathPointerEnd(e){
  const d=ui.pathDraft;if(!d||e.pointerId!==d.pointerId)return;e.preventDefault();e.stopImmediatePropagation();
  try{$("#stage").releasePointerCapture(e.pointerId);}catch{}
  if(e.type==="pointercancel"){cancelPathMode();return;}appendPathPoint(e,true);
  const result=normalizedPath(simplifyPoints(d.points));if(result.total<8||result.path.length<2){cancelPathMode();toast("轨迹太短，再画长一点");return;}
  const id=uid("action");ui.pathMode=false;ui.pathDraft=null;ui.selectedActionId=id;commit(()=>project.actions.push({id,layerId:d.layerId,preset:"path",start:d.start,duration:Math.max(200,d.duration),path:result.path}));
}

function startLayerReorder(e,handle){
  if(!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0))return;
  e.preventDefault();e.stopPropagation();
  const row=handle.closest(".layer-row"),panel=$("#layersPanel"),before=clone(project),pointerId=e.pointerId;
  const initialOrder=$$(".layer-row",panel).map(el=>el.dataset.selectLayer).join("|");
  const indicator=document.createElement("div");indicator.className="layer-drop-indicator";indicator.setAttribute("aria-hidden","true");
  let validDrop=false,targetRow=null;
  try{handle.setPointerCapture(pointerId);}catch{}
  ui.selectedLayerId=handle.dataset.dragLayer;ui.selectedActionId=null;
  panel.classList.add("is-dragging");document.body.classList.add("layer-reordering");row.classList.add("dragging");
  const clearTarget=()=>{if(targetRow)targetRow.classList.remove("drop-target");targetRow=null;validDrop=false;indicator.remove();};
  const move=ev=>{
    if(ev.pointerId!==pointerId)return;ev.preventDefault();
    const bounds=panel.getBoundingClientRect();
    if(ev.clientY<bounds.top+32)panel.scrollTop-=8;else if(ev.clientY>bounds.bottom-32)panel.scrollTop+=8;
    const target=document.elementFromPoint(ev.clientX,ev.clientY)?.closest(".layer-row");
    if(!target||target===row||!panel.contains(target)){clearTarget();return;}
    if(targetRow!==target){targetRow?.classList.remove("drop-target");targetRow=target;target.classList.add("drop-target");}
    const rect=target.getBoundingClientRect(),beforeTarget=ev.clientY<rect.top+rect.height/2;
    panel.insertBefore(indicator,beforeTarget?target:target.nextElementSibling);validDrop=true;
  };
  const end=ev=>{
    if(ev.pointerId!==pointerId)return;
    document.removeEventListener("pointermove",move);document.removeEventListener("pointerup",end);document.removeEventListener("pointercancel",end);
    try{handle.releasePointerCapture(pointerId);}catch{}
    row.classList.remove("dragging");panel.classList.remove("is-dragging");document.body.classList.remove("layer-reordering");targetRow?.classList.remove("drop-target");
    const cancelled=ev.type==="pointercancel"||!validDrop;
    if(!cancelled)panel.insertBefore(row,indicator);
    indicator.remove();
    if(cancelled){renderAll();return;}
    const visualIds=$$(".layer-row",panel).map(el=>el.dataset.selectLayer),changed=visualIds.join("|")!==initialOrder;
    const visualPosition=visualIds.indexOf(row.dataset.selectLayer)+1;
    if(changed){project.layers=visualIds.reverse().map(id=>project.layers.find(l=>l.id===id));undoStack.push(before);if(undoStack.length>50)undoStack.shift();redoStack=[];markDirty();}
    renderAll();
    if(changed){const landed=$(`[data-select-layer="${row.dataset.selectLayer}"]`,panel);landed?.classList.add("reordered");setTimeout(()=>landed?.classList.remove("reordered"),420);const layer=project.layers.find(l=>l.id===row.dataset.selectLayer);$("#layerSortStatus").textContent=`已将${layer?.name||"图层"}移到第 ${visualPosition} 层`;}
  };
  document.addEventListener("pointermove",move,{passive:false});document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);
}

function keyboardLayerReorder(e,handle){
  if(!e.altKey||!["ArrowUp","ArrowDown"].includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  const id=handle.dataset.dragLayer,visualIds=clone(project.layers).reverse().map(l=>l.id),from=visualIds.indexOf(id),to=clamp(from+(e.key==="ArrowUp"?-1:1),0,visualIds.length-1);
  if(from<0||from===to){$("#layerSortStatus").textContent=e.key==="ArrowUp"?"已经在最上层":"已经在最下层";return;}
  const before=clone(project),[moved]=visualIds.splice(from,1);visualIds.splice(to,0,moved);project.layers=visualIds.reverse().map(layerId=>project.layers.find(l=>l.id===layerId));
  undoStack.push(before);if(undoStack.length>50)undoStack.shift();redoStack=[];markDirty();renderAll();
  const nextHandle=$(`[data-drag-layer="${id}"]`);nextHandle?.focus();const row=nextHandle?.closest(".layer-row");row?.classList.add("reordered");setTimeout(()=>row?.classList.remove("reordered"),420);
  const layer=project.layers.find(l=>l.id===id);$("#layerSortStatus").textContent=`已将${layer?.name||"图层"}移到第 ${to+1} 层`;
}

function layerCommand(cmd,id){
  const idx=project.layers.findIndex(l=>l.id===id);if(idx<0)return;
  commit(()=>{const l=project.layers[idx];if(cmd==="visible")l.visible=!l.visible;if(cmd==="lock")l.locked=!l.locked;});
}
function addAsset(asset){const sizes={star:[90,82],arrow:[112,80],note:[112,112],footprint:[105,110]},[w,h]=sizes[asset];const id=uid(asset);commit(()=>project.layers.push({id,asset,name:labels[asset],x:480,y:270,w,h,r:0,s:1,opacity:1,visible:true,locked:false}));ui.selectedLayerId=id;renderAll();toast(`已加入${labels[asset]}`);}
function addAction(preset){if(!ui.selectedLayerId)return;if(preset==="path"){beginPathMode();return;}cancelPathMode(false);const p=PRESETS[preset],id=uid("action");commit(()=>project.actions.push({id,layerId:ui.selectedLayerId,preset,start:Math.min(snap(ui.time),DURATION-p.duration),duration:p.duration,amount:p.amount,direction:preset==="slide"?"right":preset==="fly"?"up":"up",loop:preset==="float"}));ui.selectedActionId=id;renderAll();toast(`已添加「${p.name}」`);}
function removeSelectedAction(){if(!ui.selectedActionId)return;const id=ui.selectedActionId;commit(()=>project.actions=project.actions.filter(a=>a.id!==id));ui.selectedActionId=null;renderAll();}
function deleteSelection(){if(ui.selectedActionId)return removeSelectedAction();const layer=project.layers.find(l=>l.id===ui.selectedLayerId);if(!layer||layer.locked)return;const id=layer.id;commit(()=>{project.layers=project.layers.filter(l=>l.id!==id);project.actions=project.actions.filter(a=>a.layerId!==id);});ui.selectedLayerId=project.layers.at(-1)?.id||null;renderAll();}

function svgPoint(e){const svg=$("#stage"),pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse());}
function onObjectPointerDown(e){
  e.stopPropagation();const id=e.currentTarget.dataset.layerId,layer=project.layers.find(l=>l.id===id);ui.selectedLayerId=id;ui.selectedActionId=null;
  if(layer.locked){renderAll();toast("这个纸片已锁定");return;}
  stopPlayback();const start=svgPoint(e),before=clone(project),ox=layer.x,oy=layer.y,pointerId=e.pointerId,pendingSave=!!saveTimer;clearTimeout(saveTimer);saveTimer=0;
  const move=ev=>{if(ev.pointerId!==pointerId)return;const p=svgPoint(ev);layer.x=clamp(ox+p.x-start.x,-layer.w/2,960+layer.w/2);layer.y=clamp(oy+p.y-start.y,-layer.h/2,540+layer.h/2);renderStage();};
  const end=ev=>{if(ev.pointerId!==pointerId)return;document.removeEventListener("pointermove",move);document.removeEventListener("pointerup",end);document.removeEventListener("pointercancel",end);if(ev.type==="pointercancel"){layer.x=ox;layer.y=oy;if(pendingSave)markDirty();renderAll();return;}if(layer.x!==ox||layer.y!==oy){undoStack.push(before);if(undoStack.length>50)undoStack.shift();redoStack=[];markDirty();}else if(pendingSave)markDirty();renderAll();};
  document.addEventListener("pointermove",move);document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);renderAll();
}
function seekFromPointer(e,track){const rect=track.getBoundingClientRect();ui.time=clamp((e.clientX-rect.left)/rect.width*DURATION,0,DURATION);stopPlayback();renderStage();updatePlayhead();}
function startSeekDrag(e,track){
  e.preventDefault();if(ui.pathMode){cancelPathMode(false);renderActions();}seekFromPointer(e,track);
  const move=ev=>seekFromPointer(ev,track);
  const end=()=>{document.removeEventListener("pointermove",move);document.removeEventListener("pointerup",end);document.removeEventListener("pointercancel",end);};
  document.addEventListener("pointermove",move);document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);
}
function startBlockDrag(e,block){
  if(!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0))return;
  e.preventDefault();e.stopPropagation();stopPlayback();if(ui.pathMode)cancelPathMode(false);const a=project.actions.find(x=>x.id===block.dataset.actionId);if(!a)return;ui.selectedActionId=a.id;ui.selectedLayerId=a.layerId;renderStage();
  const pointerId=e.pointerId,track=block.parentElement,rect=track.getBoundingClientRect(),startX=e.clientX,initial={start:a.start,duration:a.duration},before=clone(project),mode=e.target.dataset.handle||"move",pendingSave=!!saveTimer;clearTimeout(saveTimer);saveTimer=0;
  try{block.setPointerCapture(pointerId);}catch{}
  const move=ev=>{if(ev.pointerId!==pointerId)return;ev.preventDefault();const delta=snap((ev.clientX-startX)/rect.width*DURATION);if(mode==="move")a.start=clamp(initial.start+delta,0,DURATION-a.duration);if(mode==="left"){const end=initial.start+initial.duration;a.start=clamp(initial.start+delta,0,end-200);a.duration=end-a.start;}if(mode==="right")a.duration=clamp(initial.duration+delta,200,DURATION-a.start);block.style.left=`${a.start/DURATION*100}%`;block.style.width=`${a.duration/DURATION*100}%`;renderStage();};
  const end=ev=>{if(ev.pointerId!==pointerId)return;document.removeEventListener("pointermove",move);document.removeEventListener("pointerup",end);document.removeEventListener("pointercancel",end);try{block.releasePointerCapture(pointerId);}catch{}if(ev.type==="pointercancel"){a.start=initial.start;a.duration=initial.duration;if(pendingSave)markDirty();renderAll();return;}if(a.start!==initial.start||a.duration!==initial.duration){undoStack.push(before);if(undoStack.length>50)undoStack.shift();redoStack=[];markDirty();}else if(pendingSave)markDirty();renderAll();};
  document.addEventListener("pointermove",move,{passive:false});document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);renderActions();block.classList.add("selected");
}

function togglePlayback(){ui.playing?stopPlayback():startPlayback();}
function startPlayback(){cancelPathMode(false);if(ui.time>=DURATION)ui.time=0;ui.playing=true;playStartedAt=performance.now();playStartTime=ui.time;updateButtons();const tick=now=>{if(!ui.playing)return;ui.time=playStartTime+(now-playStartedAt);if(ui.time>=DURATION){ui.time=DURATION;stopPlayback();}renderStage();updatePlayhead();if(ui.playing)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);}
function stopPlayback(){ui.playing=false;cancelAnimationFrame(raf);updateButtons();}

function panelType(handle){return handle.classList.contains("resize-left")?"left":handle.classList.contains("resize-right")?"right":"timeline";}
function panelSize(type){return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--${type==="timeline"?"timeline-height":`${type}-panel-width`}`))||({left:220,right:264,timeline:238}[type]);}
function panelBounds(type){
  if(type==="timeline")return {min:150,max:Math.max(150,window.innerHeight-52-260)};
  const other=panelSize(type==="left"?"right":"left"),min=type==="left"?176:220,hardMax=type==="left"?320:360;
  return {min,max:Math.max(min,Math.min(hardMax,window.innerWidth-other-380))};
}
function setPanelSize(type,value){
  const bounds=panelBounds(type),next=clamp(value,bounds.min,bounds.max),property=type==="timeline"?"--timeline-height":`--${type}-panel-width`;
  document.documentElement.style.setProperty(property,`${Math.round(next)}px`);
  const handle=$(`.resize-${type}`);if(handle){handle.setAttribute("aria-valuemin",String(Math.round(bounds.min)));handle.setAttribute("aria-valuemax",String(Math.round(bounds.max)));handle.setAttribute("aria-valuenow",String(Math.round(next)));}
}
function clampPanelLayout(){if(window.innerWidth<=820)return;setPanelSize("right",panelSize("right"));setPanelSize("left",panelSize("left"));setPanelSize("timeline",panelSize("timeline"));}
function startPanelResize(e,handle){
  if(window.innerWidth<=820||!e.isPrimary||(e.pointerType==="mouse"&&e.button!==0))return;
  e.preventDefault();const type=panelType(handle),pointerId=e.pointerId,startX=e.clientX,startY=e.clientY,initial=panelSize(type);
  try{handle.setPointerCapture(pointerId);}catch{}
  document.body.classList.add("is-resizing");document.body.classList.toggle("timeline-resizing",type==="timeline");
  const move=ev=>{if(ev.pointerId!==pointerId)return;ev.preventDefault();const delta=type==="timeline"?startY-ev.clientY:type==="right"?startX-ev.clientX:ev.clientX-startX;setPanelSize(type,initial+delta);};
  const end=ev=>{if(ev.pointerId!==pointerId)return;document.removeEventListener("pointermove",move);document.removeEventListener("pointerup",end);document.removeEventListener("pointercancel",end);try{handle.releasePointerCapture(pointerId);}catch{}document.body.classList.remove("is-resizing","timeline-resizing");if(ev.type==="pointercancel")setPanelSize(type,initial);};
  document.addEventListener("pointermove",move,{passive:false});document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);
}
function bindPanelResizers(){
  $$(".resize-handle").forEach(handle=>{
    handle.addEventListener("pointerdown",e=>startPanelResize(e,handle));
    handle.addEventListener("keydown",e=>{if(window.innerWidth<=820)return;const type=panelType(handle);let delta=0;if(type==="left"&&(e.key==="ArrowLeft"||e.key==="ArrowRight"))delta=e.key==="ArrowRight"?10:-10;if(type==="right"&&(e.key==="ArrowLeft"||e.key==="ArrowRight"))delta=e.key==="ArrowLeft"?10:-10;if(type==="timeline"&&(e.key==="ArrowUp"||e.key==="ArrowDown"))delta=e.key==="ArrowUp"?10:-10;if(delta){e.preventDefault();setPanelSize(type,panelSize(type)+delta);}});
  });
  window.addEventListener("resize",clampPanelLayout);clampPanelLayout();
}

function bindStatic(){
  const stage=$("#stage");stage.addEventListener("pointerdown",onPathPointerDown,true);stage.addEventListener("pointermove",onPathPointerMove,true);stage.addEventListener("pointerup",onPathPointerEnd,true);stage.addEventListener("pointercancel",onPathPointerEnd,true);
  stage.addEventListener("pointerdown",e=>{if(e.target.id==="stage"||e.target.tagName==="rect"&&!e.target.closest('.stage-object')){ui.selectedLayerId=null;ui.selectedActionId=null;renderAll();}});
  $$('[data-left-tab]').forEach(btn=>btn.addEventListener("click",()=>{$$('[data-left-tab]').forEach(b=>b.classList.toggle("active",b===btn));$("#layersPanel").classList.toggle("hidden",btn.dataset.leftTab!=="layers");$("#assetsPanel").classList.toggle("hidden",btn.dataset.leftTab!=="assets");}));
  $("#selectToolBtn").onclick=()=>cancelPathMode();$("#undoBtn").onclick=undo;$("#redoBtn").onclick=redo;$("#playBtn").onclick=togglePlayback;$("#homeBtn").onclick=()=>{cancelPathMode(false);stopPlayback();ui.time=0;renderStage();renderActions();updatePlayhead();};
  $("#saveBtn").onclick=()=>toast(saveProject()?"项目已保存在本机":"本机存储空间不足，项目仅在本次有效");$("#exportBtn").onclick=()=>$("#exportModal").classList.remove("hidden");
  $("#deleteActionBtn").onclick=removeSelectedAction;$("#paperSlider").addEventListener("change",e=>commit(()=>project.paper=Number(e.target.value)));
  $("#resetBtn").onclick=()=>{if(confirm("恢复示例会覆盖当前项目，继续吗？")){commit(()=>project=makeDemo());ui={selectedLayerId:"dino",selectedActionId:null,time:0,playing:false,pathMode:false,pathDraft:null};renderAll();}};
  $$('[data-close]').forEach(btn=>btn.addEventListener("click",()=>{$(`#${btn.dataset.close}`).classList.add("hidden");if(btn.dataset.close==="guideModal")safeSet("paper-stage-guided","1");}));
  if(safeGet("paper-stage-guided"))$("#guideModal").classList.add("hidden");
  document.addEventListener("keydown",e=>{if(["INPUT","TEXTAREA"].includes(document.activeElement.tagName))return;if(e.key==="Escape"){cancelPathMode();return;}if(e.code==="Space"){e.preventDefault();togglePlayback();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();e.shiftKey?redo():undo();}if(e.key==="Delete"||e.key==="Backspace")deleteSelection();});
}

bindStatic();bindPanelResizers();renderAll();saveProject();
