function teacherDashboard(context){
 const hero=dashboardHero(
  'Plan your classes, reserve labs and coordinate equipment.',
  newBtn(),
  goBtn('View lab schedule','Lab schedule','secondary')
 );
 const stats=dashboardMetrics(context,'Lab schedule','Upcoming bookings',myBookingPage,myBookingPage);
 return `${hero}${stats}
  <div class="grid-main">${teachingSchedule(context.active.slice(0,3))}${classResources(context.active)}</div>
  ${browseResourceShortcuts(context)}`;
}

function teachingSchedule(bookings){
 const rows=bookings.map(b=>`<button class="session-row" data-booking="${esc(b.id)}">
  <span class="date-square"><small>${fmt(b.date,{month:'short'})}</small><b>${asDate(b.date).getDate()}</b></span>
  <span class="session-info"><strong>${esc(b.purpose)}</strong><small>${esc(labelFor(b))} · ${timeRange(b)}</small></span>
  ${pill(state(b))}
 </button>`).join('');
 return `<section class="card">
  <div class="cardhead"><h2>Teaching schedule</h2>${goBtn('View all',myBookingPage)}</div>
  <div class="session-list">${rows||'<p class="empty">No upcoming teaching reservations.</p>'}</div>
 </section>`;
}

function classResources(bookings){
 const next=bookings.find(b=>b.items.some(i=>res(i.rid).type==='Equipment'));
 const rows=next?next.items.map(i=>{
  const r=res(i.rid);
  return `<div class="audit-line">
   <span class="namecell">${tile(r)}<span><strong>${esc(r.name)}</strong><small>Room ${esc(r.room)}</small></span></span>
   <strong>× ${i.qty}</strong>
  </div>`;
 }).join(''):'<p class="empty">No equipment reserved for upcoming classes.</p>';
 const date=next?`<small>${esc(next.purpose)} · ${fmt(next.date)}</small>`:'';
 const footer=next?`<div class="cardfoot"><button class="textbtn" data-booking="${esc(next.id)}">View reservation ${ic('arrow')}</button></div>`:'';
 return `<section class="card">
  <div class="cardhead"><div><h2>Class resources</h2>${date}</div>${tileFor('box','amber')}</div>
  <div class="session-list">${rows}</div>${footer}
 </section>`;
}
