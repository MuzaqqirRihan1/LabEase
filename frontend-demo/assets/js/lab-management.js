function labManagement(){
 const labs=inventoryResources();
 const maintenance=labs.filter(lab=>lab.maintenance).length;
 const seats=labs.reduce((sum,lab)=>sum+lab.capacity,0);
 const metrics=[
  inventoryMetric('Total labs',labs.length,'lab','sage',''),
  inventoryMetric('Bookable labs',labs.length-maintenance,'book','blue','Bookable'),
  inventoryMetric('Under maintenance',maintenance,'tools','amber','Maintenance'),
  inventoryMetric('Total seats',seats,'users','lilac')
 ];
 return inventoryPage(labs,metrics,'Manage campus labs, seating capacity, and booking access.');
}
