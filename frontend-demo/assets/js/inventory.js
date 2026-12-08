const inventoryStatuses=['Bookable','Maintenance'];
const inventoryStatus=resource=>resource.maintenance?'Maintenance':'Bookable';
const isEquipmentInventory=()=>page===equipmentManagementPage;
const inventoryResources=()=>activeRes().filter(resource=>resource.type===(isEquipmentInventory()?'Equipment':'Lab'));

function inventoryMetric(label,count,icon,tone,selection){
 const content=`<span class="inventory-summary-icon">${tileFor(icon,tone)}</span><strong>${count}</strong><span>${label}</span>`;
 if(selection===undefined)return `<div class="inventory-summary-card">${content}</div>`;
 const pressed=(filters.inventoryStatus||'')===selection;
 return `<button class="inventory-summary-card" data-inventory-status="${selection}" aria-pressed="${pressed}">${content}</button>`;
}

function inventoryPage(resources,metrics,description){
 const equipment=isEquipmentInventory(),slot=filters.inventorySlot;
 const heading=head(
  page,
  description,
  `<button class="primary" data-act="add-resource">${ic('plus')}Add ${equipment?'equipment':'lab'}</button>`
 );
 const slotLabel=slot?`<p class="inventory-slot">${ic('clock')} Availability for ${fmt(slot.date,{weekday:'short',month:'short',day:'numeric'})} · ${hr(slot.hour)}–${hr(slot.hour+1)}</p>`:'';
 return `${heading}
 <div class="inventory-summary" aria-label="Inventory summary">${metrics.join('')}</div>
 <section class="card inventory-panel" aria-labelledby="inventory-title">
  <div class="inventory-heading">
   <div><h2 id="inventory-title">${equipment?'Equipment inventory':'Lab inventory'}</h2>${slotLabel}</div>
   <div class="inventory-filters">
    <label class="field"><span class="visually-hidden">Search ${equipment?'equipment':'labs'}</span><span class="inventory-search">
     ${ic('search')}<input id="inventory-search" type="search" placeholder="Search by name or room" value="${esc(filters.q)}">
    </span></label>
    <label class="field"><span class="visually-hidden">Booking access status</span>
     <select id="inventory-status">${options([['','All statuses'],...inventoryStatuses],filters.inventoryStatus||'')}</select>
    </label>
   </div>
  </div>
  <div id="inventory-results">${inventoryResults(resources)}</div>
 </section>`;
}

function inventoryResults(resources=inventoryResources()){
 const equipment=isEquipmentInventory();
 const query=(filters.q||'').trim().toLowerCase(),selection=filters.inventoryStatus||'';
 const list=resources.filter(r=>
  (!selection||inventoryStatus(r)===selection)&&[r.name,r.room,r.description].some(value=>String(value??'').toLowerCase().includes(query))
 );
 const entity=equipment?(resources.length===1?'equipment type':'equipment types'):(resources.length===1?'lab':'labs');
 const footer=`<p class="inventory-count" role="status">${list.length} of ${resources.length} ${entity}</p>`;
 if(!list.length){
  const text=resources.length?(equipment?'No equipment matches these filters.':'No labs match these filters.'):(equipment?'Add equipment to start accepting bookings.':'Add your first lab to start accepting bookings.');
  const action=resources.length?'<button class="secondary" data-act="clear-inventory-filters">Clear filters</button>':'';
  return `<div class="inventory-empty">${tileFor(equipment?'box':'lab','sage')}<p>${text}</p>${action}</div>${footer}`;
 }
 const scheduled=db.bookings.filter(upcoming).sort(order);
 return `<table class="inventory-table" role="table">
  <thead role="rowgroup"><tr role="row">
   <th scope="col" role="columnheader">${equipment?'Equipment':'Lab name'}</th><th scope="col" role="columnheader">Room</th>
   <th scope="col" role="columnheader">${equipment?'Stock':'Capacity'}</th><th scope="col" role="columnheader">Status</th>
   <th scope="col" role="columnheader">Upcoming bookings</th><th scope="col" role="columnheader"><span class="visually-hidden">Actions</span></th>
  </tr></thead>
  <tbody role="rowgroup">${list.map(resource=>inventoryRow(resource,scheduled,filters.inventorySlot)).join('')}</tbody>
 </table>${footer}`;
}

function inventoryRow(resource,scheduled,slot){
 const id=esc(resource.id),name=esc(resource.name),equipment=resource.type==='Equipment';
 const bookings=scheduled.filter(b=>b.items.some(item=>item.rid===resource.id));
 const next=bookings[0];
 return `<tr role="row">
  <td class="inventory-name" role="cell"><span class="namecell">${tile(resource)}<span>
   <strong>${name}</strong>${resource.description?'<small>'+esc(resource.description)+'</small>':''}
  </span></span></td>
  <td class="inventory-room" role="cell"><span class="visually-hidden">Room </span>${esc(resource.room)}</td>
  <td class="inventory-capacity" role="cell">${equipment?equipmentStock(resource,slot):resource.capacity+' seats'}</td>
  <td class="inventory-state" role="cell">${pill(inventoryStatus(resource))}</td>
  <td class="inventory-bookings" role="cell">${next
   ?`<button class="textbtn" data-schedule="${id}" data-date="${next.date}" aria-label="${bookings.length} upcoming reservations for ${name}, view schedule">${bookings.length} ${ic('chev')}</button>`
   :'<span class="muted">0</span>'}</td>
  <td class="inventory-actions" role="cell"><button class="secondary" data-schedule="${id}" ${equipment?'data-date="'+slot.date+'"':''} aria-label="Schedule for ${name}">${ic('cal')}</button>
   <button class="secondary" data-editres="${id}" aria-label="Edit ${name}">${ic('edit')}Edit</button></td>
 </tr>`;
}

function refreshInventoryResults(){
 $('#inventory-results').innerHTML=inventoryResults();
 const current=filters.inventoryStatus||'';
 for(const button of document.querySelectorAll('[data-inventory-status]')){
  button.setAttribute('aria-pressed',String(button.dataset.inventoryStatus===current));
 }
}

function setInventoryStatus(value){
 filters.inventoryStatus=value;
 $('#inventory-status').value=value;
 refreshInventoryResults();
}

function clearInventoryFilters(){
 filters.q='';
 const input=$('#inventory-search');
 input.value='';
 setInventoryStatus('');
 input.focus();
}
