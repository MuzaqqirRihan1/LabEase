const projectPages = {
  "index.html": {
    "title": "University Lab & Equipment Booking System",
    "page": "Overview"
  },
  "student-dashboard.html": {
    "title": "Student Dashboard",
    "page": "Overview",
    "role": "Student"
  },
  "teacher-dashboard.html": {
    "title": "Teacher Dashboard",
    "page": "Overview",
    "role": "Teacher"
  },
  "admin-dashboard.html": {
    "title": "Admin Dashboard",
    "page": "Overview",
    "role": "Admin"
  },
  "my-booking.html": {
    "title": "MyBooking",
    "page": "MyBooking",
    "roles": [
      "Student",
      "Teacher"
    ]
  },
  "availability.html": {
    "title": "Availability",
    "page": "Availability"
  },
  "lab-schedule.html": {
    "title": "Lab Schedule",
    "page": "Lab schedule",
    "role": "Teacher"
  },
  "laboratories.html": {
    "title": "Laboratories",
    "page": "Laboratories",
    "roles": [
      "Student",
      "Teacher"
    ]
  },
  "equipment.html": {
    "title": "Equipment",
    "page": "Equipment",
    "roles": [
      "Student",
      "Teacher"
    ]
  },
  "lab-management.html": {
    "title": "Lab Management",
    "page": "Lab Management",
    "role": "Admin"
  },
  "equipment-management.html": {
    "title": "Equipment Management",
    "page": "Equipment Management",
    "role": "Admin"
  },
  "booking-requests.html": {
    "title": "Booking Requests",
    "page": "Booking requests",
    "role": "Admin"
  },
  "booking-history.html": {
    "title": "Booking History",
    "page": "Booking history",
    "role": "Admin"
  },
  "accounts.html": {
    "title": "Accounts",
    "page": "Accounts",
    "role": "Admin"
  },
  "usage-reports.html": {
    "title": "Usage Reports",
    "page": "Usage reports",
    "role": "Admin"
  },
  "booking-rules.html": {
    "title": "Booking Rules",
    "page": "Booking rules",
    "role": "Admin"
  },
  "login.html": {
    "title": "Log In",
    "page": "Log in"
  },
  "register.html": {
    "title": "Register",
    "page": "Register"
  }
};

function projectFileName(){
 return location.pathname.split('/').pop()||'index.html';
}

function currentProjectEntry(){
 const hashEntry=location.protocol==='file:'&&location.hash.startsWith('#/')
  ?location.hash.slice(2)
  :projectFileName();
 return Object.hasOwn(projectPages,hashEntry)?projectPages[hashEntry]:projectPages['index.html'];
}

function updateProjectAddress(destination){
 const target=!person()&&destination!=='Register'?'Log in':destination;
 const filename=target==='Overview'
  ?role().toLowerCase()+'-dashboard.html'
  :Object.keys(projectPages).find(name=>projectPages[name].page===target);
 if(!filename)return;

 const url=new URL(location.href);
 // Navigation stays in the same document for local files, keeping one demo workspace.
 if(url.protocol==='file:')url.hash=projectFileName()===filename?'':'#/'+filename;
 else{
  const next=new URL(filename,url);
  url.pathname=next.pathname;
  url.search='';
  url.hash='';
 }
 if(url.href!==location.href)history.pushState(null,'',url);
}

function showProjectEntry(){
 closeModal();
 drawer=false;
 filters={};
 const entry=currentProjectEntry();
 const allowed=entry.roles||(entry.role?[entry.role]:null);
 const current=person();
 if(allowed&&!allowed.includes(current?.role)){
  const demo=who('demo'+allowed[0]);
  if(!demo?.active){
   page='Overview';
   render();
   toast('The sample '+allowed[0].toLowerCase()+' account is disabled.');
   return;
  }
  setSession(demo.id);
 }
 if(entry.page==='Log in'||entry.page==='Register'){
  signup=entry.page==='Register';
  authRole=signup?'Student':current?.role||authRole;
 }
 page=entry.page;
 render();
}

function startProject(){
 updateAddress=updateProjectAddress;
 window.addEventListener('popstate',showProjectEntry);
 showProjectEntry();
}
