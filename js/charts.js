// Charts on canvas — без библиотек, чистый JS
window.Charts = {
  line(canvas, series, opts={}){
    if(!canvas) return;
    const dpr = window.devicePixelRatio||1;
    const w = canvas.clientWidth||canvas.width, h = canvas.height||220;
    canvas.width = w*dpr; canvas.height = h*dpr;
    const ctx = canvas.getContext('2d'); ctx.scale(dpr,dpr);
    ctx.clearRect(0,0,w,h);
    const pad=28, iw=w-pad*2, ih=h-pad*2;
    let max=0,min=Infinity;
    series.forEach(s=>s.data.forEach(v=>{max=Math.max(max,v);min=Math.min(min,v)}));
    if(!isFinite(min)) {min=0;max=1}
    if(max===min) max=min+1;
    const X=i=>pad+ (series[0].data.length<=1?0:i/(series[0].data.length-1)*iw);
    const Y=v=>pad+ih-((v-min)/(max-min))*ih;
    ctx.strokeStyle='rgba(140,150,190,.25)';ctx.fillStyle='#8b96b8';ctx.font='10px sans-serif';
    for(let g=0;g<=4;g++){const y=pad+ih*g/4;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(w-pad,y);ctx.stroke();ctx.fillText((max-(max-min)*g/4).toFixed(2),2,y+3)}
    series.forEach(s=>{
      ctx.strokeStyle=s.color;ctx.lineWidth=2;ctx.beginPath();
      s.data.forEach((v,i)=>{const x=X(i),y=Y(v);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
      ctx.stroke();
      if(s.data.length){const lx=X(s.data.length-1),ly=Y(s.data[s.data.length-1]);ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(lx,ly,4,0,7);ctx.fill()}
    });
    ctx.fillStyle='#8b96b8';series.forEach((s,i)=>ctx.fillText('● '+s.label,pad+i*110,14));
  },
  radar(canvas, labels, values){
    if(!canvas) return;
    const dpr=window.devicePixelRatio||1, w=canvas.clientWidth||260, h=canvas.height||200;
    canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
    ctx.clearRect(0,0,w,h);const cx=w/2,cy=h/2,R=Math.min(w,h)/2-28,n=labels.length;
    const pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]};
    for(let ring=1;ring<=4;ring++){ctx.strokeStyle='rgba(140,150,190,.25)';ctx.beginPath();for(let i=0;i<=n;i++){const[x,y]=pt(i%n,R*ring/4);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
    ctx.fillStyle='#8b96b8';ctx.font='10px sans-serif';
    labels.forEach((l,i)=>{const[x,y]=pt(i,R+14);ctx.textAlign='center';ctx.fillText(l,x,y+3)});
    ctx.fillStyle='rgba(108,92,255,.35)';ctx.strokeStyle='#6c5cff';ctx.lineWidth=2;ctx.beginPath();
    values.forEach((v,i)=>{const[x,y]=pt(i,R*v/100);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fill();ctx.stroke();
  }
};
