function adminDashboard(context){
 const hero=dashboardHero(
  'Review booking requests and manage campus resources.',
  goBtn('Review requests','Booking requests','primary'),
  goBtn('Manage labs',labManagementPage,'secondary')
 );
 const stats=dashboardMetrics(context,'Availability','Active reservations','Booking history','Booking requests');
 const requests=dashboardBookingPanel('Requests to review','Student and teacher requests','Booking requests',context.pending);
 const shortcuts=dashboardShortcuts('Administration',[
  ['Accounts','users','sage','Manage student and teacher access'],
  ['Usage reports','chart','blue','Review lab hours and equipment usage']
 ]);
 return `${hero}${stats}
  <div class="grid-main">${requests}${dashboardAvailability(context,'Availability')}</div>
  ${shortcuts}`;
}
