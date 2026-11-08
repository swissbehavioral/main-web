/** Public scope follows the client brief. Application work does not establish service availability. */
export const careStatus = {
  notice: 'Licensing in progress — ask about current services',
  availability: 'Licensing work is in progress. Contact SBH to confirm which services are currently available before arranging care.',
  primary: 'The initial primary mental health offering is focused on adult assessment and individual therapy, with family involvement where appropriate. Contact admissions for current availability.',
  psychiatry: 'Psychiatric assessment and medication management are planned, subject to confirmed provider availability and applicable licensing. These services are not currently advertised as available.',
  levels: 'PHP, IOP and outpatient describe treatment intensity, not the condition being treated. Primary mental health PHP and IOP are not currently advertised as available. Confirm the current scope and availability of each program with admissions.',
  locations: 'Clinical treatment takes place at our Oldsmar office. Supportive lodging is separately located in Safety Harbor and is available to suitable program participants, subject to availability. Lodging is not required for individual outpatient therapy.',
};
export const treatmentAreas = [
 {slug:'substance-use',title:'Substance Use',summary:'Personalized care for alcohol and drug use concerns, with attention to the person, their relationships and everyday life.',sections:[
  ['Care shaped around the individual','Assessment helps the clinical team understand alcohol or drug use concerns and identify an appropriate plan. Individual attention, therapy, wellness and appropriate family involvement remain central to SBH’s approach.'],
  ['The right level of support','Explore PHP, IOP and outpatient levels of care to understand differences in treatment intensity. Availability and suitability are confirmed with admissions; this information is not a promise of admission or a particular schedule.'],
  ['Mental health matters too','Some people experience mental health and substance use concerns together. Our co-occurring conditions pathway explains how both concerns inform assessment and care planning.'],
  ['A setting with room for you',careStatus.locations],
 ]},
 {slug:'primary-mental-health',title:'Primary Mental Health',summary:'A personal starting point for adults seeking help with depression, anxiety, trauma-related concerns, grief and other emotional difficulties.',sections:[
  ['You do not need a substance use diagnosis','You can ask SBH about mental health assessment and individual therapy without a substance use concern. The first conversation is about your needs and whether our care is an appropriate fit.'],
  ['Assessment and individual therapy',careStatus.primary],
  ['Family involvement, where appropriate','Family participation can support understanding, communication and meaningful relationships. Involvement is considered with the individual, where clinically appropriate and with appropriate consent.'],
  ['Planned psychiatric services',careStatus.psychiatry],
  ['Understanding the scope of care','This pathway focuses on assessment and individual outpatient therapy. It does not advertise primary mental health PHP or IOP. Session frequency and any recommended next steps are discussed individually.'],
  ['Where care takes place',careStatus.locations],
 ]},
 {slug:'co-occurring-conditions',title:'Co-Occurring Conditions',summary:'Thoughtful care planning for adults experiencing both mental health and substance use concerns.',sections:[
  ['Looking at the whole picture','Mental health difficulties and substance use concerns can occur together. Assessment considers both, rather than treating either concern as the person’s whole story.'],
  ['A personal plan','Individual therapy, appropriate family involvement and wellness can form part of a care plan according to clinical need and the services available. Psychiatric assessment and medication management remain planned, subject to confirmed availability.'],
  ['Choosing treatment intensity','PHP, IOP and outpatient are different levels of care. Admissions can explain current program scope and help identify an appropriate next step. A co-occurring concern does not automatically mean that a particular level is suitable or available.'],
  ['Connection beyond appointments',careStatus.locations],
 ]},
] as const;
export const support = {
 title:'Support Beyond Treatment',
 summary:'Clinical care connects with everyday life through appropriate education, family resources, community participation and meaningful relationships.',
 collaboration:'SBH is developing a collaboration with Operation Jack’s Village (OJV). The intention is to connect personalized clinical care with suitable nonclinical resources and relationships. Specific adult activities and aftercare arrangements are still being agreed.',
 overlap:'Clinical care and community support can overlap. This is not a score, a fixed sequence or a requirement to leave treatment before connecting with support.',
 boundary:'SBH leads clinical care. OJV does not provide SBH’s clinical treatment. Any introductions depend on suitability, agreed arrangements and appropriate authorization; information is not automatically shared with OJV.',
 stages:[
  {title:'Clinical Care',owner:'Led by SBH',body:'Assessment, therapy and psychiatric services where available. Psychiatric assessment and medication management are planned, subject to confirmed availability.'},
  {title:'Transition & Continuing Support',owner:'Coordinated together',body:'Continuing-care planning, identifying suitable resources and agreed introductions. The collaboration and specific arrangements are being developed.'},
  {title:'Community Connection & Wellbeing',owner:'Nonclinical support',body:'Appropriate education, family resources, activities and relationships through OJV and other community organizations, as suitable arrangements are agreed.'},
 ],
};
