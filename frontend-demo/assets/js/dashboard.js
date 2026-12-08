function home(){
 const resources=activeRes(),bookings=visibleBookings();
 const context={
  slot:nextSlot(),
  labs:resources.filter(r=>r.type==='Lab'),
  equipment:resources.filter(r=>r.type==='Equipment'),
  active:bookings.filter(upcoming).sort(order),
  pending:bookings.filter(b=>b.status==='Pending').sort(order)
 };
 const views={Student:studentDashboard,Teacher:teacherDashboard,Admin:adminDashboard};
 return views[role()](context);
}

function dashboardHero(description,primary,secondary){
 const firstName=esc(person().name.split(' ')[0]);
 const date=fmt(day(),{weekday:'long',month:'long',day:'numeric'});
 return `<div class="hero">
  <div class="hero-copy">
   <div class="eyedate">${ic('cal')}${date}</div>
   <h1>Welcome back, ${firstName}</h1>
   <p>${description}</p>
   <div class="ctas">${primary}${secondary}</div>
  </div>
  <div class="art" aria-hidden="true"><canvas></canvas></div>
 </div>`;
}

function dashboardStat(label,value,icon,tone,to,filter){
 return `<button class="stat" data-go="${to}" data-filter="${filter}">
  ${tileFor(icon,tone)}<strong>${value}</strong><span class="label">${label}</span>
 </button>`;
}

function dashboardMetrics(context,availabilityPage,activityLabel,activityPage,requestsPage){
 const {slot,labs,equipment,active,pending}=context;
 const availableLabs=labs.filter(r=>free(r,slot.date,slot.hour)).length;
 const availableEquipment=equipment.reduce((sum,r)=>sum+free(r,slot.date,slot.hour),0);
 return `<div class="stats">
  ${dashboardStat(activityLabel,active.length,'book','sage',activityPage,'Upcoming')}
  ${dashboardStat('Pending approval',pending.length,'clock','amber',requestsPage,'Pending')}
  ${dashboardStat('Available labs',availableLabs,'lab','blue',availabilityPage,'Lab')}
  ${dashboardStat('Equipment available',availableEquipment,'chip','lilac',availabilityPage,'Equipment')}
 </div>`;
}

function dashboardBookingPanel(title,subtitle,target,bookings){
 return `<section class="card">
  <div class="cardhead"><div><h2>${title}</h2><small>${subtitle}</small></div>${goBtn('View all',target)}</div>
  ${bookingTable(bookings.slice(0,3),true)}
 </section>`;
}

function dashboardAvailability({labs,slot},target){
 const date=fmt(slot.date,{weekday:'short',month:'short',day:'numeric'});
 const rows=labs.slice(0,3).map(r=>`<button class="avrow" data-schedule="${r.id}">
  <span class="namecell">${tile(r)}<span><strong>${esc(r.name)}</strong><small>Room ${esc(r.room)}</small></span></span>
  ${pill(availState(r,slot.date,slot.hour))}
 </button>`).join('');
 return `<section class="card">
  <div class="cardhead"><div><h2>Lab availability</h2><small>${date} · ${hr(slot.hour)}</small></div>${tileFor('door','sage')}</div>
  <div class="avrows">${rows}</div>
  <div class="cardfoot">${goBtn('View full schedule',target)}</div>
 </section>`;
}

function dashboardShortcuts(title,links){
 const buttons=links.map(([name,icon,tone,description])=>`<button class="quick" data-go="${name}">
  ${tileFor(icon,tone)}<span><strong>${name}</strong><small>${description}</small></span>${ic('arrow')}
 </button>`).join('');
 return `<section class="section">
  <div class="section-title"><h2>${title}</h2></div>
  <div class="quickgrid">${buttons}</div>
 </section>`;
}

function browseResourceShortcuts({labs,equipment}){
 return dashboardShortcuts('Browse resources',[
  ['Laboratories','lab','sage',labs.length+' campus labs'],
  ['Equipment','box','amber',equipment.length+' equipment types']
 ]);
}
