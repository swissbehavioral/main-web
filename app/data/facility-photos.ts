// Photos 01–15 follow the client's SBH guide, with the updated bedroom in slot 07.
// Photos 16–18 are additional views from the earlier SBH collection.
// All widths retain the original composition, including the two upright photos.
const widths = {
  tour: [240, 400, 640, 768, 960, 1280, 1600, 1920],
  bedroom: [240, 400, 640, 768, 960, 1280, 1600],
  section: [400, 640, 768, 960, 1280, 1600],
  portrait: [160, 240, 320, 480, 640, 768],
  supplement: [240, 400, 640, 768, 1000],
};

function photo(path: string, height: number, caption: string, format: keyof typeof widths = "tour") {
  const url = (width: number) => `/images/${path}-${width}.webp`;
  return {
    src: url(768),
    srcSet: widths[format].map(width => `${url(width)} ${width}w`).join(", "),
    width: 768,
    height,
    caption,
  };
}

export type FacilityPhoto = ReturnType<typeof photo>;

export const photos = {
  circle: photo("office/01-group-circle", 432, "An open circle of chairs in the Swiss Behavioral Health group room"),
  entrance: photo("office/02-oldsmar-entrance", 432, "The Swiss Behavioral Health sign above the entrance marked 209 in Oldsmar"),
  admissions: photo("office/03-admissions-chairs", 431, "Two chairs beside a reading lamp in the Oldsmar office"),
  counseling: photo("office/04-individual-counseling", 431, "A green sofa and chairs near the desk in an individual counseling room"),
  group: photo("office/05-group-sessions", 431, "Two rows of chairs facing each other beside a blank flip chart"),
  grounds: photo("lodging/06-lodging-grounds", 431, "A spreading oak frames the gazebo and outdoor table at the Safety Harbor lodging"),
  bedroom: photo("lodging/07-single-bedroom", 432, "A bed with a navy headboard between two lamps at the Safety Harbor lodging", "bedroom"),
  breakfast: photo("lodging/08-breakfast-table", 432, "Kitchen table set for breakfast at the lodging house"),
  recreation: photo("lodging/09-recreation-room", 432, "A red pool table set up for a game in the recreation room"),
  quiet: photo("lodging/10-quiet-chair", 431, "A single armchair beside a small table and a plant"),
  family: photo("support/11-family-conversation", 431, "Outdoor seating arranged around a low table for conversation", "section"),
  community: photo("support/12-outdoor-gathering", 432, "Chairs around a shaded outdoor table overlooking the lawn", "section"),
  peer: photo("support/13-sharing-experience", 431, "Wall quote reading “One day you will tell the story of how you overcame what you went through and it will be someone else’s survival guide.”", "section"),
  help: photo("support/14-starting-today", 1368, "Sign reading “You can’t go back and change the beginning but you can start where you are and change the ending.”", "portrait"),
  path: photo("support/15-path-forward", 1368, "A stone path across the lawn leading to a large oak tree", "portrait"),
  meeting: photo("office/16-meeting-room", 576, "An oval table and chairs in the Oldsmar meeting room", "supplement"),
  consultation: photo("office/17-consultation-room", 576, "A desk, two chairs and a recliner in a consultation room", "supplement"),
  exterior: photo("lodging/18-lodging-exterior", 576, "The Safety Harbor lodging building beneath a large oak tree", "supplement"),
};

export const officePhotos = [photos.entrance, photos.admissions, photos.counseling, photos.group, photos.circle];
// The tour includes a second angle without displacing a photo in the nine-tile gallery.
export const bedroomDetail = photo("lodging/07-bedside-detail", 432, "Side view of the navy headboard, white pillows and bedside lamp", "bedroom");
export const lodgingPhotos = [photos.grounds, photos.bedroom, bedroomDetail, photos.breakfast, photos.recreation, photos.quiet];
