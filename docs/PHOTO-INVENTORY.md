# Swiss Behavioral Health photography

## Main homepage film

The 59-second video supplied on 20 December stays beside the homepage headline on `main`. It follows the two admissions actions on small screens.

- `app/components/founder-film.tsx` shows a 45 KB WebP from the opening frame at the original aspect ratio. The page requests the MP4 after load, when the player is in view and the browser has idle time. A click can start it earlier.
- `public/videos/sbh-welcome.mp4` keeps the full 848 × 478 frame. Screens up to 600 CSS pixels wide receive `sbh-welcome-640.mp4` at 640 × 360. Both have H.264 video, stereo AAC, seek points at most two seconds apart and the MP4 index at the front.
- The silent preview respects reduced motion and data saving. **Play with sound** restarts the narration from the first sentence and switches to inline play, pause, replay and mute controls. The progress line follows playback. The player omits the browser download menu. Public MP4 URLs remain accessible. English captions are part of the original picture. `sbh-welcome.es.vtt` adds timed Spanish subtitles on the Spanish homepage. Recheck timing, the poster and the displayed duration if replacing this film.

## Homepage pillars

The homepage uses the original first-aid kit, lotus and group icons from `app/components/pillar-icon.tsx`. The three descriptions and destinations remain in `home.philosophy.items`. The full recovery section shares the icons and keeps its own longer text.

## December 2026 collection

The 26 December review compared all three rendered sheets of the supplied photo guide with the 15 encoded photographs, including the portrait signs and full room views. Each image shows a place or a conversation relevant to the surrounding text. The homepage gallery opens with the grounds. Visitors can select each of the five images and open either full tour. Staff photos stay with their profiles.

The three sheets in `SBH_Photo_Guide.pdf` determine the sequence below. The 15 originals stay outside the site. Files under `public/images` begin with their guide numbers and end with the encoded width, for example `office/01-group-circle-768.webp`.

| No. | Source file | Placement | Framing and order |
| --- | --- | --- | --- |
| 01 | `Group Room.png` | Homepage programs and Oldsmar tour | Show the entire circle on mobile. Keep the headline outside the photograph. |
| 02 | `SBH-Main Building - Sunset.png` | Directions at `/contact#location-heading` and Oldsmar tour | Show the sign and door number. Also used for link previews. |
| 03 | `IMG_1980.JPG` | Homepage admissions and Oldsmar tour | Two chairs beside the Admissions phone number. |
| 04 | `IMG_2022.JPG` | Oldsmar tour and continuing care | Counseling room with the desk, sofa and chairs. |
| 05 | `IMG_1972.JPG` | `/treatment-experience#clinical`, homepage gallery and Oldsmar tour | Group seating with the flip chart and facing rows accompanies the group topics. |
| 06 | `IMG_2244.JPG` | Homepage gallery and lodging tour | Start both with the oak, gazebo and table in Safety Harbor. |
| 07 | `IMG_2157.JPG` | Homepage gallery and lodging tour | Keep both beds visible. |
| 08 | `Kitchen Table - Home.png` | Homepage gallery and lodging tour | Show the table set for breakfast. |
| 09 | `Recreation Room 2.png` | Homepage gallery and lodging tour | Use the pool table to introduce recreation. |
| 10 | `IMG_2112.JPG` | Safety Harbor lodging tour | Follow the activity scenes in the lodging gallery with this quiet chair. |
| 11 | `IMG_2237.JPG` | `/treatment-experience#family` and `/treatment#families` | Pair the facing seats with guidance on speaking to a loved one. |
| 12 | `Picnic Table 1.png` | Community connections at `/support-beyond-treatment` | The shaded table shows a place to gather. |
| 13 | `IMG_1993.JPG` | Peer support at `/support-beyond-treatment` | Keep the entire quotation visible with the example of sharing an experience. |
| 14 | `IMG_2043.JPG` | Invitation at `/speak-with-admissions` | Show the whole vertical sign beside the invitation to get help. |
| 15 | `IMG_2241.JPG` | Contact at `/contact#general-inquiry` | Keep the path upright beside the contact form. |

## Delivery

- The office and lodging sets have eight widths each, from 240 to 1,920 pixels. Photos 11–13 range from 400 to 1,600 pixels. Portraits 14 and 15 range from 160 to 768 pixels wide, up to 1,368 pixels tall.
- The source set totals 96,354,074 bytes. All 110 encoded files together total 7,773,268 bytes. Each browser chooses from the size options for a given slot. These totals describe the collection on disk.
- The full tours preserve the source aspect ratios. Compact thumbnails use a cropped preview. Orientation is applied before resizing and source metadata is stripped. The poster gets high fetch priority on the homepage. Opening a gallery viewer requests the selected view only.
- The Oldsmar Facility and Safety Harbor Lodging galleries each contain five photos. The lodging page includes an editable note on [Philippe Park](https://pinellas.gov/parks/philippe-park/). The park video and poster have been removed.
- Staff portraits are separate. Kelly Caleb’s uniform and background were digitally edited from her supplied headshot. Confirm the portrait before public release.

## Maintenance

- `app/data/facility-photos.ts` holds filenames, English alternative text, dimensions and order. `app/locales/es.json` holds Spanish equivalents. `app/components/facility-image.tsx` handles responsive selection.
- Clinical care takes place in Oldsmar. The separate lodging is in Safety Harbor. Keep the two galleries separate and keep descriptions in the accessibility text.
- Run `node --test tests/facility-photos.test.mjs` to check encoded dimensions, text and gallery order. Run `node scripts/test-page-layout.mjs` to check placements and CMS editing.
