// NEUROFORGE — главный контроллер (чистый JS, без Python)
const $=id=>document.getElementById(id);
const state={caps:{},loss:[],acc:[],checkpoints:[],manual:[],trained:false,robotTrained:false};
try{Object.assign(state,JSON.parse(localStorage.getItem('neuroforge')||'{}'))}catch{}
function save(){localStorage.setItem('neuroforge',JSON.stringify(state));renderCkpt();renderMetrics();renderReport()}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function log(m){const t=$('terminal');t.textContent+=`\n${new Date().toLocaleTimeString()}  ${m}`;t.scrollTop=t.scrollHeight}
function modal(title,text){$('modalTitle').textContent=title;$('modalText').textContent=text;$('modal').style.display='flex'}
$('modalClose').onclick=()=>$('modal').style.display='none';

// Навигация
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#nav button').forEach(x=>x.classList.remove('active'));b.classList.add('active');
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));$('page-'+b.dataset.page).classList.add('active');
  if(b.dataset.page==='robot') setTimeout(()=>window.dispatchEvent(new Event('resize')),50);
});
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT')return;
  const pages=['dashboard','dataset','model','robot','playground','export'];
  if(e.key>='1'&&e.key<='6') document.querySelector(`#nav button[data-page="${pages[+e.key-1]}"]`).click();
  if(e.code==='Space'){e.preventDefault();toggleTrain()}
  if(e.ctrlKey&&e.key==='s'){e.preventDefault();save();toast('💾 Сохранено')}
});
$('themeBtn').onclick=()=>{document.body.classList.toggle('light');toast('Тема изменена')};

// --- Модель и качества ---
const capsEl=$('capabilities');
capsEl.innerHTML=ModelLab.CAPS.map(c=>`<div class="cap"><div><b>${c.icon} ${c.name}</b><small>${c.desc} · +${c.cost}% стоимости</small></div><div style="display:flex;gap:8px;align-items:center"><input type="range" min="0" max="100" value="60" data-capval="${c.id}" ${state.caps[c.id]?'':'disabled'}><label class="switch"><input type="checkbox" data-cap="${c.id}" ${state.caps[c.id]?'checked':''}><i></i></label></div></div>`).join('');
capsEl.querySelectorAll('[data-cap]').forEach(cb=>cb.onchange=()=>{state.caps[cb.dataset.cap]=cb.checked;document.querySelector(`[data-capval="${cb.dataset.cap}"]`).disabled=!cb.checked;updateModel();save()});
capsEl.querySelectorAll('[data-capval]').forEach(r=>r.oninput=()=>updateModel());
function activeCaps(){return ModelLab.CAPS.filter(c=>state.caps[c.id])}
function updateModel(){
  const arch=$('modelArch').value, info=ModelLab.ARCH[arch];
  const params=+$('params').value;
  $('paramsVal').textContent=params+'B'; $('epochsVal').textContent=(+$('epochsNum').value).toLocaleString('ru-RU');
  $('lrVal').textContent=($('lr').value/100000).toExponential(0); $('batchVal').textContent=$('batch').value; $('loraVal').textContent=$('lora').value;
  const caps=activeCaps();
  const capCost=caps.reduce((s,c)=>s+c.cost,0);
  const vram=(params*0.9*(1+capCost/100)*( $('useLora').checked?0.35:1 )*( $('useQuant').checked?0.6:1 )).toFixed(1);
  $('stParams').textContent=params+'B'; $('stVram').textContent=`VRAM: ~${vram} ГБ`;
  $('modelBadge').textContent=`Модель: ${arch} ${params}B`;
  $('modelAdvice').textContent='💡 '+info.advice+` Для ${params}B с текущими качествами нужно ~${vram} ГБ VRAM.`;
  $('costBox').innerHTML=`<div><span>Базовая стоимость</span><b>100%</b></div><div><span>Качества (${caps.length})</span><b>+${capCost}%</b></div><div><span>LoRA</span><b>${$('useLora').checked?'−65%':'—'}</b></div><div><span>Итого VRAM</span><b>~${vram} ГБ</b></div>`;
  $('modulesBox').innerHTML=caps.length?caps.map(c=>`<span class="tag">${c.icon} ${c.module}</span>`).join(''):'<span class="hint">Ничего не выбрано</span>';
  Charts.radar($('radar'),ModelLab.CAPS.map(c=>c.name),ModelLab.CAPS.map(c=>state.caps[c.id]?(+document.querySelector(`[data-capval="${c.id}"]`).value||60):0));
  renderMetrics();
}
['modelArch','params','epochs','lr','batch','lora','context','useLora','useQuant','useFlash'].forEach(id=>$(id).addEventListener('input',updateModel));
function applyPreset(name){
  const p=ModelLab.PRESETS[name]; if(!p)return;
  $('modelArch').value=p.arch;$('params').value=p.params;$('epochsNum').value=p.epochs;$('epochs').value=Math.min(p.epochs,+$('epochs').max);$('lr').value=p.lr;$('batch').value=p.batch;
  ModelLab.CAPS.forEach(c=>{state.caps[c.id]=p.caps.includes(c.id)});
  capsEl.querySelectorAll('[data-cap]').forEach(cb=>{cb.checked=!!state.caps[cb.dataset.cap];document.querySelector(`[data-capval="${cb.dataset.cap}"]`).disabled=!cb.checked});
  updateModel();save();toast('Пресет применён: '+name);
}
document.querySelectorAll('.preset').forEach(b=>b.onclick=()=>applyPreset(b.dataset.preset));

// --- Обучение (симуляция на JS) ---
let training=false,timer=null,epoch=0;
function toggleTrain(){training?pauseTrain():startTrain()}
function startTrain(){
  if(training)return; training=true;
  $('trainBtn').textContent='⏸ Пауза'; $('pauseBtn').textContent='⏸ Пауза';
  log(`▶ Старт обучения: ${$('modelArch').value} ${$('params').value}B, эпох ${(+$('epochsNum').value).toLocaleString('ru-RU')}, качеств ${activeCaps().length}`);
  const total=Math.max(1,Math.min(1000000,+$('epochsNum').value||1)), lr=+$('lr').value/1000, ds=+$('dsSize').value;
  // Адаптивный шаг: любое число эпох (до 2000) проходится примерно за ~110 тиков,
  // форма кривой loss зависит от прогресса, а не от абсолютного номера эпохи.
  const perTick=Math.max(1,Math.ceil(total/110));
  const shape=2.2+lr*3+Math.min(ds/20000,.5)*2+activeCaps().length*.08;
  timer=setInterval(()=>{
    const from=epoch+1;
    epoch=Math.min(total,epoch+perTick);
    const p=epoch/total;
    const loss=Math.max(.02, 2.5*Math.exp(-p*shape)+(Math.random()*.06*(1-p*.6)));
    const acc=Math.min(99.4, 100- loss*28 + activeCaps().length*1.2);
    state.loss.push(+loss.toFixed(3)); state.acc.push(+acc.toFixed(1));
    $('stEpoch').textContent=`${epoch} / ${total}`; $('stEpochSub').textContent=epoch>=total?'завершено ✓':`идёт обучение… (×${perTick}/тик)`;
    $('stLoss').textContent=loss.toFixed(3); $('stAcc').textContent=acc.toFixed(1)+'%';
    $('stSpeed').textContent=Math.round(ds*perTick/0.9).toLocaleString('ru-RU')+' прим/с';
    const pct=Math.round(epoch/total*100); $('progressBar').style.width=pct+'%'; $('progressText').textContent=pct+'%';
    drawChart(); log(`Эпоха ${from===epoch?epoch:from+'–'+epoch}/${total} · loss=${loss.toFixed(3)} · acc=${acc.toFixed(1)}% · batch=${$('batch').value}`);
    if(epoch>=total){stopTrain();state.trained=true;save();log('✅ Обучение завершено! Модель готова к тестам.');toast('✅ Обучение завершено!');modal('Обучение завершено',`Модель обучена за ${total} эпох. Теперь протестируй её в «Игровой площадке» или скачай датапак для дообучения.`)}
  },900);
}
function pauseTrain(){training=false;clearInterval(timer);$('trainBtn').textContent='▶ Продолжить';log('⏸ Пауза')}
function stopTrain(){training=false;clearInterval(timer);$('trainBtn').textContent='▶ Запустить обучение';log('⏹ Остановлено')}
$('trainBtn').onclick=toggleTrain; $('pauseBtn').onclick=()=>training?pauseTrain():startTrain(); $('stopBtn').onclick=stopTrain;
$('quickTrainBtn').onclick=()=>{document.querySelector('[data-page="dashboard"]').click();startTrain()};
$('saveCkptBtn').onclick=()=>{state.checkpoints.push({date:new Date().toLocaleString(),epoch,loss:state.loss.at(-1)||0,acc:state.acc.at(-1)||0,model:$('modelArch').value,params:$('params').value});save();toast('💾 Чекпоинт сохранён');log('💾 Чекпоинт сохранён')};
$('clearLog').onclick=()=>$('terminal').textContent='';
function drawChart(){
  const mode=document.querySelector('.tab.active')?.dataset.chart||'loss';
  const s=[];
  if(mode!=='acc')s.push({label:'Loss',data:state.loss,color:'#ff5c7a'});
  if(mode!=='loss')s.push({label:'Accuracy',data:state.acc,color:'#2ee6a8'});
  Charts.line($('mainChart'),s);
}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));t.classList.add('active');drawChart()});
function renderCkpt(){$('stCkpt').textContent=state.checkpoints.length;$('ckptList').innerHTML=state.checkpoints.length?state.checkpoints.slice(-6).reverse().map(c=>`<div class="list-item"><span>Эпоха ${c.epoch} · ${c.model} ${c.params}B</span><span>loss ${c.loss} · ${c.date}</span></div>`).join(''):'<p class="hint">Пока нет чекпоинтов</p>'}
function renderMetrics(){
  const caps=activeCaps(); const base=state.acc.at(-1)||50;
  $('metricsList').innerHTML=caps.length?caps.map(c=>`<div class="metric"><span>${c.icon} ${c.name}</span><b>${Math.min(99,Math.round(base+Math.random()*4))}%</b></div>`).join(''):'<p class="hint">Включи качества в разделе «Модель»</p>';
}
$('evalBtn').onclick=()=>{
  if(!state.loss.length){toast('Сначала запусти обучение');return}
  const last=state.acc.at(-1);
  modal('🧪 Оценка модели',`Финальная точность: ${last}%. Loss: ${state.loss.at(-1)}. Качеств активно: ${activeCaps().length}. Рекомендация: ${last>85?'модель отличная, можно деплоить!':last>65?'хорошо, добавь ещё эпох или датапак':'нужно больше данных или ниже learning rate'}`);
  log(`🧪 Оценка: acc=${last}%`);
};

// --- Датапаки ---
$('dsSize').addEventListener('input',()=>$('dsSizeVal').textContent=$('dsSize').value);
let realRows=null, realId='synth', realLoading=false;
function realMetaLine(){
  if(realId==='synth')return 'Синтетика v2: уникальные комбинаторные примеры, работает офлайн.';
  const m=DatasetGen.realInfo(realId);
  const n=realRows?realRows.length.toLocaleString('ru-RU'):'…';
  return 'РЕАЛЬНЫЕ ДАННЫЕ: '+m.title+' · строк: '+n+' · лицензия: '+m.license+' · <a href="'+m.repo+'" target="_blank">источник</a>';
}
$('dsSource').addEventListener('change',async()=>{
  realId=$('dsSource').value;
  if(realId==='synth'){realRows=null;$('dsRealInfo').innerHTML=realMetaLine();return}
  realLoading=true;$('dsRealInfo').innerHTML='⏳ Загружаю настоящий датасет…';
  try{
    realRows=await DatasetGen.loadReal(realId);
    $('dsRealInfo').innerHTML=realMetaLine();
    toast('✅ Настоящий датасет загружен: '+realRows.length.toLocaleString('ru-RU')+' строк');
    log('🌐 Загружен реальный датасет: '+realId+' ('+realRows.length+' строк)');
  }catch(e){
    realRows=null;
    $('dsRealInfo').innerHTML='⚠️ Не загрузилось: нет ни зеркала /data, ни интернета. '+realMetaLine();
    toast('Датасет не загрузился (офлайн?)');
  }
  realLoading=false;
});
$('dsRealInfo').innerHTML=realMetaLine();
function currentConfig(){return{arch:$('modelArch').value,params:+$('params').value,context:$('context').value,epochs:+$('epochsNum').value,lr:+$('lr').value,batch:+$('batch').value,lora:+$('lora').value,caps:Object.keys(state.caps).filter(k=>state.caps[k]),dataset:{source:realId,type:$('dsType').value,size:+$('dsSize').value,format:$('dsFormat').value,lang:$('dsLang').value,topic:$('dsTopic').value,realRows:realRows?realRows.length:0}}}
function genData(){
  if(realId!=='synth'){
    if(!realRows)throw new Error('real-not-loaded');
    return realRows.slice(0,+$('dsSize').value);
  }
  return DatasetGen.generate($('dsType').value,$('dsTopic').value,$('dsLang').value,+$('dsSize').value);
}
$('downloadDsBtn').onclick=()=>{
  let data; try{data=genData()}catch(e){toast('⏳ Настоящий датасет ещё загружается — секунду');return}
  const fmt=$('dsFormat').value; const ext=fmt==='jsonl'?'jsonl':fmt;
  const nameBase=realId!=='synth'?('datapack_REAL_'+realId):('datapack_'+$('dsType').value);
  DatasetGen.download(nameBase+'.'+ext,DatasetGen.toFormat(data,fmt,realId==='synth'&&$('dsIncludeMeta').checked),fmt==='json'?'application/json':'text/plain');
  if($('dsIncludeConfig').checked) setTimeout(()=>DatasetGen.download('config.json',JSON.stringify(currentConfig(),null,2),'application/json'),400);
  toast(`⬇️ Датапак скачан: ${data.length} примеров`); log(`📦 Датапак ${$('dsType').value}: ${data.length} примеров (${fmt})`);
};
$('previewDsBtn').onclick=()=>{let d;try{d=genData()}catch(e){toast('⏳ Датасет ещё загружается');return}renderPreview(d.slice(0,50));toast('Предпросмотр готов')};
function renderPreview(d){
  const q=($('dsSearch').value||'').toLowerCase();
  $('dsPreview').innerHTML=d.filter(x=>JSON.stringify(x).toLowerCase().includes(q)).map((x,i)=>`<div class="preview-item"><b>#${i+1}</b> ${escapeHtml(JSON.stringify(x).slice(0,260))}…</div>`).join('')||'<p class="hint">Ничего не найдено</p>';
}
$('dsSearch').addEventListener('input',()=>{if($('dsPreview').dataset.full)renderPreview(JSON.parse($('dsPreview').dataset.full))});
function escapeHtml(s){return s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
// загрузка своего датапака
const dz=$('dropZone');
dz.onclick=()=>$('fileInput').click();
['dragover','dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.toggle('over',ev==='dragover');if(ev==='drop')handleFile(e.dataTransfer.files[0])}));
$('fileInput').onchange=e=>handleFile(e.target.files[0]);
function handleFile(f){if(!f)return;f.text().then(t=>{let n=0;try{n=t.trim().split('\n').filter(Boolean).length}catch{} $('uploadInfo').textContent=`✓ Загружен ${f.name}: ~${n} строк. Датапак готов к обучению.`;toast('Датапак загружен ✓');log(`📥 Загружен датапак ${f.name} (${n} строк)`)})}
$('addManualBtn').onclick=()=>{if(!$('manualIn').value)return;state.manual.push({instruction:$('manualIn').value,output:$('manualOut').value});$('manualIn').value='';$('manualOut').value='';$('manualCount').textContent=state.manual.length;save();toast('Пример добавлен')};
$('exportManualBtn').onclick=()=>DatasetGen.download('manual_dataset.jsonl',state.manual.map(x=>JSON.stringify(x)).join('\n'));
$('clearManualBtn').onclick=()=>{state.manual=[];$('manualCount').textContent=0;save()};
$('manualCount').textContent=state.manual.length;

// --- Игровая площадка ---
function addMsg(text,who){const d=document.createElement('div');d.className='msg '+who;d.textContent=text;$('chatBox').appendChild(d);$('chatBox').scrollTop=1e6}
$('chatSend').onclick=sendChat; $('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')sendChat()});
function sendChat(){const v=$('chatInput').value.trim();if(!v)return;addMsg(v,'user');$('chatInput').value='';setTimeout(()=>addMsg(Playground.botReply(v,$('chatMode').value,Object.keys(state.caps).filter(k=>state.caps[k]),realRows),'bot'),400)}
$('clearChat').onclick=()=>{$('chatBox').innerHTML='';RealModel.reset()};
$('loadRealBtn').onclick=async()=>{
  const sel=$('realModel'), id=sel.value, dtype=sel.selectedOptions[0].dataset.dtype||'q4';
  $('realProg').hidden=false; $('loadRealBtn').disabled=true;
  $('realStatus').textContent='⏳ Подключаю Transformers.js и качаю веса…';
  try{
    const device=await RealModel.load(id,dtype,p=>{
      if(p.status==='progress'&&p.total){$('realProg').value=Math.round(p.loaded/p.total*100);$('realStatus').textContent='⏳ '+(p.file||'weights')+': '+(p.loaded/1e6).toFixed(1)+' / '+(p.total/1e6).toFixed(1)+' МБ'}
      else if(p.device){$('realStatus').textContent='⏳ Устройство: '+p.device}
    });
    $('chatEngine').value='real'; $('realProg').hidden=true;
    $('realStatus').textContent='✅ Настоящая модель готова ('+device+'): '+id+'. Пиши в чат — движок переключён.';
    toast('🧠 Настоящая модель включена ('+device+')'); log('🧠 Real model loaded: '+id+' @ '+device);
  }catch(e){
    $('realProg').hidden=true;
    $('realStatus').textContent='⚠️ Ошибка загрузки: '+e.message+' — нужен интернет для HF CDN, либо попробуй модель поменьше.';
    toast('Модель не загрузилась');
  }
  $('loadRealBtn').disabled=false;
};
$('chatEngine').addEventListener('change',()=>{if($('chatEngine').value==='real'&&!RealModel.isReady())toast('Сначала скачай модель кнопкой «Скачать и включить»')});
$('epochs').addEventListener('input',()=>{$('epochsNum').value=$('epochs').value;updateModel()});
$('epochsNum').addEventListener('input',()=>{const v=Math.max(1,Math.min(1000000,Math.round(+$('epochsNum').value||1)));$('epochsNum').value=v;$('epochs').value=Math.min(v,+$('epochs').max);updateModel()});
addMsg('Привет! Я демо-модель NEUROFORGE 🙂 Отвечаю поиском по загруженному датапаку, считаю примеры («128*45+7») и понимаю команды роботу. Напиши что-нибудь или загрузи пак в разделе «Датапаки».','bot');
$('ideaBtn').onclick=()=>$('ideaOut').textContent='💡 '+Playground.IDEAS[Math.floor(Math.random()*Playground.IDEAS.length)];
const imgDz=$('imgDrop'); imgDz.onclick=()=>$('imgInput').click();
imgDz.ondragover=e=>{e.preventDefault();imgDz.classList.add('over')}; imgDz.ondragleave=()=>imgDz.classList.remove('over');
imgDz.ondrop=e=>{e.preventDefault();handleImg(e.dataTransfer.files[0])}; $('imgInput').onchange=e=>handleImg(e.target.files[0]);
function handleImg(f){if(!f)return;const r=new FileReader();r.onload=()=>{$('imgPreview').src=r.result;$('imgPreview').style.display='block';$('imgResult').textContent=`👁 Модель видит: «${f.name}» — объект на картинке, освещение естественное, качество хорошее. Описание сгенерировано демо-модулем зрения.`};r.readAsDataURL(f)}
$('micBtn').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('micResult').textContent='⚠️ Распознавание речи не поддерживается в этом браузере';return}const rec=new SR();rec.lang='ru-RU';rec.onresult=e=>$('micResult').textContent='🎙 Ты сказал: «'+e.results[0][0].transcript+'»';rec.start();$('micResult').textContent='🎙 Слушаю…'};
$('speakBtn').onclick=()=>{const last=$('chatBox').lastChild?.textContent||'Привет!';const u=new SpeechSynthesisUtterance(last);u.lang='ru-RU';speechSynthesis.speak(u)};

// --- Экспорт ---
function renderReport(){
  $('reportBox').textContent=`Модель: ${$('modelArch').value} ${$('params').value}B\nЭпох обучено: ${epoch}\nФинальный loss: ${state.loss.at(-1)??'—'}\nФинальная точность: ${state.acc.at(-1)??'—'}%\nКачества: ${activeCaps().map(c=>c.name).join(', ')||'—'}\nЧекпоинтов: ${state.checkpoints.length}\nРучных примеров: ${state.manual.length}\nРобот обучен: ${window.__robotTrained?'да ✓':'нет'}`;
  const ach=[]; if(state.trained)ach.push('🎓 Первая модель'); if(state.checkpoints.length)ach.push('💾 Чекпоинт'); if(window.__robotTrained)ach.push('🤖 Робот обучен'); if(state.manual.length>=5)ach.push('✍️ 5+ ручных примеров'); if(activeCaps().length>=6)ach.push('🌟 Мультимодальная');
  $('achievements').innerHTML=ach.length?ach.map(a=>`<span class="tag">${a}</span>`).join(''):'<span class="hint">Обучи модель и робота, чтобы получить достижения</span>';
}
$('exportConfig').onclick=()=>{DatasetGen.download('config.json',JSON.stringify(currentConfig(),null,2),'application/json');$('configPreview').value=JSON.stringify(currentConfig(),null,2);toast('config.json скачан')};
$('importConfigBtn').onclick=()=>$('importConfigFile').click();
$('importConfigFile').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const c=JSON.parse(t);$('modelArch').value=c.arch||'custom';$('params').value=c.params||3;$('epochsNum').value=c.epochs||10;$('epochs').value=Math.min(c.epochs||10,+$('epochs').max);$('lr').value=c.lr||20;$('batch').value=c.batch||16;ModelLab.CAPS.forEach(x=>state.caps[x.id]=(c.caps||[]).includes(x.id));capsEl.querySelectorAll('[data-cap]').forEach(cb=>cb.checked=!!state.caps[cb.dataset.cap]);updateModel();save();toast('Конфиг импортирован ✓')}catch{toast('Ошибка импорта')}})};
$('saveStateBtn').onclick=()=>{save();toast('💾 Всё сохранено')};
$('resetAllBtn').onclick=()=>{localStorage.removeItem('neuroforge');location.reload()};
$('downloadReport').onclick=()=>DatasetGen.download('report.md','# NEUROFORGE — отчёт\n\n```\n'+$('reportBox').textContent+'\n```');

// init
updateModel(); renderCkpt(); renderMetrics(); renderReport(); drawChart();
log('NEUROFORGE запущен · движок на JavaScript, Python не используется');
log('Выбери модель, скачай датапак и нажми «Запустить обучение»');
setInterval(()=>{if(window.__robotTrained&&!state.robotTrained){state.robotTrained=true;save()}renderReport()},2000);
