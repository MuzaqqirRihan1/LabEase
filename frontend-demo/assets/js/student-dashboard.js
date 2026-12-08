function studentDashboard(context){
 const {active}=context;
 const approved=active.filter(b=>b.status==='Approved').length;
 const pending=active.filter(b=>b.status==='Pending').length;
 const hero=dashboardHero(
  'Find a lab, reserve equipment and manage your bookings.',
  newBtn(),
  goBtn('Check availability','Availability','secondary')
 );
 const stats=dashboardMetrics(context,'Availability','Upcoming bookings',myBookingPage,myBookingPage);
 const bookings=dashboardBookingPanel('Upcoming bookings',approved+' approved · '+pending+' awaiting approval',myBookingPage,active);
 return `${hero}${stats}
  <div class="grid-main">${bookings}${dashboardAvailability(context,'Availability')}</div>
  ${browseResourceShortcuts(context)}`;
}
