function equipmentManagement(){
 const equipment=inventoryResources();
 const slot=filters.inventorySlot??=nextSlot();
 const maintenance=equipment.filter(item=>item.maintenance).length;
 const total=equipment.reduce((sum,item)=>sum+item.capacity,0);
 const available=equipment.reduce((sum,item)=>sum+free(item,slot.date,slot.hour),0);
 const metrics=[
  inventoryMetric('Equipment types',equipment.length,'box','sage',''),
  inventoryMetric('Total units',total,'chip','lilac'),
  inventoryMetric('Units free at shown time',available,'book','blue'),
  inventoryMetric('Types under maintenance',maintenance,'tools','amber','Maintenance')
 ];
 return inventoryPage(equipment,metrics,'Manage equipment stock, storage locations, and booking access.');
}

function equipmentStock(resource,slot){
 const available=free(resource,slot.date,slot.hour);
 return `<span class="inventory-stock"><strong>${available}</strong><span> of ${resource.capacity} free</span>
  <span class="stock-track" aria-hidden="true"><span style="width:${100*available/resource.capacity}%"></span></span>
 </span>`;
}
