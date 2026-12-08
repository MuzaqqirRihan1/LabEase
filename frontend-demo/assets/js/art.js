// Isometric cutaway of a university lab. Coordinates are in room units.
function drawLab() {
  const canvas = document.querySelector('.art canvas');
  if (!canvas) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.fillStyle='#8bb29955';
  for(let x=8;x<w;x+=15) for(let y=6;y<h;y+=15) { c.beginPath(); c.arc(x,y,.72,0,Math.PI*2); c.fill(); }
  const k = Math.min(w / 295, h / 199) * .96;
  c.translate(w*.5-29*k,h*.5-24*k);
  c.scale(k,k); c.lineJoin='round'; c.lineCap='round';
  const line='#5a8776', light='#eef6e9', mint='#c6dfc9', shaded='#a9cdb9', dark='#478271', sea='#669982';
  const proj=(x,y,z)=>[(x-y)*15,(x+y)*6.5-z*15];
  function face(points,fill,stroke=line,width=.85){
    c.beginPath();points.forEach((p,i)=>{let [a,b]=proj(...p);if(i)c.lineTo(a,b);else c.moveTo(a,b)});c.closePath();c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function edge(p,q,color=line,width=.7){let a=proj(...p),b=proj(...q);c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  function box(x,y,z,a,b,d,top=light,left=mint,right=shaded,stroke=line){
    face([[x,y+b,z],[x+a,y+b,z],[x+a,y+b,z+d],[x,y+b,z+d]],left,stroke);
    face([[x+a,y,z],[x+a,y+b,z],[x+a,y+b,z+d],[x+a,y,z+d]],right,stroke);
    face([[x,y,z+d],[x+a,y,z+d],[x+a,y+b,z+d],[x,y+b,z+d]],top,stroke);
  }
  function ellipse(x,y,z,rx,ry,color,stroke=line){const [a,b]=proj(x,y,z);c.beginPath();c.ellipse(a,b,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.8;c.stroke()}}
  // The shadow, slab and tile joints anchor the miniature to the banner.
  face([[.35,-.1,-.62],[10.95,-.1,-.62],[10.95,6.6,-.62],[.35,6.6,-.62]],'#9abca389',null);
  box(0,0,-.40,10.6,6.4,.4,'#e6efde','#acc8ac','#94b7a1');
  for(let i=1;i<10.6;i+=1.06)edge([i,0,.01],[i,6.4,.01],'#b8ceba',.45);
  for(let j=1;j<6.4;j+=1.06)edge([0,j,.01],[10.6,j,.01],'#b8ceba',.45);
  box(0,0,0,10.6,.16,4.4,'#e7f1df','#d6e7d3','#91b59e');
  box(0,0,0,.16,6.4,4.4,'#e7f1df','#bbd7bf','#c4ddc7');
  // Two banks of glazed windows and their mullions.
  face([[.8,.18,1.65],[7.4,.18,1.65],[7.4,.18,3.85],[.8,.18,3.85]],'#a7d2c4');
  for(let i=0;i<4;i++){let a=.94+i*1.62;face([[a,.2,1.79],[a+1.45,.2,1.79],[a+1.45,.2,3.68],[a,.2,3.68]],i%2?'#c0e3d8':'#cbe9df','#729f8c',.65);edge([a+.1,.21,2.04],[a+.94,.21,3.52],'#f6fff1',1)}
  box(.65,.13,1.56,6.9,.35,.1);
  for(const z of [2.15,3.22]){
    box(.12,1.1,z,.57,3.75,.12,light,sea,shaded);
    for(let j=0;j<5;j++){let yy=1.28+j*.66;box(.24,yy,z+.12,.24,.25,.33+(j%3)*.10,j%2?'#f0dec2':'#d6ece1',j%2?'#cfb589':'#96c2ae',j%2?'#dcc7aa':'#b3d4bd')}
  }
  // Wall clock.
  const [cx,cy]=proj(9.06,.18,3.08);c.save();c.translate(cx,cy);c.transform(1,.43,0,1,0,0);c.beginPath();c.arc(0,0,7.7,0,Math.PI*2);c.fillStyle='#f2f5df';c.fill();c.strokeStyle=line;c.lineWidth=1;c.stroke();c.beginPath();c.moveTo(0,-4.5);c.lineTo(0,0);c.lineTo(3,1);c.stroke();c.restore();
  function table(x,y,a,b){for(const i of [.12,a-.24])for(const j of [.10,b-.23])box(x+i,y+j,0,.13,.13,1.28,light,sea,dark);box(x,y,1.26,a,b,.19,'#e8efdc','#99c4a8','#84ac96')}
  function monitor(x,y,z){box(x+.29,y+.04,z,.67,.47,.07,shaded,sea,dark);box(x+.56,y+.17,z+.06,.13,.14,.42,sea,dark,dark);box(x,y+.08,z+.39,1.28,.14,.85,light,dark,sea);face([[x+.08,y+.235,z+.47],[x+1.2,y+.235,z+.47],[x+1.2,y+.235,z+1.16],[x+.08,y+.235,z+1.16]],'#abd5c8',null);edge([x+.16,y+.24,z+.64],[x+.53,y+.24,z+1.05],'#d7ece0',.9);box(x+.16,y+.57,z,1,.32,.04,'#b6d0b9',sea,sea)}
  function stool(x,y){for(const a of [-.24,.24])for(const b of [-.21,.21])edge([x+a,y+b,0],[x+a*.65,y+b*.65,.92],dark,1.5);ellipse(x,y,.95,6.4,2.85,'#79a98e')}
  function flask(x,y,z,v){let [u,t]=proj(x,y,z);c.save();c.translate(u,t);c.scale(v,v);c.beginPath();c.moveTo(-1.7,-12);c.lineTo(-1.7,-7);c.lineTo(-5,-1);c.quadraticCurveTo(0,2,5,-1);c.lineTo(1.7,-7);c.lineTo(1.7,-12);c.closePath();c.fillStyle='#e6f4e9';c.fill();c.strokeStyle=line;c.lineWidth=.85;c.stroke();c.beginPath();c.moveTo(-2.7,-4.8);c.lineTo(-4.5,-1.3);c.quadraticCurveTo(0,1.5,4.4,-1.3);c.lineTo(2.7,-4.8);c.closePath();c.fillStyle='#80bda5';c.fill();c.restore()}
  table(1.1,.80,6.10,1.54);monitor(1.55,1.04,1.45);monitor(3.72,1.04,1.45);flask(6.55,1.45,1.45,.78);
  stool(2.5,3);stool(4.6,3);
  box(8.1,.48,0,1.95,1.05,1.4,light,mint,shaded);box(8,.43,1.4,2.15,1.18,.13,light,sea,shaded);
  for(let i=0;i<3;i++){edge([8.25,1.54,.19+i*.4],[9.88,1.54,.19+i*.4],line,.65);edge([8.84,1.55,.42+i*.4],[9.3,1.55,.42+i*.4],dark,.9)}
  flask(8.7,.94,1.53,1);flask(9.45,.95,1.53,.7);
  table(4.75,3.85,4.42,1.48);
  // Microscope on the foreground workbench.
  box(5.15,4.15,1.45,.78,.57,.1,shaded,sea,dark);
  let [mx,my]=proj(5.55,4.40,1.55);
  c.save();c.translate(mx,my);c.strokeStyle=dark;c.lineWidth=2.4;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(8,-9,0,-15);c.stroke();c.lineWidth=4;c.beginPath();c.moveTo(-3,-10);c.lineTo(2,-19);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(-5,-6);c.lineTo(2,-4);c.stroke();c.restore();
  flask(6.6,4.48,1.45,.95);flask(7.17,4.34,1.45,.65);
  box(7.98,4.04,1.47,.63,.53,.1,'#efdcaf','#d7bd89','#bba574');
  stool(6.1,5.83);stool(8.15,5.83);
}
window.addEventListener('resize',drawLab);
