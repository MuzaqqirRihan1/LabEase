const field=(label,html)=>'<label class="field"><span>'+esc(label)+'</span>'+html+'</label>';
const errbox='<div class="formerror" role="alert" id="formerror"></div>';
function fail(msg){const e=$('#formerror');if(e){e.textContent=msg;e.scrollIntoView({block:'nearest'})}else toast(msg);return false}
function availState(r,date,hour){const count=free(r,date,hour);return r.maintenance?'Maintenance':count===0?'Booked':count<cap(r)?'Limited':'Available'}
function catState(){
 const s=nextSlot();return {date:filters.date||s.date,hour:Number(filters.hour??s.hour),type:filters.type||'All',q:filters.q||'',only:!!filters.only};
}
function catalogPage(){
 const {date,hour,type,q,only}=catState(),av=['Availability','Lab schedule'].includes(page),admin=role()==='Admin';
 const desc=av?'Choose a date and start time to check a one-hour slot.':page==='Equipment'?'Find equipment, check quantities and reserve what you need.':'Explore campus labs, their facilities and schedules.';
 const add=admin&&!av?'<button class="primary" data-act="add-resource">'+ic('plus')+'Add '+(page==='Equipment'?'equipment':'lab')+'</button>':'';
 const bar='<div class="filterbox">'+field('Search','<input id="catalog-search" type="search" placeholder="Search '+(av?'resources':page.toLowerCase())+'" value="'+esc(q)+'">')+(av?field('Resource type','<select data-f="type">'+options(['All','Lab','Equipment'],type)+'</select>'):'')+field('Date','<input data-f="date" type="date" value="'+esc(date)+'" required>')+field('Start time','<select data-f="hour">'+options(Array.from({length:10},(_,i)=>[i+8,hr(i+8)]),hour)+'</select>')+'<label class="inlinecheck"><input data-f="only" type="checkbox" '+(only?'checked':'')+'>Available only</label></div>';
 return head(page,desc,add)+bar+'<div id="catalog-results">'+catalogResults()+'</div>';
}
function catalogResults(){
 const {date,hour,type,q,only}=catState(),av=['Availability','Lab schedule'].includes(page),admin=role()==='Admin';
 const entries=activeRes().filter(r=>(av?type==='All'||type===r.type:r.type===(page==='Equipment'?'Equipment':'Lab'))&&[r.name,r.room,r.description].join(' ').toLowerCase().includes(q.trim().toLowerCase())&&(!only||free(r,date,hour)>0));
 if(!entries.length)return '<div class="card empty">No resources match these filters.</div>';
 return '<div class="catalog">'+entries.map(r=>'<article class="resource"><div class="hline">'+tile(r)+pill(availState(r,date,hour))+'</div><h3>'+esc(r.name)+'</h3><div class="resmeta">Room '+esc(r.room)+' · '+(r.type==='Lab'?r.capacity+' seats':free(r,date,hour)+' of '+r.capacity+' units free')+'</div><p>'+esc(r.description)+'</p><div class="resourcefooter"><button class="textbtn" data-schedule="'+r.id+'">Schedule '+ic('chev')+'</button>'+(admin?'<button class="softbtn" data-editres="'+r.id+'">Manage</button>':'<button class="softbtn" data-reserve="'+r.id+'" '+(r.maintenance?'disabled':'')+'>Reserve</button>')+'</div></article>').join('')+'</div>';
}
let scheduleDate='';
function schedule(id,date){
 const r=res(id);scheduleDate=date||catState().date;
 const renderSchedule=()=>{
  const entries=db.bookings.filter(b=>b.date===scheduleDate&&b.items.some(i=>i.rid===id)&&['Approved','Pending','Completed'].includes(state(b))).sort(order);
  const timeline=Array.from({length:10},(_,i)=>{const h=i+8,count=free(r,scheduleDate,h);return '<div class="audit-line"><strong>'+hr(h)+'–'+hr(h+1)+'</strong><span class="hline">'+(r.type==='Equipment'?'<small>'+count+' free</small>':'')+pill(availState(r,scheduleDate,h))+'</span></div>'}).join('');
  return '<div class="stack"><div class="hline">'+tile(r)+'<div><strong>'+esc(r.name)+'</strong><br><small>Room '+esc(r.room)+'</small></div></div>'+field('Schedule date','<input type="date" id="schedule-date" data-rid="'+id+'" required value="'+esc(scheduleDate)+'">')+'<div>'+timeline+'</div>'+(entries.length?'<div><div class="panel-title">Reservations</div>'+entries.map(b=>'<div class="audit-line"><span>'+timeRange(b)+'</span><small>'+((b.owner===session||role()==='Admin')?esc(b.purpose):'Reserved')+'</small>'+pill(state(b))+'</div>').join('')+'</div>':'')+(role()!=='Admin'&&!r.maintenance?'<button class="primary" data-reserve="'+id+'" data-date="'+esc(scheduleDate)+'">Reserve '+esc(r.name)+'</button>':'')+'</div>';
 };modal('Daily schedule',renderSchedule());
}
function bookingDetail(id){
 const b=db.bookings.find(b=>b.id===id);if(!b||!(role()==='Admin'||b.owner===session))return;
 const admin=role()==='Admin',manageable=b.owner===session&&holds(b)&&future(b);
 const detail=(label,v)=>'<div><small>'+esc(label)+'</small><strong>'+esc(v)+'</strong></div>';
 const controls=(admin&&state(b)==='Pending'?'<button class="secondary danger" data-decision="Rejected" data-id="'+b.id+'">Reject</button><button class="primary" data-decision="Approved" data-id="'+b.id+'">'+ic('check')+'Approve</button>':'')+(manageable?'<button class="secondary danger" data-cancel="'+b.id+'">Cancel booking</button>'+(role()==='Teacher'?'<button class="primary" data-editbooking="'+b.id+'">Edit booking</button>':''):'');
 modal('Booking details','<div class="stack"><div class="hline">'+pill(state(b))+'<small>'+esc(b.id)+'</small></div><h2>'+esc(b.purpose)+'</h2><div class="detailgrid">'+detail('Date',fmt(b.date,{month:'long',day:'numeric',year:'numeric'}))+detail('Time',timeRange(b))+detail('Requested by',who(b.owner).name)+detail('Duration',b.hours+' hour'+(b.hours===1?'':'s'))+'</div><div><div class="panel-title">Reserved resources</div>'+b.items.map(i=>{const r=res(i.rid);return '<div class="audit-line"><span class="hline">'+tile(r)+'<span><strong>'+esc(r.name)+'</strong><small>Room '+esc(r.room)+'</small></span></span><span>× '+i.qty+'</span></div>'}).join('')+'</div>'+(b.reason?'<p class="note">'+esc(b.reason)+'</p>':'')+(controls?'<div class="formactions">'+controls+'</div>':'')+'</div>');
}
function startBooking(rid='',editId='',date=''){
 if(!person()||role()==='Admin')return;
 const b=editId&&own().find(b=>b.id===editId&&holds(b)&&future(b));
 if(editId&&(!b||role()!=='Teacher'))return;
 const r=rid&&res(rid),s=nextSlot(),v=catState(),useCatalog=['Availability','Lab schedule','Equipment','Laboratories'].includes(page);
 bookingDraft=b?{...b,items:b.items.map(i=>({...i}))}:{id:'',purpose:'',date:date||(useCatalog?v.date:s.date),hours:1,start:useCatalog?v.hour:s.hour,items:rid?[{rid,qty:1}]:[]};
 if(bookingDraft.date<day())bookingDraft.date=day();
 const first=b?res(b.items[0].rid):r;
 bookingDraft.mode=role()==='Teacher'?'Combined':first?.type||'Lab';
 bookingDraft.lab=bookingDraft.items.find(i=>res(i.rid).type==='Lab')?.rid||'';
 if(bookingDraft.mode==='Lab'&&!bookingDraft.lab)bookingDraft.lab=activeRes().find(r=>r.type==='Lab'&&!r.maintenance)?.id||'';
 bookingDraft.equipment=bookingDraft.items.filter(i=>res(i.rid).type==='Equipment');
 bookingForm();
}
function bookingForm(){
 const d=bookingDraft,isTeacher=role()==='Teacher',labs=activeRes().filter(r=>r.type==='Lab'&&!r.maintenance),eq=activeRes().filter(r=>r.type==='Equipment'&&!r.maintenance);
 const labHtml=field(isTeacher?'Lab (optional)':'Lab','<select name="lab" '+(isTeacher?'':'required')+'>'+options([['',isTeacher?'No lab needed':'Select a lab'],...labs.map(r=>[r.id,r.name+' · '+r.room])],d.lab)+'</select>');
 const equipmentHtml=isTeacher?'<fieldset><legend>Equipment quantities</legend>'+eq.map(r=>{const i=d.equipment.find(i=>i.rid===r.id);return '<div class="equipline"><input type="checkbox" name="pick" aria-label="Include '+esc(r.name)+'" value="'+r.id+'" '+(i?'checked':'')+'><span>'+esc(r.name)+'</span><input type="number" data-qty="'+r.id+'" aria-label="'+esc(r.name)+' quantity" min="1" max="'+r.capacity+'" value="'+(i?.qty||1)+'" '+(i?'':'disabled')+' required></div>'}).join('')+'</fieldset>':field('Equipment','<select name="equipment" required>'+options([['','Select equipment'],...eq.map(r=>[r.id,r.name])],d.equipment[0]?.rid||'')+'</select>');
 const mode=isTeacher?'':field('Resource type','<select name="mode">'+options(['Lab','Equipment'],d.mode)+'</select>');
 const body='<form id="booking-form" class="stack">'+mode+(isTeacher||d.mode==='Lab'?labHtml:'')+(isTeacher||d.mode==='Equipment'?equipmentHtml:'')+field('Purpose','<input name="purpose" maxlength="100" value="'+esc(d.purpose)+'" placeholder="'+(isTeacher?'e.g. Embedded systems workshop':'e.g. Programming assignment')+'" required>')+'<div class="formgrid">'+field('Date','<input type="date" name="date" min="'+day()+'" value="'+esc(d.date)+'" required>')+field('Duration','<select name="hours">'+options(Array.from({length:db.rules.maxHours},(_,i)=>[i+1,(i+1)+' hour'+(i?'s':'')]),d.hours)+'</select>')+'</div><fieldset><legend>Free start times</legend><div id="slot-list"></div></fieldset>'+errbox+'<div class="formactions"><button type="button" class="secondary" data-act="close">Close</button><button class="primary" type="submit">'+(d.id?'Save changes':'Request booking')+ic('arrow')+'</button></div></form>';
 modal(d.id?'Edit reservation':'New booking',body,refreshSlots);
}
function readDraft(){
 const f=$('#booking-form');if(!f)return;
 const d=bookingDraft;
 d.date=f.elements.date.value;d.hours=Number(f.elements.hours.value);d.purpose=f.elements.purpose.value;
 if(f.elements.lab)d.lab=f.elements.lab.value;
 if(role()==='Teacher')d.equipment=[...f.querySelectorAll('[name=pick]:checked')].map(input=>({rid:input.value,qty:Number(f.querySelector('[data-qty="'+input.value+'"]').value)}));
 else if(f.elements.equipment)d.equipment=f.elements.equipment.value?[{rid:f.elements.equipment.value,qty:1}]:[];
 d.items=[...((d.mode==='Lab'||d.mode==='Combined')&&d.lab?[{rid:d.lab,qty:1}]:[]),...(d.mode!=='Lab'?d.equipment:[])];
}
function slotOK(d,h){return d.items.length&&d.date&&Number.isInteger(h)&&h>=8&&h+d.hours<=18&&at(d.date,h)>new Date()&&d.items.every(i=>Number.isInteger(i.qty)&&i.qty>=1&&free(res(i.rid),d.date,h,d.hours,d.id)>=i.qty)}
function refreshSlots(){
 readDraft();const d=bookingDraft;const starts=Array.from({length:11-d.hours},(_,i)=>8+i);
 if(!slotOK(d,d.start))d.start=starts.find(h=>slotOK(d,h))??null;
 $('#slot-list').innerHTML=!d.items.length?'<small>Select a resource to see available times.</small>':'<div class="slots">'+starts.map(h=>'<button type="button" class="slot '+(h===d.start?'selected':'')+'" aria-pressed="'+(h===d.start)+'" data-slot="'+h+'" '+(slotOK(d,h)?'':'disabled')+'>'+hr(h)+'</button>').join('')+'</div>'+(d.start===null?'<small>No free times for this selection. Try another date or quantity.</small>':'');
}
function submitBooking(){
 readDraft();db=readData();const d=bookingDraft;
 if(!person()||role()==='Admin')return fail('Sign in with an active student or teacher account.');
 if(!d.purpose.trim()||!d.items.length)return fail('Enter a purpose and choose at least one resource.');
 if(d.hours>db.rules.maxHours||!slotOK(d,d.start))return fail('This time or quantity is unavailable. Choose another slot.');
 const old=d.id&&own().find(b=>b.id===d.id&&future(b)&&holds(b));
 if(d.id&&(!old||role()!=='Teacher'))return fail('This reservation can no longer be edited.');
 const id=d.id||'LE-'+uid().slice(0,8).toUpperCase(),record={id,owner:session,date:d.date,start:d.start,hours:d.hours,purpose:d.purpose.trim(),items:d.items.map(i=>({...i})),status:'Pending'};
 if(old)Object.assign(old,record);else db.bookings.push(record);save();nav(myBookingPage,{tab:'All',status:'Pending'});bookingDetail(id);toast(old?'Changes submitted for approval.':'Booking submitted for approval.');
}
function decision(id,status){
 db=readData();const b=db.bookings.find(b=>b.id===id);
 if(role()!=='Admin'||!b||b.status!=='Pending')return toast('This request is no longer awaiting review.');
 if(status==='Approved'&&(!future(b)||!who(b.owner)?.active||b.items.some(i=>free(res(i.rid),b.date,b.start,b.hours,b.id)<i.qty)))return toast('Approval requires a future free slot, available resources and an active account.');
 if(status==='Rejected'){modal('Reject booking request','<form id="reject-form" data-id="'+id+'" class="stack">'+field('Reason (optional)','<textarea name="reason" rows="3" maxlength="240" placeholder="Explain your decision to the requester"></textarea>')+'<div class="formactions"><button type="button" class="secondary" data-booking="'+id+'">Back</button><button class="primary">Reject request</button></div></form>');return}
 b.status=status;save();render();bookingDetail(id);toast('Booking approved.');
}
function cancelBooking(id,confirmed=false){
 db=readData();const b=own().find(b=>b.id===id);
 if(!b||!holds(b)||!future(b))return toast('Only your own reservations that have not started can be cancelled.');
 if(!confirmed){modal('Cancel this booking?','<div class="stack"><p>'+esc(labelFor(b))+' on '+fmt(b.date)+' at '+hr(b.start)+' will be released for others to reserve.</p><div class="formactions"><button class="secondary" data-booking="'+id+'">Keep booking</button><button class="primary" data-confirmcancel="'+id+'">Cancel booking</button></div></div>');return}
 b.status='Cancelled';save();render();bookingDetail(id);toast('Booking cancelled.');
}
