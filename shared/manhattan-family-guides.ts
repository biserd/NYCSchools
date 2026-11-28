import type { ParentGuide } from './parent-guides';

const friends = { label: 'Friends: tuition, fee and aid', href: 'https://www.friendsseminary.org/admissions/tuition-affordability' };
const grace = { label: 'Grace: tuition and admissions', href: 'https://www.gcschool.org/admissions/' };
const british = { label: 'BISNY: tuition and grade equivalents', href: 'https://bis-ny.org/admissions/faqs/' };
const preschool = { label: 'BISNY: preschool schedule and application', href: 'https://bis-ny.org/divisions/preschool-nyc/' };
const bisProfile = '/private-school/british-international-school-of-ny-a0902269';
const preK = { label: 'NYCPS: pre-K seat types and priorities', href: 'https://www.schools.nyc.gov/enrollment/enroll-grade-by-grade/pre-k' };
const mySchools = { label: 'Check pre-K programs in MySchools', href: 'https://www.myschools.nyc/en/schools/pre-k/' };
const manhattan = { label: 'Private schools in Manhattan', href: '/guides/private-schools-manhattan' };
const kipsBay = { label: 'Compare Kips Bay pre-K programs', href: '/guides/kips-bay-pre-k' };

export const MANHATTAN_FAMILY_GUIDES: ParentGuide[] = [{
  slug: 'private-schools-manhattan', kind: 'private', privateScope: { borough: 'Manhattan', elementaryOnly: false, tuition: { column: 1, scope: 'Kindergarten, 2026–27, before aid and fees. See the school sources above.' } },
  reviewedAt: '2026-11-28', title: 'Private Schools in Manhattan: Compare Grades, Tuition & Aid',
  description: 'Find Manhattan private schools by grade and compare campus locations, published 2026–27 tuition, first-year fees and financial aid alongside dated school profiles.',
  answer: 'Start with the campus your child would actually attend, then compare the first-year bill for the same grade. Here are three Manhattan examples with published fees, followed by a searchable directory covering the borough. This is a shortlist, not a ranking.',
  next: { label: 'Browse the Manhattan private-school directory', href: '/private-schools?borough=Manhattan#school-results' },
  verified: {
    layout: 'cards', heading: 'What would kindergarten cost at these three schools?',
    caption: 'Illustrative 2026–27 published prices, checked November 28, 2026. Kindergarten is the common comparison grade; these are not quotes for 2027–28.',
    columns: ['Campus and grades', 'Kindergarten tuition', 'What to budget or ask about'],
    rows: [
      { name: 'Friends Seminary', profile: '/private-school/friends-seminary-00935216', cells: ['K–12; 222 East 16th Street.', '$68,700', 'New students pay a one-time $2,500 fee before aid. Ask how your award applies to that fee and optional after-school care.'], sources: [friends, { label: 'Friends: entry divisions and address', href: 'https://www.friendsseminary.org/admissions/apply' }] },
      { name: 'Grace Church School', profile: '/private-school/grace-church-school-00939152', cells: ['JK–8 at 86 Fourth Avenue; grades 9–12 at 46 Cooper Square.', '$71,570', 'Families applying for aid receive an application fee waiver. Ask for the program fees and net price for your entry grade.'], sources: [grace, { label: 'Grace: campuses by division', href: 'https://www.gcschool.org/about/campus-locations/' }] },
      { name: 'British International School of New York', profile: bisProfile, cells: ['20 Waterside Plaza. Kindergarten is Year 1; Reception means pre-K.', '$66,700', 'The school lists a $2,500 new-student fee and $225 activity fee. Ask how the tuition deposit is credited before adding it to an annual budget.'], sources: [british, preschool] },
    ],
    takeaway: 'Friends and Grace list kindergarten tuition $2,870 apart. Add Friends’ new-student fee and its first-year figure is $71,200 before aid or optional care. Comparing that with Grace’s tuition alone still leaves out Grace’s applicable fees. Ask both schools for the same itemized, after-aid figure.',
  },
  columns: ['Your decision', 'Check first', 'Then ask'],
  comparison: [
    ['Is the commute feasible?', 'Travel to the division your child will attend, not the administrative address.', 'Where does after-school pickup happen?'],
    ['Is this an entry year?', 'Filter the directory by grade to build your list.', 'Does the school accept applications for that grade and year? A listed grade is not an opening.'],
    ['Can we afford it?', 'Separate tuition, required fees and recurring care from one-time charges.', 'Which costs does an aid award cover, and when must the aid application be filed?'],
  ],
  questions: [{ title: 'Why not rank all Manhattan private schools?', text: 'The directory covers different grades, school types and reporting years. There is no common private-school test result here that supports a borough-wide academic ranking. For your final two schools, ask to see examples of work from the same grade and try both morning commutes.' }, { title: 'Is Reception the same as kindergarten?', text: 'Not in the British school example. BISNY calls its pre-K year Reception and its kindergarten year Year 1. Match the child’s entry grade before comparing the two tuition figures.' }],
  sources: [{label: 'NCES: what the private-school directory measures', href:'https://nces.ed.gov/surveys/pss/privateschoolsearch/aboutdata.asp'}, british],
  related: [{label:'Compare NYC private elementary schools', href:'/guides/private-elementary-schools-nyc'}, {label:'Private middle schools and grade 6 entry', href:'/guides/private-middle-schools-nyc'}, {label:'Compare Brooklyn private schools',href:'/guides/private-schools-brooklyn'}, kipsBay],
}, {
  slug: 'kips-bay-pre-k', kind: 'editorial', reviewedAt: '2026-11-28',
  title: 'Pre-K in Kips Bay: Compare Programs, Hours & Cost',
  description: 'Compare three pre-K options in and around Kips Bay by address, pickup time, tuition and application route, with school profiles and official program links.',
  answer: 'For free public pre-K near Kips Bay, start with P.S. 116 and The River School in MySchools. For a private option, BISNY takes applications directly. The biggest practical difference may be who can pick up your child at dismissal, not how close the building looks on a map.',
  next: mySchools,
  verified: {layout:'cards', heading:'Three places to start a pre-K shortlist', caption:'Selected sites around Kips Bay and its Murray Hill edge, not a zoning boundary or a complete list. Schedules checked November 28, 2026; reconfirm for your entry year.',
    columns:['Site and route','Day and pickup','What to confirm'],
    rows:[
      {name:'P.S. 116 Mary Lindley Murray', profile:'/school/02m116-ps-116-mary-lindley-murray', cells:['210 East 33rd Street. District school; look up 02M116 in MySchools.','The school lists 8:20 a.m.–2:40 p.m. for pre-K–5, with staggered dismissal starting at 2:30.','Ask for the pre-K pickup slot and the separate after-school registration and fees.'], sources:[{label:'P.S. 116: the school day',href:'https://www.ps116.org/the-school-day'},{label:'P.S. 116: after-school programs',href:'https://www.ps116.org/services-2'}]},
      {name:'The River School (P.S. 281)', profile:'/school/02m281-the-river-school', cells:['425 East 35th Street. District school; check the school listing 02M281 in MySchools.','Manhattan Youth describes optional pre-K after-school from dismissal to 5:50 p.m.; that is not the end of the free school day.','Confirm the pre-K bell time, after-school fee and space. A separate District 2 pre-K center has also used this address; match the program name and code.'], sources:[{label:'NYCPS: The River School',href:'https://www.schools.nyc.gov/schools/M281'},{label:'Manhattan Youth: River after-school',href:'https://manhattanyouth.org/programs/river-school-ps281'},{label:'District 2 center at this address',href:'https://prekcenteratps281.wixsite.com/nycdoe/about-us'}]},
      {name:'BISNY Early Years (Reception)', profile:bisProfile, cells:['20 Waterside Plaza. Independent school; apply directly for Reception (age four).','Full day 8:15 a.m.–3:20 p.m.; half day ends at 12:30 p.m. The school also lists a late club.','2026–27 full-year pre-K tuition: $51,000 before fees. Confirm the schedule, aid and late-club cost with admissions.'], sources:[preschool,british]},
    ],
    takeaway:'If pickup is at 5 p.m., none of the published core-day times here promises that coverage. Check the after-school provider, fee, days offered and registration separately before ordering your list.',
  },
  columns:['Question','Public pre-K','Private preschool'],
  comparison:[['Where do I apply?','Use the exact program listing in MySchools and rank your choices in your true order of preference.','Follow the school’s own application and aid process.'],['What is included?','A School Day seat covers 6 hours and 20 minutes during the school year. Other seat types have different rules.','Compare hours and the annual fee for the same schedule. Ask about holidays, meals and extended care.'],['Does pre-K guarantee kindergarten?','No. Apply for kindergarten separately and check applicable priorities.','Ask whether continuing students need to reapply and what changes at kindergarten.']],
  questions:[{title:'A ten-minute check before you rank a program',text:'Try the route at dismissal time. At the front desk, ask: “For a four-year-old, which door, what pickup time, and who supervises the gap until I arrive?” A posted closing time is not an offer of an extended-day place.'},{title:'What if MySchools shows two programs at the same address?',text:'Save the program names and codes separately. Confirm which team runs each classroom and which seat type you qualify for before ranking them. A building address alone does not identify the program you are applying to.'}],
  sources:[preK, mySchools, {label:'NYCPS: kindergarten admissions',href:'https://www.schools.nyc.gov/enrollment/enroll-grade-by-grade/kindergarten'}],
  related:[{label:'Fall 2027 3-K and pre-K applications',href:'/guides/nyc-3k-prek-applications-2027'},{label:'Compare NYC pre-K programs',href:'/guides/best-nyc-pre-k-programs-2027'},{label:'District 2 school guide',href:'/district/2'},manhattan],
}];
