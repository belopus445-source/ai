// Модель и качества
window.ModelLab = (() => {
  const CAPS = [
    {id:'vision',icon:'👁️',name:'Зрение',desc:'понимание картинок и видео',cost:35,module:'Vision Encoder'},
    {id:'hearing',icon:'👂',name:'Слух',desc:'распознавание речи',cost:20,module:'Audio Encoder'},
    {id:'speech',icon:'🗣️',name:'Речь',desc:'синтез голоса',cost:20,module:'TTS Head'},
    {id:'memory',icon:'🧠',name:'Память',desc:'долгий контекст и recall',cost:25,module:'Long Memory'},
    {id:'reasoning',icon:'🧩',name:'Рассуждение',desc:'логика и цепочки мыслей',cost:30,module:'Reasoning Core'},
    {id:'creativity',icon:'🎨',name:'Креативность',desc:'идеи, тексты, арт',cost:15,module:'Creative Head'},
    {id:'emotion',icon:'💛',name:'Эмоции',desc:'понимание настроения',cost:10,module:'Emotion Module'},
    {id:'planning',icon:'🗺️',name:'Планирование',desc:'цели и шаги',cost:20,module:'Planner'},
    {id:'motion',icon:'🏃',name:'Движение',desc:'управление моторами',cost:30,module:'Motor Controller'},
    {id:'touch',icon:'✋',name:'Тактильность',desc:'датчики касания',cost:15,module:'Touch Sensors'},
    {id:'multi',icon:'🌍',name:'Мультиязычность',desc:'RU / EN / DE и др.',cost:15,module:'Multilingual Embed'},
    {id:'safety',icon:'🛡️',name:'Безопасность',desc:'фильтры и guardrails',cost:10,module:'Safety Filter'},
  ];
  const ARCH = {
    custom:{params:3,ctx:'8192',advice:'Своя модель: подбери параметры под задачу и VRAM.'},
    llama:{params:7,ctx:'8192',advice:'Llama-like: хорош для текста и инструкций. Для 7B с LoRA нужно ~12 ГБ VRAM.'},
    qwen:{params:7,ctx:'32768',advice:'Qwen-like: силён в мультиязычности и коде.'},
    mistral:{params:7,ctx:'8192',advice:'Mistral-like: быстрый, экономный, хорош для чата.'},
    vision:{params:7,ctx:'8192',advice:'Vision-Language: добавь качество «Зрение» и датапак Vision.'},
    robot:{params:3,ctx:'2048',advice:'Robotics: нужны качества Движение + Зрение, датапак Robot.'},
    audio:{params:3,ctx:'8192',advice:'Audio LLM: нужны Слух + Речь, датапак Audio.'},
  };
  const PRESETS = {
    fast:{arch:'mistral',params:1,epochs:10,lr:20,batch:32,caps:['creativity','multi']},
    balanced:{arch:'llama',params:7,epochs:40,lr:20,batch:16,caps:['reasoning','memory','multi','safety']},
    max:{arch:'qwen',params:13,epochs:150,lr:10,batch:8,caps:['vision','hearing','speech','memory','reasoning','creativity','emotion','planning','motion','touch','multi','safety']},
    robot:{arch:'robot',params:3,epochs:80,lr:20,batch:16,caps:['vision','motion','touch','planning','memory']},
    vision:{arch:'vision',params:7,epochs:60,lr:20,batch:16,caps:['vision','reasoning','creativity','multi']},
  };
  return {CAPS,ARCH,PRESETS};
})();
