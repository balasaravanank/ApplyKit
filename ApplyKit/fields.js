export const groups = [
  ['Personal details', 'user', {
    first:'First name', middle:'Middle name', last:'Last name', preferred:'Preferred name',
    email:'Email address', phone:'Phone number', address:'Street address', city:'City',
    state:'State / Province', zip:'ZIP / Postal code', country:'Country', location:'Location (city, region)'
  }],
  ['Online profiles','link',{linkedin:'LinkedIn',github:'GitHub',website:'Personal website',portfolio:'Portfolio'}],
  ['Work experience','work',{title:'Current or latest job title',company:'Company',years:'Years of experience',skills:'Skills',summary:'Professional summary',experience:'Work history'}],
  ['Education','school',{school:'School / University',degree:'Degree',major:'Field of study',grad:'Graduation year',gpa:'GPA',education:'Education history'}],
  ['Application answers','edit',{salary:'Expected salary',notice:'Notice period',start:'Available start date',relocate:'Open to relocation?',authorized:'Authorized to work?',sponsor:'Need visa sponsorship?',cover:'Cover letter'}]
]
export const long = ['skills','summary','experience','education','cover']
export const choices = ['relocate','authorized','sponsor']
export const $ = id => document.getElementById(id)
const paths = {
 check:'M5 12l4 4L20 5',refresh:'M21 10a9 9 0 1 0-2 8 M21 3v7h-7',close:'M5 5l14 14M19 5L5 19',chat:'M4 4h16v13H9l-5 4zM8 9h8M8 13h5',
 user:'M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 link:'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-3 3M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l3-3',
 work:'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2 M8 7V3h8v4M2 12q10 5 20 0M12 13v3',
 school:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7',
 edit:'M4 15L17 2l5 5L9 20l-6 1zM14 5l5 5',
 file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h4',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 upload:'M3 16v5h18v-5M12 16V3M6 9l6-6 6 6',
 spark:'M10 4q1 9 9 9-8 1-9 9-1-8-9-9 8 0 9-9zM19 1v6M16 4h6',
 arrow:'M4 12h16M14 6l6 6-6 6'
}
export function icons(){
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[el.dataset.icon]+'"/></svg>')
}
