function editResource(id){
 if(role()!=='Admin')return;
 const r=id?res(id):null,type=r?.type||([equipmentManagementPage,'Equipment'].includes(page)?'Equipment':'Lab');
 const isLab=type==='Lab',kind=isLab?'lab':'equipment';
 const remove=r?`<button type="button" class="secondary danger" data-remove="${esc(id)}">Remove ${kind}</button>`:'';
 const body=`<form class="stack" id="resource-form" data-id="${esc(id)}" data-type="${type}">
  ${field(type+' name','<input name="name" value="'+esc(r?.name)+'" maxlength="60" required>')}
  <div class="formgrid">
   ${field('Room','<input name="room" maxlength="28" value="'+esc(r?.room)+'" required>')}
   ${field(isLab?'Seat capacity':'Total units','<input name="capacity" type="number" min="1" max="999" value="'+(r?.capacity||1)+'" required>')}
  </div>
  ${field('Description','<textarea name="description" rows="2" maxlength="200">'+esc(r?.description)+'</textarea>')}
  <fieldset class="lab-dialog-access"><legend>Booking access</legend>
   <label class="inlinecheck"><input type="checkbox" name="maintenance" ${r?.maintenance?'checked':''}> Under maintenance</label>
   <small>Block new reservations while keeping existing bookings on the schedule.</small>
  </fieldset>
  ${errbox}<div class="lab-dialog-actions">${remove}<div class="formactions">
   <button type="button" class="secondary" data-act="close">Cancel</button>
   <button class="primary" type="submit">Save ${kind}</button>
  </div></div>
 </form>`;
 modal((r?'Edit ':'Add ')+kind,body);
}
function saveResource(f){
 db=readData();if(role()!=='Admin')return;
 const id=f.dataset.id,type=f.dataset.type,r=id&&res(id),v=f.elements;
 if(id&&(!r||r.archived))return fail('This resource has already been removed.');
 const name=v.name.value.trim(),room=v.room.value.trim(),capacity=Number(v.capacity.value);
 if(!name||!room)return fail('A resource name and room are required.');
 if(activeRes().some(x=>x.id!==id&&x.type===type&&x.name.toLowerCase()===name.toLowerCase()))return fail('A resource with this name already exists.');
 if(r&&type==='Equipment'&&capacity<r.capacity){
  const reservations=db.bookings.filter(b=>upcoming(b)&&b.items.some(i=>i.rid===id));
  for(const b of reservations)for(let h=b.start;h<b.start+b.hours;h++){
   const used=reservations.filter(x=>x.date===b.date&&x.start<=h&&x.start+x.hours>h).reduce((n,x)=>n+x.items.find(i=>i.rid===id).qty,0);
   if(used>capacity)return fail('Existing reservations need '+used+' units at '+hr(h)+' on '+fmt(b.date)+'.');
  }
 }
 const rec={name,room,capacity,description:v.description.value.trim(),maintenance:v.maintenance.checked};
 if(r)Object.assign(r,rec);else db.resources.push({id:uid(),type,icon:type==='Lab'?'lab':'box',tone:type==='Lab'?'sage':'blue',archived:false,...rec});
 save();closeModal();render();toast('Resource saved.');
}
function removeResource(id,confirm=false){
 db=readData();if(role()!=='Admin')return;const r=res(id);if(!r||r.archived)return;
 if(!confirm){const count=db.bookings.filter(b=>upcoming(b)&&b.items.some(i=>i.rid===id)).length;modal('Remove '+r.name+'?','<div class="stack"><p>This removes the resource from the catalog. Existing bookings keep their details.</p>'+(count?'<p class="note">This resource appears in '+count+' active reservation'+(count===1?'':'s')+'.</p>':'')+'<div class="formactions"><button class="secondary" data-act="close">Keep resource</button><button class="primary" data-confirmremove="'+id+'">Remove resource</button></div></div>');return}
 r.archived=true;save();closeModal();render();toast('Resource removed.');
}
function accountsPage(){
 const list=db.users.filter(u=>u.role!=='Admin');
 return head('Accounts','Manage student and teacher access to LabEase.','<button class="primary" data-act="add-user">'+ic('plus')+'Add account</button>')+'<div class="card table-scroll"><table><thead><tr><th>Name</th><th>Sign-in identifier</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>'+list.map(u=>'<tr><td><strong>'+esc(u.name)+'</strong></td><td>'+esc(u.email||u.studentId)+'</td><td>'+u.role+'</td><td>'+pill(u.active?'Active':'Disabled')+'</td><td><button class="textbtn" data-account="'+u.id+'">Manage</button></td></tr>').join('')+'</tbody></table></div>';
}
function accountForm(id=''){
 if(role()!=='Admin')return;const u=id?who(id):null;if(u?.role==='Admin')return;
 modal(u?'Manage account':'Add account','<form class="stack" id="account-form" data-id="'+id+'">'+field('Full name','<input name="name" maxlength="60" required value="'+esc(u?.name)+'">')+field('Role','<select name="role" '+(u?'disabled':'')+'>'+options(['Student','Teacher'],u?.role||'Student')+'</select>')+field('University email','<input type="email" maxlength="120" name="email" value="'+esc(u?.email)+'">')+field('Student ID','<input name="studentId" maxlength="40" value="'+esc(u?.studentId)+'">')+(u?.demo?'':field(u?'New password (optional)':'Password','<input type="password" name="password" minlength="8" maxlength="128" autocomplete="new-password" '+(u?'':'required')+'>'))+'<label class="inlinecheck"><input type="checkbox" name="active" '+(!u||u.active?'checked':'')+'> Account enabled</label>'+errbox+'<div class="formactions"><button class="primary">Save account</button></div></form>');
}
function reportsPage(){
 const weeks=filters.period||'30',start=day(1-Number(weeks));
 const list=db.bookings.filter(b=>b.date>=start&&b.date<=day()),finished=list.filter(b=>state(b)==='Completed');
 const usage=new Map();let labHours=0,unitHours=0;
 for(const b of finished)for(const i of b.items){const n=b.hours*i.qty;usage.set(i.rid,(usage.get(i.rid)||0)+n);if(res(i.rid).type==='Lab')labHours+=n;else unitHours+=n}
 const ranked=[...usage].sort((a,b)=>b[1]-a[1]),max=ranked[0]?.[1]||1;
 const metric=(t,v)=>'<div class="card inner"><small>'+t+'</small><div class="reportnum">'+v+'</div></div>';
 return head('Usage reports','Usage is calculated from completed reservations in the selected period.')+'<div class="filterbox">'+field('Reporting period','<select data-f="period">'+options([['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days']],weeks)+'</select>')+'</div><div class="reportgrid">'+metric('Completed reservations',finished.length)+metric('Lab hours',labHours)+metric('Equipment unit-hours',unitHours)+'</div><div class="grid-main section"><section class="card"><div class="cardhead"><h2>Usage by resource</h2></div><div class="inner">'+(ranked.length?ranked.map(([rid,n])=>'<div><div class="hline" style="justify-content:space-between"><strong>'+esc(res(rid).name)+'</strong><small>'+n+(res(rid).type==='Lab'?' lab hours':' unit-hours')+'</small></div><div class="bar"><span style="width:'+100*n/max+'%"></span></div></div>').join(''):'<p class="muted">No completed reservations in this period.</p>')+'</div></section><section class="card"><div class="cardhead"><h2>Reservation status</h2></div><div class="inner">'+['Pending','Approved','Completed','Rejected','Cancelled'].map(s=>'<div class="audit-line">'+pill(s)+'<strong>'+list.filter(b=>state(b)===s).length+'</strong></div>').join('')+'</div></section></div>';
}
function rulesPage(){
 return head('Booking rules','Set the maximum duration for new and edited reservations.')+'<section class="card inner" style="max-width:560px"><form class="stack" id="rules-form">'+field('Maximum hours per reservation','<input type="number" min="1" max="10" name="hours" value="'+db.rules.maxHours+'" required>')+'<p class="note">Campus booking hours are 08:00–18:00. Existing reservations keep their approved duration.</p>'+errbox+'<div class="formactions"><button class="primary">Save rules</button></div></form></section>';
}
async function digest(password,salt){
 const bytes=new TextEncoder(),key=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes.encode(salt),iterations:210000,hash:'SHA-256'},key,256);
 return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function saveAccount(f,register=false){
 const v=f.elements,id=register?'':f.dataset.id,name=v.name.value.trim(),email=v.email.value.trim().toLowerCase(),studentId=v.studentId.value.trim(),userRole=register?'Student':v.role.value;
 if(!name||(!email&&!studentId)||(userRole==='Teacher'&&!email))return fail('Enter a name and a university email or student ID. Teachers need an email.');
 const password=v.password?.value,salt=password?uid():'',hash=password?await digest(password,salt):'';
 db=readData();if(!register&&role()!=='Admin')return;
 if(db.users.some(u=>u.id!==id&&[email,studentId.toLowerCase()].filter(Boolean).some(key=>[u.email.toLowerCase(),u.studentId.toLowerCase()].includes(key))))return fail('This email or student ID is already in use.');
 const record={name,email,studentId,role:userRole,active:register||v.active.checked,...(hash?{salt,hash}:{})};
 if(id){const u=who(id);if(!u||u.role==='Admin')return;Object.assign(u,record)}
 else{const newId=uid();db.users.push({id:newId,demo:false,...record});if(register)setSession(newId)}
 save();closeModal();nav(register?'Overview':'Accounts');toast(register?'Student account created.':'Account saved.');
}
function renderAuth(){
 document.title=(signup?'Create an account':'Log in')+' | LabEase';
 const roleLabel=r=>r==='Admin'?'Administrator':r;
 const shared=field('Password','<span class="passfield"><input name="password" type="password" autocomplete="'+(signup?'new-password':'current-password')+'" placeholder="Enter your password" '+(signup?'minlength="8" maxlength="128"':'')+' required><button class="textbtn" data-act="showpass" type="button">Show</button></span>');
 $('#app').innerHTML='<div class="auth"><div class="authbar"><button class="textbtn" data-act="demo">'+ic('back')+'Back to home</button><button class="textbtn" data-act="help">Need help?</button></div><main class="authmain"><h1>'+(signup?'Create your account':'Welcome back')+'</h1><p>'+(signup?'Register for a LabEase student workspace.':'Log in to your LabEase workspace.')+'</p><form id="'+(signup?'signup-form':'login-form')+'" class="stack">'+(signup?field('Full name','<input name="name" placeholder="Enter your full name" maxlength="60" required>')+field('University email','<input type="email" name="email" maxlength="120" placeholder="Enter your university email">')+field('Student ID','<input name="studentId" maxlength="40" placeholder="Enter your ID if you prefer to use it">'):'<div class="field"><span>I am a</span><div class="role-tabs">'+roles.map(r=>'<button type="button" data-authrole="'+r+'" class="'+(authRole===r?'selected':'')+'">'+roleLabel(r)+'</button>').join('')+'</div></div>'+field(authRole==='Student'?'University email or student ID':'University email','<input name="identifier" autocomplete="username" placeholder="'+(authRole==='Student'?'Enter your university email or ID':'Enter your university email')+'" required>'))+shared+(signup?'<small>Use at least 8 characters for your password.</small>':'<div class="hline" style="justify-content:space-between"><label class="inlinecheck"><input type="checkbox" name="remember">Remember me</label><button class="textbtn" type="button" data-act="forgot">Forgot password?</button></div>')+errbox+'<button class="primary">'+(signup?'Create account':'Log in')+' '+ic('arrow')+'</button></form><div class="authfoot"><button class="textbtn" data-act="toggle-signup">'+(signup?'Return to login':'Register as a student')+'</button><button class="textbtn" data-act="demo">Explore '+authRole.toLowerCase()+' demo '+ic('arrow')+'</button></div><p style="font-size:12px;text-align:center">Prototype accounts and reservations are stored in this browser.</p></main></div>';
}
async function login(f){
 db=readData();const v=f.elements,identifier=v.identifier.value.trim().toLowerCase();
 const u=db.users.find(u=>u.role===authRole&&u.active&&[u.email.toLowerCase(),u.studentId.toLowerCase()].includes(identifier));
 if(!u||!u.hash||(await digest(v.password.value,u.salt))!==u.hash)return fail('The role, sign-in identifier or password does not match an active account. To try a sample account, use Explore demo.');
 setSession(u.id,v.remember.checked);nav('Overview');
}
