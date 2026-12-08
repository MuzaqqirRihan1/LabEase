function signOut(){authRole=role();signup=false;setSession('signed-out');nav('Overview')}
function switchDemo(r){
 if(!roles.includes(r))return;
 db=readData();const u=who('demo'+r);
 if(!u?.active){toast('The sample '+r.toLowerCase()+' account is disabled.');return}
 setSession(u.id);authRole=r;nav('Overview');
}
function help(){
 modal('Help center','<div class="helptext"><p><strong>Make a reservation</strong><br>Choose New booking, select a resource, date and free start time, then send your request. Pending requests hold the selected resources.</p><p><strong>Follow a request</strong><br>Open MyBooking to track a decision or cancel before the start time. Teachers can also edit their reservations.</p><p><strong>Try the approval process</strong><br>Use the view selector at the top to enter the admin demo. Open Booking requests and select the resource name to approve or reject a request.</p><p><strong>Sign in or register</strong><br>Open your profile and choose Log out to reach the login screen. Sample accounts use the Explore demo button. Your data is saved in this browser.</p></div>');
}
function profile(){
 const u=person();modal('Your account','<div class="stack"><div class="hline"><span class="avatar">'+esc(initials(u.name))+'</span><div><strong>'+esc(u.name)+'</strong><br><small>'+esc(u.role)+' account</small></div></div><p>'+esc(u.email||u.studentId)+'</p>'+(u.demo?'<div class="note">You are using a sample account. Log out to sign in or register as a student.</div>':'')+'<div class="formactions"><button class="secondary" data-act="logout">'+ic('logout')+'Log out</button></div></div>');
}
function notices(){
 const list=visibleBookings().slice().sort((a,b)=>order(b,a)).slice(0,6);
 modal('Booking notifications',list.length?list.map(b=>'<button class="avrow" data-booking="'+esc(b.id)+'"><span class="namecell">'+tile(res(b.items[0].rid))+'<span><strong>'+esc(labelFor(b))+'</strong><small>'+fmt(b.date)+' · '+timeRange(b)+'</small></span></span>'+pill(state(b))+'</button>').join(''):'<p class="muted">No booking updates yet.</p>');
}
function handleAction(a,t){
 switch(a){
  case 'close':closeModal();break;
  case 'drawer':drawer=!drawer;render();break;
  case 'roles':{const m=$('#role-menu');m.hidden=!m.hidden;t.setAttribute('aria-expanded',String(!m.hidden));break}
  case 'new':startBooking();break;
  case 'help':help();break;
  case 'profile':profile();break;
  case 'notices':notices();break;
  case 'logout':signOut();break;
  case 'add-resource':editResource();break;
  case 'clear-inventory-filters':clearInventoryFilters();break;
  case 'add-user':accountForm();break;
  case 'showpass':{const input=t.parentElement.querySelector('input');input.type=input.type==='password'?'text':'password';t.textContent=input.type==='password'?'Show':'Hide';break}
  case 'toggle-signup':
   signup=!signup;
   if(signup)authRole='Student';
   if(typeof startProject==='function')nav(signup?'Register':'Log in');
   else renderAuth();
   break;
  case 'demo':switchDemo(authRole);break;
  case 'forgot':modal('Password help','<div class="stack"><p>Your workspace administrator can set a new password in <strong>Accounts → Manage</strong>.</p><p class="note">For a sample account, return to login and select Explore demo.</p><button class="secondary" data-act="close">Return to login</button></div>');break;
 }
}
function closeRoleMenu(){const m=$('#role-menu');if(m&&!m.hidden){m.hidden=true;document.querySelector('[data-act="roles"]').setAttribute('aria-expanded','false')}}
document.addEventListener('click',e=>{
 const t=e.target.closest('button');if(!e.target.closest('.rolewrap'))closeRoleMenu();
 if(!t||t.disabled)return;const d=t.dataset;
 if(d.act){handleAction(d.act,t);return}
 if(d.go){
  const v=d.filter||'';
  if(d.go===myBookingPage&&v==='Pending')nav(myBookingPage,{tab:'All',status:'Pending'});
  else nav(d.go,['Lab','Equipment'].includes(v)?{type:v,only:true}:v?{tab:v}:{});
  return;
 }
 if(d.role){switchDemo(d.role);return}
 if(d.tab){filters.tab=d.tab;paintPage();return}
 if(d.bookingView){setReservationView(t);return}
 if(t.hasAttribute('data-inventory-status')){setInventoryStatus(d.inventoryStatus);return}
 if(t.hasAttribute('data-booking-clear')){clearReservationFilters();return}
 if(d.booking){bookingDetail(d.booking);return}
 if(d.schedule){schedule(d.schedule,d.date);return}
 if(d.reserve){startBooking(d.reserve,'',d.date);return}
 if(d.editbooking){startBooking('',d.editbooking);return}
 if(d.slot){bookingDraft.start=Number(d.slot);refreshSlots();return}
 if(d.decision){decision(d.id,d.decision);return}
 if(d.cancel){cancelBooking(d.cancel);return}
 if(d.confirmcancel){cancelBooking(d.confirmcancel,true);return}
 if(d.editres){editResource(d.editres);return}
 if(d.remove){removeResource(d.remove);return}
 if(d.confirmremove){removeResource(d.confirmremove,true);return}
 if(d.account){accountForm(d.account);return}
 if(d.authrole){authRole=d.authrole;renderAuth();return}
});
document.addEventListener('input',e=>{
 if(e.target.id==='catalog-search'){filters.q=e.target.value;$('#catalog-results').innerHTML=catalogResults()}
 if(e.target.id==='booking-search'){filters.q=e.target.value;refreshReservationResults()}
 if(e.target.id==='inventory-search'){filters.q=e.target.value;refreshInventoryResults()}
 if(e.target.matches('[data-qty]'))refreshSlots();
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='booking-status'){filters.status=t.value;refreshReservationResults();return}
 if(t.id==='inventory-status'){setInventoryStatus(t.value);return}
 if(t.dataset.f){filters[t.dataset.f]=t.type==='checkbox'?t.checked:t.value;paintPage();return}
 if(t.id==='schedule-date'){if(t.value)schedule(t.dataset.rid,t.value);return}
 if(t.closest('#booking-form')){
  if(t.name==='mode'){readDraft();bookingDraft.mode=t.value;bookingForm();return}
  if(t.name==='pick'){const q=$('#booking-form').querySelector('[data-qty="'+t.value+'"]');q.disabled=!t.checked}
  refreshSlots();
 }
});
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,btn=e.submitter;if(btn)btn.disabled=true;
 try{
  if(f.id==='booking-form'){submitBooking();return}
  if(f.id==='resource-form'){saveResource(f);return}
  if(f.id==='account-form'||f.id==='signup-form'){await saveAccount(f,f.id==='signup-form');return}
  if(f.id==='login-form'){await login(f);return}
  db=readData();if(role()!=='Admin')return;
  if(f.id==='reject-form'){
   const b=db.bookings.find(b=>b.id===f.dataset.id&&b.status==='Pending');if(!b)return toast('This request has already been reviewed.');
   b.status='Rejected';b.reason=f.elements.reason.value.trim();save();render();bookingDetail(b.id);toast('Booking rejected.');
  }
  if(f.id==='rules-form'){const h=Number(f.elements.hours.value);if(!Number.isInteger(h)||h<1||h>10)return fail('Choose a duration between 1 and 10 hours.');db.rules.maxHours=h;save();render();toast('Booking rules updated.')}
 }catch(error){console.error(error);fail('Your changes could not be saved. Check that browser storage is enabled and try again.')}
 finally{if(btn)btn.disabled=false}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeRoleMenu();if(drawer){drawer=false;render()}}});
window.addEventListener('storage',e=>{if(e.key===storageKey){db=readData();if(!person())closeModal();render();if($('#booking-form'))refreshSlots()}});
if(typeof startProject==='function')startProject();
else{
 window.addEventListener('hashchange',()=>nav(pageFromLocation()));
 page=pageFromLocation();
 render();
}
