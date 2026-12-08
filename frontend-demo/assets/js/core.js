'use strict';
const $ = s => document.querySelector(s);
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const paths={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
 book:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-12 5 2 2 5-5"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m3 0h3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2"/>',
 lab:'<path d="M8 3h8m-6 0v6l-6 10a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2L14 9V3M7 15h10"/>',
 chip:'<rect x="5.5" y="5.5" width="13" height="13" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
 computer:'<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M12 17v4m-5 0h10"/>',
 wave:'<rect x="2.5" y="4.5" width="19" height="14" rx="2"/><path d="M5 12h3l2-5 3 8 2-5 1 2h3m-13 9h12"/>',
 atom:'<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(42 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-42 12 12)"/><circle cx="12" cy="12" r="1"/>',
 laptop:'<rect x="4" y="4" width="16" height="12" rx="1.5"/><path d="m4 16-2 4h20l-2-4"/>',projector:'<rect x="2.5" y="7" width="19" height="11" rx="2"/><circle cx="16" cy="12.5" r="3"/><path d="M6 11h3m-3 3h3m-3 4v2m12-2v2"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m0-15a3 3 0 0 1 0 6m2 3a4 4 0 0 1 4 4v2"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',back:'<path d="M20 12H5m6-6-6 6 6 6"/>',down:'<path d="m7 10 5 5 5-5"/>',chev:'<path d="m9 6 6 6-6 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4 12 5 5 11-11"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 cap:'<path d="m2 9 10-5 10 5-10 5-10-5Zm4 3v5c3 3 9 3 12 0v-5m4-3v7"/>',bell:'<path d="M5 16h14l-2-3V9A5 5 0 0 0 7 9v4l-2 3Zm5 3a2 2 0 0 0 4 0"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',
 door:'<path d="M4 21h16M6 21V4l10-1v18m0-15h3v15m-6-8h.01"/>',box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5m-9 5v10m-4-17 9 5"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',chart:'<path d="M4 3v18h17M8 16v-5m5 5V6m5 10V9"/>',
 rules:'<path d="M3 6h8m5 0h5M3 12h3m5 0h10M3 18h11m5 0h2"/><circle cx="13.5" cy="6" r="2.5"/><circle cx="8.5" cy="12" r="2.5"/><circle cx="16.5" cy="18" r="2.5"/>',
 history:'<path d="M3 5v5h5m-5 0a9 9 0 1 1 1 7m8-10v5l4 2"/>',logout:'<path d="M9 3H4v18h5m-1-9h13m-5-5 5 5-5 5"/>',search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
 edit:'<path d="M12 20H4v-8m1 3L16.5 3.5l4 4L9 19l-5 1 1-5Zm9-9 4 4"/>',
 tools:'<path d="M21 5.5 16.5 10l-2.5-.5-.5-2.5L18 2.5a6 6 0 0 0-7.5 7.5L3 17.5A2.5 2.5 0 0 0 6.5 21l7.5-7.5A6 6 0 0 0 21 5.5Z"/>'
};
const ic=n=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+(paths[n]||paths.box)+'</svg>';
const brand='<svg aria-hidden="true" viewBox="0 0 40 42"><rect x="1" y="2" width="37" height="37" rx="11" fill="#10766b"/><path d="M15 9.5h10m-7.6 0V16l-7 11.4c-.8 1.3.2 3.1 1.8 3.1h15.6c1.6 0 2.6-1.8 1.8-3.1l-7-11.4V9.5" fill="none" stroke="#eff9ee" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M14.9 24c3-2.8 6.4 1.8 10.2-.3l2.5 4.3H12.5z" fill="#b5dec0"/></svg>LabEase';
const roles=['Student','Teacher','Admin'];
const storageKey='labease-workspace-v1', sessionKey='labease-person-v1';
const uid=()=>crypto.randomUUID();
function isoDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function day(n=0){let d=new Date();d.setDate(d.getDate()+n);return isoDate(d)}
const asDate=s=>new Date(s+'T12:00:00');
const fmt=(s,opts={month:'short',day:'numeric'})=>asDate(s).toLocaleDateString('en-US',opts);
const at=(s,h)=>new Date(s+'T'+String(h).padStart(2,'0')+':00:00');
const hr=h=>String(h).padStart(2,'0')+':00';
const timeRange=b=>hr(b.start)+'–'+hr(b.start+b.hours);
function nextSlot(){const d=new Date(),h=d.getHours()+1;return h>=18?{date:day(1),hour:8}:{date:day(),hour:Math.max(8,h)}}
function seed(){
 const data={resources:[],users:[],bookings:[],rules:{maxHours:3}};
 const rs=[
 ['cl','Computer Lab','Lab','B-201',32,'computer','blue','Desktop workstations for programming and software classes.'],
 ['el','Electronics Lab','Lab','E-104',24,'chip','amber','Bench space for circuits, embedded systems and prototyping.'],
 ['pl','Physics Lab','Lab','S-302',20,'atom','lilac','Optics and mechanics benches for experimental physics.'],
 ['rl','Robotics Lab','Lab','E-206',18,'chip','sage','A workshop for robotic systems and control experiments.'],
 ['ar','Arduino Kit','Equipment','E-104',12,'chip','amber','Uno board, breadboard, jumper wires and sensors.'],
 ['os','Oscilloscope','Equipment','E-104',6,'wave','lilac','Digital oscilloscope with probes for circuit measurements.'],
 ['pj','Projector','Equipment','B-101',4,'projector','sage','Portable projector with HDMI connectivity.'],
 ['lp','Laptop','Equipment','B-201',10,'laptop','blue','Loan laptop for coursework and lab sessions.']];
 data.resources=rs.map(([id,name,type,room,capacity,icon,tone,description])=>({id,name,type,room,capacity,icon,tone,description,maintenance:false,archived:false}));
 const names=['Alex Morgan','Maya Chen','Samira Khan'];
 data.users=roles.map((role,i)=>({id:'demo'+role,name:names[i],role,email:['alex','maya','samira'][i]+'@labease.example',studentId:i===0?'ST-2048':'',active:true,demo:true}));
 const make=(id,owner,res,date,start,hours,status,purpose,qty=1)=>({id,owner,items:[{rid:res,qty}],date,start,hours,status,purpose});
 data.bookings=[
 make('LE-1042','demoStudent','cl',day(1),10,2,'Approved','Programming lab'),
 make('LE-1043','demoStudent','ar',day(2),13,1,'Pending','Sensor prototyping'),
 make('LE-1044','demoStudent','pl',day(4),9,1,'Approved','Optics experiment'),
 make('LE-1038','demoStudent','lp',day(-3),10,2,'Completed','Data analysis'),
 make('LE-1037','demoStudent','os',day(-5),12,1,'Rejected','Circuit measurements'),
 make('LE-1045','demoTeacher','el',nextSlot().date,nextSlot().hour,1,'Approved','Electronics workshop'),
 make('LE-1046','demoTeacher','rl',day(3),11,2,'Pending','Robotics class'),
 make('LE-1035','demoTeacher','el',day(-6),9,2,'Completed','Circuits class')];
 data.bookings[5].items.push({rid:'ar',qty:5});return data;
}
const myBookingPage='MyBooking';
const labManagementPage='Lab Management';
const equipmentManagementPage='Equipment Management';
const pageRoutes={
 [myBookingPage]:'#mybooking',
 [labManagementPage]:'#lab-management',
 [equipmentManagementPage]:'#equipment-management'
};
let db=readData(), session=readSession(), page='Overview', filters={}, bookingDraft, authRole='Student', signup=false, drawer=false;
function readData(){const raw=localStorage.getItem(storageKey);if(raw)return JSON.parse(raw);const d=seed();localStorage.setItem(storageKey,JSON.stringify(d));return d}
function save(){localStorage.setItem(storageKey,JSON.stringify(db))}
function readSession(){return localStorage.getItem(sessionKey)||sessionStorage.getItem(sessionKey)||'demoStudent'}
function setSession(id,remember=false){localStorage.removeItem(sessionKey);sessionStorage.removeItem(sessionKey);(remember?localStorage:sessionStorage).setItem(sessionKey,id);session=id}
const person=()=>db.users.find(u=>u.id===session&&u.active);
const res=id=>db.resources.find(r=>r.id===id);
const who=id=>db.users.find(u=>u.id===id);
const activeRes=()=>db.resources.filter(r=>!r.archived);
const holds=b=>['Approved','Pending'].includes(b.status);
const future=b=>at(b.date,b.start)>new Date();
const upcoming=b=>holds(b)&&at(b.date,b.start+b.hours)>new Date();
const state=b=>(b.status==='Approved'&&at(b.date,b.start+b.hours)<=new Date())?'Completed':b.status;
const order=(a,b)=>a.date.localeCompare(b.date)||a.start-b.start||a.id.localeCompare(b.id);
const own=()=>db.bookings.filter(b=>b.owner===session);
const visibleBookings=()=>person()?.role==='Admin'?db.bookings:own();
const cap=r=>r.type==='Lab'?1:r.capacity;
function free(r,date,start,hours=1,skip=''){
 if(!r||r.archived||r.maintenance)return 0;
 let least=cap(r);for(let h=start;h<start+hours;h++){const used=db.bookings.filter(b=>b.id!==skip&&(holds(b)||b.status==='Completed')&&b.date===date&&b.start<=h&&b.start+b.hours>h).reduce((n,b)=>n+(b.items.find(i=>i.rid===r.id)?.qty||0),0);least=Math.min(least,cap(r)-used)}return Math.max(0,least);
}
const statusClass={Approved:'approved',Pending:'pending',Rejected:'rejected',Completed:'completed',Cancelled:'cancelled',Available:'available',Bookable:'available',Booked:'booked',Maintenance:'maintenance',Active:'active-status',Disabled:'disabled-status',Limited:'limited'};
const pill=s=>'<span class="pill '+(statusClass[s]||'closed')+'">'+esc(s)+'</span>';
const tile=r=>'<span class="tile '+esc(r.tone)+'">'+ic(r.icon)+'</span>';
const goBtn=(label,to,css='textbtn')=>'<button class="'+css+'" data-go="'+esc(to)+'">'+esc(label)+' '+ic('arrow')+'</button>';
const txtBtn=(action,text)=>'<button class="textbtn" data-act="'+action+'">'+esc(text)+' '+ic('arrow')+'</button>';
const role=()=>person()?.role||'Student';
const initials=name=>name.split(/\s+/).slice(0,2).map(s=>s.charAt(0)).join('').toUpperCase();
function labelFor(b){const r=res(b.items[0].rid);return r.name+(b.items.length>1?' +'+(b.items.length-1):'')}
function toast(s){$('#toast').textContent=s;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').textContent='',3300)}
function modal(title,html,after){const d=$('#dialog');if(d.open)d.close();d.innerHTML='<div class="dhead"><h2 id="dialogtitle">'+esc(title)+'</h2><button class="iconbtn" aria-label="Close dialog" data-act="close">'+ic('close')+'</button></div><div class="dcontent">'+html+'</div>';d.setAttribute('aria-labelledby','dialogtitle');d.showModal();if(after)after()}
function closeModal(){if($('#dialog').open)$('#dialog').close()}
function pageFromLocation(){
 const pages=role()==='Admin'?[labManagementPage,equipmentManagementPage]:[myBookingPage];
 return pages.find(destination=>location.hash===pageRoutes[destination])||'Overview';
}
function updateSingleFileAddress(to){
 const hash=pageRoutes[to];
 if(hash&&location.hash!==hash)history.replaceState(null,'',hash);
 else if(!hash&&Object.values(pageRoutes).includes(location.hash))history.replaceState(null,'',location.pathname+location.search);
}
let updateAddress=updateSingleFileAddress;
function nav(to,presets={}){
 closeModal();drawer=false;page=to;filters={...presets};
 updateAddress(to);
 render();window.scrollTo(0,0);
}
const titleFor=()=>page==='Overview'?role()+' dashboard':page;
const tileFor=(icon,tone)=>tile({icon,tone});
const newBtn=()=>'<button class="primary" data-act="new">'+ic('plus')+'New booking</button>';
function groups(){
 const admin=role()==='Admin';
 return [['Workspace',admin?[['Overview','grid'],['Booking requests','book'],['Availability','cal'],['Booking history','history']]:[['Overview','grid'],[myBookingPage,'book'],[role()==='Teacher'?'Lab schedule':'Availability','cal']]],['Resources',[[admin?labManagementPage:'Laboratories','lab'],[admin?equipmentManagementPage:'Equipment','chip','Equipment']]],...(admin?[['Administration',[['Accounts','users'],['Usage reports','chart'],['Booking rules','rules']]]]:[])];
}
function render(){
 const me=person();if(!me||page==='Log in'||page==='Register'){renderAuth();return}
 const groupHtml=groups().map(([group,items])=>'<div class="navgroup"><div class="navlabel">'+group+'</div>'+items.map(([n,i,label=n])=>'<button class="navlink '+(n===page?'active':'')+'" '+(n===page?'aria-current="page"':'')+' data-go="'+n+'">'+ic(i)+label+'</button>').join('')+'</div>').join('');
 $('#app').innerHTML='<div class="shell"><button class="scrim '+(drawer?'on':'')+'" aria-label="Close navigation" data-act="drawer"></button><aside class="side '+(drawer?'open':'')+'"><div class="brand">'+brand+'</div><nav aria-label="Main navigation">'+groupHtml+'</nav><div class="sidefoot"><button class="navlink" data-act="help">'+ic('help')+'Help center</button><button class="profile" data-act="profile"><span class="avatar">'+esc(initials(me.name))+'</span><span><strong>'+esc(me.name)+'</strong><small>'+esc(me.role)+' account</small></span><span class="end">'+ic('down')+'</span></button></div></aside><div class="bodycol"><header class="top"><div class="hline"><button class="iconbtn menubtn" aria-label="Open navigation" data-act="drawer">'+ic('menu')+'</button><span class="mobilebrand brand">'+brand+'</span><div class="crumb">'+ic('panel')+' Workspace <span class="slash">/</span><strong>'+esc(page)+'</strong></div></div><div class="actions"><div class="rolewrap"><button class="rolebtn" data-act="roles" aria-expanded="false" aria-controls="role-menu">'+ic('cap')+esc(me.role)+' view '+ic('down')+'</button><div class="pop" id="role-menu" hidden>'+roles.map(r=>'<button data-role="'+r+'">'+r+' view '+(me.role===r?ic('check'):'')+'</button>').join('')+'</div></div><button class="iconbtn" aria-label="Booking notifications" data-act="notices">'+ic('bell')+(visibleBookings().some(b=>state(b)==='Pending')?'<span class="notice-dot"></span>':'')+'</button></div></header><main class="page" id="main"></main></div></div>';
 paintPage();document.title=titleFor()+' | LabEase';
}
function paintPage(){
 const main=$('#main');if(!main)return;
 if(page==='Overview'){main.innerHTML=home();drawLab()}
 else if(page===myBookingPage)main.innerHTML=myBooking();
 else if(page===labManagementPage&&role()==='Admin')main.innerHTML=labManagement();
 else if(page===equipmentManagementPage&&role()==='Admin')main.innerHTML=equipmentManagement();
 else if(['Booking requests','Booking history'].includes(page))main.innerHTML=bookingsPage();
 else if(['Laboratories','Equipment','Availability','Lab schedule'].includes(page))main.innerHTML=catalogPage();
 else if(page==='Accounts')main.innerHTML=accountsPage();
 else if(page==='Usage reports')main.innerHTML=reportsPage();
 else if(page==='Booking rules')main.innerHTML=rulesPage();
}
function head(title,sub,btn=''){return '<div class="pagehead"><div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div>'+btn+'</div>'}
function bookingTable(list,compact=false){
 if(!list.length)return '<div class="empty">No bookings match this view.</div>';
 return '<div class="table-scroll"><table class="'+(compact?'dashboard-table':'')+'"><thead><tr><th>Resource</th><th>Date &amp; time</th>'+(role()==='Admin'&&!compact?'<th>Requested by</th>':'')+'<th>Status</th></tr></thead><tbody>'+list.map(b=>{const r=res(b.items[0].rid);return '<tr><td><button class="namecell" data-booking="'+esc(b.id)+'">'+tile(r)+'<span><strong>'+esc(labelFor(b))+'</strong><small>'+esc(b.purpose)+'</small></span></button></td><td class="table-date"><strong>'+fmt(b.date)+'</strong><small>'+timeRange(b)+'</small></td>'+(role()==='Admin'&&!compact?'<td>'+esc(who(b.owner)?.name)+'</td>':'')+'<td>'+pill(state(b))+'</td></tr>'}).join('')+'</tbody></table></div>';
}
const options=(arr,value)=>arr.map(x=>{const [v,t]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(v)+'" '+(v==value?'selected':'')+'>'+esc(t)+'</option>'}).join('');
function bookingsPage(){
 const req=page==='Booking requests',hist=page==='Booking history';
 const tabs=req?['Pending','Approved','Rejected','All']:['Upcoming','All','Pending','Approved','Rejected','Completed','Cancelled'];
 const selected=filters.tab||(req?'Pending':hist?'All':'Upcoming');
 const all=visibleBookings().filter(b=>selected==='Upcoming'?upcoming(b):selected==='All'||state(b)===selected).sort(order);
 if(!['Upcoming','Pending'].includes(selected))all.reverse();
 return head(page,req?'Open a request to review its resources and time slot.':hist?'Review reservations across student and teacher accounts.':'Select a reservation to see its details and manage it.',role()==='Admin'?'':newBtn())+'<div class="tabs">'+tabs.map(t=>'<button data-tab="'+t+'" class="'+(selected===t?'selected':'')+'">'+t+'</button>').join('')+'</div><section class="card">'+bookingTable(all)+'</section>';
}
