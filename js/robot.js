// 3D Робот: конструктор + RL-обучение (Three.js, без Python)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const wrap = document.getElementById('threeWrap');
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0e1a); scene.fog = new THREE.Fog(0x0a0e1a, 18, 40);
const camera = new THREE.PerspectiveCamera(50, wrap.clientWidth/wrap.clientHeight, .1, 100); camera.position.set(7,6,7);
const renderer = new THREE.WebGLRenderer({antialias:true}); renderer.setSize(wrap.clientWidth, wrap.clientHeight); renderer.shadowMap.enabled=true; wrap.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping=true; controls.maxPolarAngle=Math.PI/2.1;

scene.add(new THREE.AmbientLight(0xffffff,.6));
const sun=new THREE.DirectionalLight(0xffffff,1.2); sun.position.set(5,10,5); sun.castShadow=true; scene.add(sun);
const grid=new THREE.GridHelper(20,20,0x223055,0x16203a); scene.add(grid);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(20,20), new THREE.MeshStandardMaterial({color:0x111a30})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

const target=new THREE.Mesh(new THREE.SphereGeometry(.45,24,24), new THREE.MeshStandardMaterial({color:0x2ee6a8,emissive:0x0a5c3f})); target.position.set(5,.45,5); target.castShadow=true; scene.add(target);
const targetRing=new THREE.Mesh(new THREE.TorusGeometry(.7,.06,12,40), new THREE.MeshStandardMaterial({color:0x00d4ff})); targetRing.rotation.x=Math.PI/2; targetRing.position.copy(target.position); scene.add(targetRing);
let obstacles=[];
function buildWorld(diff){
  obstacles.forEach(o=>scene.remove(o)); obstacles=[];
  const n = diff==='easy'?1:diff==='hard'?6:3;
  const cols=[0xff5c7a,0xffb020,0x6c5cff,0xff8c42,0x00d4ff,0x2ee6a8];
  for(let i=0;i<n;i++){
    const h=.8+Math.random()*1.4;
    const o=new THREE.Mesh(new THREE.BoxGeometry(.9,h,.9), new THREE.MeshStandardMaterial({color:cols[i%cols.length]}));
    o.position.set(-4+Math.random()*7, h/2, -4+Math.random()*7); o.castShadow=true; scene.add(o); obstacles.push(o);
  }
  target.position.set(3+Math.random()*4,.45,3+Math.random()*4); targetRing.position.copy(target.position);
}

// --- Конструктор робота ---
const PARTS=[
  {id:'body',icon:'🧊',name:'Корпус',color:0x6c5cff,geo:'box',size:[1.1,.7,.9]},
  {id:'head',icon:'🎧',name:'Голова',color:0x00d4ff,geo:'sphere',size:[.45]},
  {id:'camera',icon:'👁️',name:'Камера',color:0x111111,geo:'box',size:[.3,.25,.3]},
  {id:'motor',icon:'⚙️',name:'Мотор',color:0xffb020,geo:'cyl',size:[.28,.28,.4]},
  {id:'wheel',icon:'🛞',name:'Колесо',color:0x222222,geo:'cyl',size:[.35,.35,.18]},
  {id:'arm',icon:'🦾',name:'Рука',color:0x2ee6a8,geo:'box',size:[.22,.9,.22]},
  {id:'sensor',icon:'📡',name:'Сенсор',color:0xff5c7a,geo:'sphere',size:[.18]},
  {id:'antenna',icon:'📶',name:'Антенна',color:0xffffff,geo:'cyl',size:[.05,.05,.8]},
  {id:'battery',icon:'🔋',name:'Батарея',color:0x7CFC00,geo:'box',size:[.4,.3,.4]},
];
let robotParts=[{id:'body'},{id:'head'},{id:'camera'},{id:'motor'},{id:'wheel'},{id:'wheel'},{id:'arm'}];
let robotGroup=new THREE.Group(); scene.add(robotGroup);
let wheels=[];

function buildRobot(){
  while(robotGroup.children.length) robotGroup.remove(robotGroup.children[0]);
  wheels=[];
  const slots={body:[0,.55,0],head:[0,1.25,0],camera:[0,1.25,.45],motor:[.65,.55,0],wheel:null,arm:[.75,1.0,0],sensor:[-.65,.55,0],antenna:[.3,1.7,-.2],battery:[-.35,.95,-.3]};
  let wheelIdx=0;
  robotParts.forEach(p=>{
    const def=PARTS.find(x=>x.id===p.id); if(!def) return;
    let mesh;
    if(def.geo==='box') mesh=new THREE.Mesh(new THREE.BoxGeometry(...def.size), new THREE.MeshStandardMaterial({color:def.color}));
    else if(def.geo==='sphere') mesh=new THREE.Mesh(new THREE.SphereGeometry(def.size[0],20,20), new THREE.MeshStandardMaterial({color:def.color}));
    else {mesh=new THREE.Mesh(new THREE.CylinderGeometry(def.size[0],def.size[1],def.size[2],20), new THREE.MeshStandardMaterial({color:def.color})); if(def.id==='wheel'||def.id==='motor') mesh.rotation.z=Math.PI/2;}
    let pos=slots[def.id];
    if(def.id==='wheel'){ pos=[wheelIdx===0?-.6:.6,.35,0]; wheelIdx++; wheels.push(mesh); }
    if(pos) mesh.position.set(...pos);
    mesh.castShadow=true; robotGroup.add(mesh);
  });
  robotGroup.position.set(-5,0,-5);
  renderPartsList();
}
function renderPartsList(){
  const el=document.getElementById('robotPartsList'); if(!el) return;
  el.innerHTML = robotParts.length? robotParts.map((p,i)=>{const d=PARTS.find(x=>x.id===p.id);return `<div class="list-item"><span>${d.icon} ${d.name}</span><button class="btn small danger" data-del="${i}">✕</button></div>`}).join('') : '<p class="hint">Робот пустой — добавь детали выше.</p>';
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{robotParts.splice(+b.dataset.del,1);buildRobot();toast('Деталь удалена')});
}
const gridEl=document.getElementById('partsGrid');
gridEl.innerHTML=PARTS.map(p=>`<button class="part-btn" data-part="${p.id}">${p.icon}<br>${p.name}</button>`).join('');
gridEl.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{robotParts.push({id:b.dataset.part});buildRobot();toast('Добавлено: '+PARTS.find(p=>p.id===b.dataset.part).name)});

// --- RL обучение: policy = веса, hill-climbing ---
let policy=[Math.random()*2-1,Math.random()*2-1,Math.random()*2-1,Math.random()*2-1]; // [wx, wz, biasX, biasZ]
let bestPolicy=[...policy], bestReward=-Infinity, rewards=[], episode=0, training=false, manual=false, steps=0, curReward=0;
const $=id=>document.getElementById(id);
function resetRobot(){robotGroup.position.set(-5,0,-5);robotGroup.rotation.y=0;steps=0;curReward=0;$('rbSteps').textContent=0;$('rbReward').textContent=0}
function distToTarget(){return robotGroup.position.distanceTo(target.position)}
function stepAI(){
  const dx=target.position.x-robotGroup.position.x, dz=target.position.z-robotGroup.position.z;
  const noise=()=> (Math.random()-.5)*.6;
  let mx = policy[0]*dx + policy[2] + noise();
  let mz = policy[1]*dz + policy[3] + noise();
  const sp = (+$('robotSpeed').value/100)*.12 * (+$('motorPower').value/50);
  const len=Math.hypot(mx,mz)||1; mx=mx/len*sp; mz=mz/len*sp;
  robotGroup.position.x+=mx; robotGroup.position.z+=mz;
  robotGroup.position.x=THREE.MathUtils.clamp(robotGroup.position.x,-9,9);
  robotGroup.position.z=THREE.MathUtils.clamp(robotGroup.position.z,-9,9);
  robotGroup.rotation.y=Math.atan2(mx,mz);
  wheels.forEach(w=>w.rotation.x+=sp*8);
  steps++; curReward -= .05;
  // столкновение с препятствием
  for(const o of obstacles){ if(robotGroup.position.distanceTo(o.position)<1.0){curReward-=5; robotGroup.position.x-=mx*3; robotGroup.position.z-=mz*3;} }
  if(distToTarget()<.8){curReward+=20; return 'done'}
  if(steps>220) return 'done';
  return 'run';
}
function runEpisode(){
  resetRobot(); buildWorld($('worldDiff').value);
  let r='run';
  const iv=setInterval(()=>{
    if(!training){clearInterval(iv);return}
    r=stepAI();
    $('rbSteps').textContent=steps; $('rbReward').textContent=curReward.toFixed(1);
    if(r==='done'){
      clearInterval(iv); episode++;
      rewards.push(curReward);
      if(curReward>bestReward){bestReward=curReward;bestPolicy=[...policy];$('rbBest').textContent=bestReward.toFixed(1)}
      $('rbEp').textContent=episode;
      drawReward();
      logRobot(`Эпизод ${episode}: награда ${curReward.toFixed(1)}, шагов ${steps}, дистанция ${distToTarget().toFixed(1)}`);
      // hill climbing: мутация политики
      policy = bestPolicy.map(v=>v+(Math.random()-.5)*.35);
      if(episode>= +$('episodes').value){ training=false; $('rbStatus').textContent='обучение завершено ✓'; $('robotTrainBtn').textContent='🎓 Учить робота'; toast('🏆 Робот обучен! Лучшая награда: '+bestReward.toFixed(1)); window.__robotTrained=true; return; }
      setTimeout(runEpisode, 250);
    }
  }, 30);
}
function drawReward(){ window.Charts && window.Charts.line($('rewardChart'),[{label:'Награда',data:rewards,color:'#2ee6a8'}]) }
function logRobot(msg){ const t=document.getElementById('terminal'); if(t){t.textContent+=`\n[ROBOT] ${msg}`; t.scrollTop=t.scrollHeight} }

$('robotTrainBtn').onclick=()=>{
  if(training){training=false;$('rbStatus').textContent='пауза';$('robotTrainBtn').textContent='🎓 Учить робота';return}
  training=true; episode=0; rewards=[]; bestReward=-Infinity; policy=[Math.random()*2-1,Math.random()*2-1,Math.random()*2-1,Math.random()*2-1];
  $('rbStatus').textContent='обучение…'; $('robotTrainBtn').textContent='⏸ Пауза'; logRobot('Старт RL-обучения робота'); runEpisode();
};
$('robotStop').onclick=()=>{training=false;$('rbStatus').textContent='стоп';$('robotTrainBtn').textContent='🎓 Учить робота'};
$('robotReset').onclick=()=>{resetRobot();buildWorld($('worldDiff').value);$('rbStatus').textContent='готов'};
$('manualToggle').onclick=()=>{manual=!manual;$('manualToggle').textContent=manual?'🤖 Режим ИИ':'🕹 Ручной режим';$('rbStatus').textContent=manual?'ручное управление':'готов';toast(manual?'Ручной режим: WASD или кнопки':'Режим ИИ')};
document.querySelectorAll('.dpad button').forEach(b=>b.onclick=()=>moveDir(b.dataset.dir));
function moveDir(d){const s=.35; if(d==='up')robotGroup.position.z-=s; if(d==='down')robotGroup.position.z+=s; if(d==='left')robotGroup.position.x-=s; if(d==='right')robotGroup.position.x+=s; wheels.forEach(w=>w.rotation.x+=.5)}
window.addEventListener('keydown',e=>{ if(document.activeElement.tagName==='INPUT'||document.activeElement.tagName==='TEXTAREA')return; if(!manual)return; const k=e.key.toLowerCase(); if(k==='w')moveDir('up'); if(k==='s')moveDir('down'); if(k==='a')moveDir('left'); if(k==='d')moveDir('right'); });
$('clearParts').onclick=()=>{robotParts=[];buildRobot()};
$('randomRobot').onclick=()=>{robotParts=PARTS.flatMap(p=>[p,p]).sort(()=>Math.random()-.5).slice(0,8).map(p=>({id:p.id}));buildRobot();toast('🎲 Случайный робот собран')};
$('exportRobot').onclick=()=>{window.DatasetGen.download('robot-blueprint.json',JSON.stringify({parts:robotParts,params:{motor:+$('motorPower').value,speed:+$('robotSpeed').value,grip:+$('grip').value},bestReward},null,2),'application/json');toast('Чертёж робота скачан')};
$('importRobotBtn').onclick=()=>$('importRobotFile').click();
$('importRobotFile').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const j=JSON.parse(t);robotParts=j.parts||[];buildRobot();toast('Робот импортирован ✓')}catch{toast('Ошибка импорта')}})};
['motorPower','robotSpeed','grip'].forEach(id=>$(id).addEventListener('input',()=>{$(id.replace('Power','Val').replace('robotSpeed','speedVal').replace('grip','gripVal')).textContent=$(id).value}));
$('episodes').addEventListener('input',()=>$('episodesVal').textContent=$('episodes').value);
$('worldDiff').onchange=()=>buildWorld($('worldDiff').value);

buildRobot(); buildWorld('normal');
function loop(){requestAnimationFrame(loop);controls.update();targetRing.rotation.z+=.02;renderer.render(scene,camera)}
loop();
window.addEventListener('resize',()=>{camera.aspect=wrap.clientWidth/wrap.clientHeight;camera.updateProjectionMatrix();renderer.setSize(wrap.clientWidth,wrap.clientHeight)});
