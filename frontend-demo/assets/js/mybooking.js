const reservationViews={Upcoming:'Upcoming',History:'History',All:'All bookings'};
const reservationStatuses=['Pending','Approved','Rejected','Completed','Cancelled'];

function reservationView(){
 return Object.hasOwn(reservationViews,filters.tab)?filters.tab:'Upcoming';
}

function nextReservation(list){
 const next=list.find(b=>b.status==='Approved'&&future(b));
 if(!next)return `<section class="booking-next">
  <span class="booking-date booking-date-empty">${ic('cal')}</span>
  <div><h2>No upcoming approved booking</h2><p>Approved reservations will appear here.</p></div>
 </section>`;

 const r=res(next.items[0].rid);
 return `<section class="booking-next">
  <div class="booking-date" aria-hidden="true"><span>${fmt(next.date,{month:'short'})}</span><strong>${asDate(next.date).getDate()}</strong></div>
  <div class="booking-next-copy">
   <p class="booking-kicker">Next approved booking</p>
   <h2>${esc(labelFor(next))}</h2>
   <p class="booking-next-meta">${fmt(next.date,{weekday:'short',month:'short',day:'numeric'})} · ${timeRange(next)} · Room ${esc(r.room)}</p>
   <button class="textbtn" data-booking="${esc(next.id)}">View booking ${ic('arrow')}</button>
  </div>
 </section>`;
}

function reservationMetric(label,count,icon,tone,view,status=''){
 return `<button class="booking-metric" data-booking-view="${view}" data-booking-status="${status}" data-booking-metric>
  ${tileFor(icon,tone)}<strong>${count}</strong><span>${label}</span>
 </button>`;
}

function myBooking(){
 const all=own(),next=all.filter(upcoming).sort(order);
 const heading=head(myBookingPage,'Track and manage your lab and equipment reservations.',newBtn());
 const tabs=Object.entries(reservationViews).map(([view,label])=>
  `<button type="button" data-booking-view="${view}" aria-pressed="${view===reservationView()}">${label}</button>`
 ).join('');
 return `${heading}
 <div class="booking-summary">
  ${nextReservation(next)}
  <div class="booking-metrics">
   ${reservationMetric('Upcoming',next.length,'cal','sage','Upcoming')}
   ${reservationMetric('Pending approval',all.filter(b=>state(b)==='Pending').length,'clock','amber','All','Pending')}
   ${reservationMetric('Booking history',all.length-next.length,'history','blue','History')}
  </div>
 </div>
 <section class="card booking-list" aria-labelledby="reservation-heading">
  <div class="booking-list-head">
   <h2 id="reservation-heading">Reservations</h2>
   <div class="booking-tabs" role="group" aria-label="Reservation views">${tabs}</div>
  </div>
  <div class="booking-filters">
   <label class="field"><span>Search bookings</span><span class="booking-search">${ic('search')}
    <input id="booking-search" type="search" placeholder="Resource, purpose, or booking ID" value="${esc(filters.q)}">
   </span></label>
   ${field('Status','<select id="booking-status">'+options([['','All statuses'],...reservationStatuses],filters.status||'')+'</select>')}
  </div>
  <div id="booking-results">${reservationResults()}</div>
 </section>`;
}

function reservationResults(){
 const view=reservationView(),status=filters.status||'',query=(filters.q||'').trim().toLowerCase();
 const list=own().filter(b=>{
  if(view==='Upcoming'&&!upcoming(b)||view==='History'&&upcoming(b))return false;
  if(status&&state(b)!==status)return false;
  const searchText=[b.id,b.purpose,...b.items.map(i=>res(i.rid).name)].join(' ').toLowerCase();
  return !query||searchText.includes(query);
 }).sort(view==='Upcoming'?order:(a,b)=>order(b,a));

 if(!list.length){
  const filtered=!!(query||status);
  const msg=filtered?'No bookings match your filters.':view==='Upcoming'?'You have no upcoming bookings.':view==='History'?'You have no booking history yet.':'You have no reservations yet.';
  const action=filtered?'<button class="secondary" data-booking-clear>Clear filters</button>':view==='History'?'<button class="secondary" data-booking-view="Upcoming">View upcoming</button>':newBtn();
  return `<div class="booking-empty">${tileFor('book','sage')}<p>${msg}</p>${action}</div><p class="booking-count" role="status">0 reservations</p>`;
 }

 return `<table class="mybooking-table">
  <thead><tr><th scope="col">Resource</th><th scope="col">Date &amp; time</th><th scope="col">Booking ID</th><th scope="col">Status</th><th scope="col"><span class="visually-hidden">Action</span></th></tr></thead>
  <tbody>${list.map(reservationRow).join('')}</tbody>
 </table><p class="booking-count" role="status">${list.length} ${list.length===1?'reservation':'reservations'}</p>`;
}

function reservationRow(b){
 const r=res(b.items[0].rid),name=esc(labelFor(b)),id=esc(b.id);
 return `<tr>
  <td class="booking-resource"><button class="namecell" data-booking="${id}">${tile(r)}<span><strong>${name}</strong><small>${esc(b.purpose)}</small></span></button></td>
  <td class="table-date"><strong>${fmt(b.date,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</strong><small>${timeRange(b)}</small></td>
  <td class="booking-id">${id}</td>
  <td class="booking-state">${pill(state(b))}</td>
  <td class="booking-action"><button class="textbtn" data-booking="${id}" aria-label="Details for ${name}, ${id}">Details ${ic('chev')}</button></td>
 </tr>`;
}

function refreshReservationResults(){
 $('#booking-results').innerHTML=reservationResults();
}

function setReservationView(button){
 filters.tab=button.dataset.bookingView;
 if(button.hasAttribute('data-booking-metric')){
  filters.status=button.dataset.bookingStatus;
  filters.q='';
  $('#booking-status').value=filters.status;
  $('#booking-search').value='';
 }
 for(const tab of document.querySelectorAll('.booking-tabs button')){
  tab.setAttribute('aria-pressed',String(tab.dataset.bookingView===filters.tab));
 }
 refreshReservationResults();
 if(!button.isConnected)document.querySelector('.booking-tabs button[aria-pressed=true]').focus();
}

function clearReservationFilters(){
 filters.q='';filters.status='';
 $('#booking-status').value='';
 const search=$('#booking-search');
 search.value='';
 refreshReservationResults();
 search.focus();
}
