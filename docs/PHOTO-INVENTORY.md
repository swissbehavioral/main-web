# Swiss Behavioral Health photography

## Main homepage film

The 59-second video supplied on 20 December replaces the three office photos beside the homepage headline on `main`. The `second-amendment` design keeps its photographs. Both sites still have the office gallery.

- `app/components/founder-film.tsx` shows a 45 KB WebP from the opening frame at the original aspect ratio. The page requests the MP4 after load, when the player is in view and the browser has idle time. A click can start it earlier.
- `public/videos/sbh-welcome.mp4` keeps the full 848 × 478 frame. Screens up to 600 CSS pixels wide receive `sbh-welcome-640.mp4` at 640 × 360. Both have H.264 video, stereo AAC, seek points at most two seconds apart and the MP4 index at the front.
- The silent preview respects reduced motion and data saving. **Play with sound** restarts the narration from the first sentence and reveals the browser controls. English captions are part of the original picture. `sbh-welcome.es.vtt` adds timed Spanish subtitles on the Spanish homepage. Recheck timing, the poster and the displayed duration if replacing this film.

## December 2026 collection

The three sheets in `SBH_Photo_Guide.pdf` determine the sequence below. The 15 originals stay outside the site. Files under `public/images` begin with their guide numbers and end with the encoded width, for example `office/01-group-circle-768.webp`.

| No. | Source file | Placement | Framing and order |
| --- | --- | --- | --- |
| 01 | `Group Room.png` | Office tour · `/gallery/office` | Closing view of the room. Keep the entire circle visible. |
| 02 | `SBH-Main Building - Sunset.png` | Directions · `/contact#location-heading` | Show the Swiss sign and door number 209 above the Oldsmar address. This is also the office gallery opener and social preview. |
| 03 | `IMG_1980.JPG` | Admissions · `/admissions` | Pair the two chairs with the admissions phone number here, on the homepage, and in the call option at /speak-with-admissions. |
| 04 | `IMG_2022.JPG` | Individual counseling · `/#therapies` | Individual Therapy tab and the office tour. Keep the desk and seating in view. |
| 05 | `IMG_1972.JPG` | Group sessions · `/#therapies` | Group Therapy tab and the office tour. Preserve both rows and the flip chart. |
| 06 | `IMG_2244.JPG` | Lodging tour · `/gallery/lodging` | Open the Safety Harbor tour with the oak, gazebo and table. Also used in the lodging preview. |
| 07 | `IMG_2157.JPG` | Accommodations · `/gallery/lodging` | Second photo in the tour. Show both beds. |
| 08 | `Kitchen Table - Home.png` | Daily routines · `/gallery/lodging` | Show the breakfast setting after the bedroom. |
| 09 | `Recreation Room 2.png` | Recreation · `/gallery/lodging` | Show the pool table before the quieter sitting area. |
| 10 | `IMG_2112.JPG` | Personal time · `/gallery/lodging` | Conclude the lodging tour with the chair, table and plant. |
| 11 | `IMG_2237.JPG` | Family support · `/#families` | Beside guidance on starting a conversation with a loved one. |
| 12 | `Picnic Table 1.png` | Community · `/support-beyond-treatment` | Use the shaded gathering space with community referrals. |
| 13 | `IMG_1993.JPG` | Peer support · `/support-beyond-treatment` | Pair the full quotation with a clearly hypothetical example of sharing an experience. |
| 14 | `IMG_2043.JPG` | Getting help · `/treatment/detox-coordination#what-to-expect` | Keep the upright sign fully legible beside the invitation to call. |
| 15 | `IMG_2241.JPG` | Next steps · `/contact#contact` | Place the upright path near the general inquiry form. |

## Delivery

- The office and lodging sets have eight widths each, from 240 to 1,920 pixels. Photos 11–13 range from 400 to 1,600 pixels. Portraits 14 and 15 range from 160 to 768 pixels wide, up to 1,368 pixels tall.
- The source set totals 96,354,074 bytes. All 110 encoded files together total 7,773,268 bytes. Each browser chooses from the size options for a given slot. These totals describe the collection on disk.
- Images retain their aspect ratios. Orientation is applied before resizing and source metadata is stripped. The poster gets high fetch priority on the homepage. Opening a gallery viewer requests the selected view only.
- The existing Philippe Park video remains on the lodging page with a poster and no video preload. Staff portraits are separate. Kelly Caleb’s uniform and background were digitally edited from her supplied headshot. Confirm the portrait before public release.

## Maintenance

- `app/data/facility-photos.ts` holds filenames, English alternative text, dimensions and order. `app/locales/es.json` holds Spanish equivalents. `app/components/facility-image.tsx` handles responsive selection.
- Clinical care takes place in Oldsmar. The separate lodging is in Safety Harbor. Keep the two galleries separate and keep descriptions in the accessibility text.
- Run `node --test tests/facility-photos.test.mjs` to check encoded dimensions, text and gallery order. Run `node scripts/test-page-layout.mjs` to check placements and CMS editing.
