// Генератор датапаков — чистый JS, скачивание через Blob
window.DatasetGen = (() => {
  const topics = {
    'Общая': ['объясни простыми словами','приведи пример','составь план','сравни два подхода'],
    'Робототехника': ['как робот определяет расстояние до препятствия','объясни работу мотора постоянного тока','как построить траекторию движения'],
    'Наука': ['объясни закон сохранения энергии','что такое нейронная сеть','как работает фотосинтез'],
    'Бизнес': ['составь бизнес-план стартапа','как рассчитать себестоимость','стратегия маркетинга'],
    'Образование': ['составь план урока','объясни тему для школьника','придумай тест по теме'],
    'Игры': ['придумай механику игры','как сделать баланс сложности','идея для квеста']
  };
  const answers = [
    'Вот пошаговое объяснение: сначала определим цель, затем разберём ключевые понятия, после чего покажем пример и типичные ошибки. В итоге ты получишь понятную схему, которую можно сразу применить на практике.',
    'Конечно! Начнём с основ, добавим наглядный пример, а в конце — короткий чек-лист для самопроверки. Если хочешь, могу углубиться в детали.',
    'Хороший вопрос. Разберём его по частям: 1) контекст, 2) основные принципы, 3) практический пример, 4) выводы. Такой подход помогает не запутаться.',
    'Давай сделаем это системно: сначала зафиксируем требования, затем выберем инструменты, реализуем базовую версию и улучшим её на основе тестов.'
  ];
  function pick(a){return a[Math.floor(Math.random()*a.length)]}
  function makeExample(type, topic, lang, idx){
    const t = topics[topic]||topics['Общая'];
    const q = pick(t);
    const baseQ = `${q} (пример #${idx+1})`;
    const a = pick(answers);
    switch(type){
      case 'dialog': return {messages:[{role:'user',content:baseQ},{role:'assistant',content:a},{role:'user',content:'А можешь короче?'},{role:'assistant',content:'Конечно: главное — цель, план, пример и проверка результата.'}]};
      case 'code': return {instruction:`Напиши код: ${baseQ}`, input:'', output:`// ${topic}\nfunction solution(){\n  // TODO: реализация\n  return "готово";\n}\nconsole.log(solution());`};
      case 'reasoning': return {question:baseQ, thought:'Шаг 1: понять условие. Шаг 2: выделить данные. Шаг 3: применить логику. Шаг 4: проверить ответ.', answer:a};
      case 'vision': return {image:`image_${idx}.jpg`, caption:`На изображении: ${topic.toLowerCase()}, ${q}. Видно детали, освещение и контекст сцены.`, instruction:'Опиши изображение'};
      case 'audio': return {audio:`audio_${idx}.wav`, transcript:`${baseQ}. ${a}`, language:lang};
      case 'robot': return {state:{x:+(Math.random()*10).toFixed(2),y:+(Math.random()*10).toFixed(2),battery:80+idx%20}, action:{move:'forward', speed:0.5, turn:0.1}, reward:+(Math.random()*2).toFixed(2), instruction:baseQ};
      case 'multilingual': return {instruction:baseQ, output:a, lang: pick(['ru','en','de'])};
      default: return {instruction:baseQ, input:'', output:a};
    }
  }
  function generate(type, topic, lang, size){
    const out=[]; for(let i=0;i<size;i++) out.push(makeExample(type,topic,lang,i)); return out;
  }
  function toFormat(data, format, meta){
    if(format==='json') return JSON.stringify(data,null,2);
    if(format==='csv'){
      const rows=[['idx','instruction','output']];
      data.forEach((d,i)=>rows.push([i, JSON.stringify(d.instruction||d.question||''), JSON.stringify(d.output||d.answer||d.caption||'')]));
      return rows.map(r=>r.join(',')).join('\n');
    }
    if(format==='txt') return data.map(d=>`---\n${d.instruction||d.question||''}\n${d.output||d.answer||d.caption||''}`).join('\n');
    // jsonl
    return data.map(d=>JSON.stringify(meta?{...d,_meta:{source:'neuroforge',difficulty:'medium'}}:d)).join('\n');
  }
  function download(name, content, mime='text/plain'){
    const blob=new Blob([content],{type:mime}); const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  return {generate,toFormat,download};
})();
