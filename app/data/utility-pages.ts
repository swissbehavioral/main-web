import { photos } from "./facility-photos";

export const galleries = {
  office: {
    title: "Oldsmar Facility",
    eyebrow: "The SBH Environment",
    summary: "Explore the spaces for individual and group therapy at our treatment facility in Oldsmar.",
    photos: [
      photos.counseling, photos.admissions, photos.group, photos.help,
      photos.entrance,
      photos.meeting, photos.consultation, photos.circle, photos.peer,
    ],
  },
  lodging: {
    title: "Safety Harbor Lodging",
    eyebrow: "Supportive lodging · Safety Harbor",
    summary: "Supportive lodging is in Safety Harbor, separate from clinical care in Oldsmar. Every lodging unit features a private bathroom.",
    photos: [
      photos.breakfast, photos.bedroom, photos.recreation, photos.path,
      photos.grounds,
      photos.exterior, photos.family, photos.quiet, photos.community,
    ],
    park: {
      title: "Philippe Park",
      description: "Near our Safety Harbor lodging, this 92-acre park has six picnic shelters and plenty of shade. Visitors can share a meal under the trees, watch for wildlife or go fishing.",
      waterfront: "The trees along the shore frame views of Old Tampa Bay. Families will find playgrounds and restrooms, and a public boat ramp provides access to the bay.",
      history: "Philippe Park is the oldest park in Pinellas County. The Tocobaga built the temple mound overlooking the bay, now listed on the National Register of Historic Places.",
    },
  },
} as const;

export const verificationPage = {
  title: "Verify Insurance",
  eyebrow: "Start a coverage review",
  summary: "Let’s look at your options.",
  back: "Insurance & Payment",
  formLabel: "Insurance verification",
} as const;

export const admissionsContactPage = {
  title: "Speak with admissions",
  eyebrow: "Admissions",
  summary: "Ask about substance use treatment, co-occurring mental health concerns, detox coordination or supportive lodging. Choose how you would like to connect with our team.",
  options: {
    call: "Call Admissions",
    chat: "Chat with admissions",
    chatDetail: "Start live chat",
    inquiry: "Send a General Inquiry",
    inquiryDetail: "Tell us how to reach you.",
    verify: "Verify Insurance",
    verifyDetail: "Let’s look at your options.",
  },
  chatNote: "Chat replies depend on staff availability.",
  privacyNote: "Use the dedicated insurance verification form for its requested patient and policy details. Please keep medical records, diagnoses and insurance identifiers out of general inquiries and chat.",
  process: "How admissions works",
} as const;
