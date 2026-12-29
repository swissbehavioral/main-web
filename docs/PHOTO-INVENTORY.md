# Swiss Behavioral Health photography

## Main homepage film

The 59-second video supplied on 20 December stays beside the homepage headline on `main`. It follows the two admissions actions on small screens.

- `app/components/founder-film.tsx` shows a 45 KB WebP from the opening frame at the original aspect ratio. The page requests the MP4 after load, when the player is in view and the browser has idle time. A click can start it earlier.
- `public/videos/sbh-welcome.mp4` keeps the full 848 × 478 frame. Screens up to 600 CSS pixels wide receive `sbh-welcome-640.mp4` at 640 × 360. Both have H.264 video, stereo AAC, seek points at most two seconds apart and the MP4 index at the front.
- The silent preview respects reduced motion and data saving. **Play with sound** restarts the narration from the first sentence and switches to inline play, pause, replay and mute controls. The progress line follows playback. The player omits the browser download menu. Public MP4 URLs remain accessible. English captions are part of the original picture. `sbh-welcome.es.vtt` adds timed Spanish subtitles on the Spanish homepage. Recheck timing, the poster and the displayed duration if replacing this film.

## Staff portraits

The homepage starts with Ali Mirza and shows all six biographies through a manual carousel. Each portrait opens its own profile. The directory keeps clinical staff and administration in separate groups. The homepage and directory frame the photos at 4∶5, aligned to the top. Individual profiles keep the full portrait proportions.

| Person | Supplied file | WebP master | Framing |
| --- | --- | --- | --- |
| Ali Mirza | `Behavioral Health Founder in Warm Office.png` | 1254 × 1254 | Original office |
| Dr. Brian Gadbois | `BG_7headshot (1).jpeg` | 1080 × 1080 | Original outdoor background and checked shirt |
| Kelly Caleb | `KC IMG_5953.jpg` | 1080 × 1599 | Original grey background and navy jacket |
| Cecilia Williams | `images (2).jpeg` | 1086 × 1448 | The 443 × 591 source was enlarged with the built-in image tool. Compare fine detail with the source before publishing. |
| Ashley Quigley | `image0.jpeg` | 1024 × 1059 | CSS crops the rounded white border inside the original frame |

Each portrait has 160, 320, 512 and 768 pixel wide WebP versions alongside its master in `public/images/team`. The browser selects a version for the display size. Homepage portraits load lazily.

Alaa Barhoom’s full biography is available. Her card uses initials until she supplies a portrait. Add the responsive WebPs and replace her empty photo field in `app/data/team.ts` with a call to `portrait` from `app/data/team-portraits.ts`, using her existing ID and the master image dimensions.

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

## Full galleries

Each gallery has nine distinct frames. Desktop places the central landscape between two stacked photos on either side and two pairs above and below. On phones, the wide image separates two staggered groups of four. The page editor, full-size viewer and keyboard navigation use the same order. The shorter tours retain photos 01–05 and 06–10 respectively.

| Gallery | First four | Wide image | Last four |
| --- | --- | --- | --- |
| Oldsmar Facility | 04, 03, 05, 14 | 02 | 16, 17, 01, 13 |
| Safety Harbor Lodging | 08, 07, 09, 15 | 06 | 18, 11, 10, 12 |

Photos 16–18 come from the earlier SBH collection. They supplement the 15 photos from the December ZIP. The original gallery captions follow their photos when an existing CMS record opens. The lodging editor keeps the Philippe Park fields after the nine photo descriptions.

| No. | Earlier SBH file | View |
| --- | --- | --- |
| 16 | `office-meeting-room.webp` | Oldsmar meeting room |
| 17 | `office-consultation-room-recliner.webp` | Oldsmar consultation room with recliner |
| 18 | `lodging-building-exterior.webp` | Safety Harbor lodging exterior |

## Delivery

- Photos 01–10 have eight widths each, from 240 to 1,920 pixels. Photos 11–13 range from 400 to 1,600 pixels. Portraits 14 and 15 range from 160 to 768 pixels wide, up to 1,368 pixels tall.
- The 15 original files total 96,354,074 bytes. Their 110 WebP variants total 7,773,268 bytes. Each of the three earlier photos has five widths from 240 to 1,000 pixels, adding 649,020 bytes on disk. The browser chooses the appropriate size for each image.
- The full tours preserve the source aspect ratios. Compact thumbnails use a cropped preview. Orientation is applied before resizing and source metadata is stripped. The poster gets high fetch priority on the homepage. Opening a gallery viewer requests the selected view only.
- The lodging page keeps the [Philippe Park](https://pinellas.gov/parks/philippe-park/) visitor information and historic views separate from the residence photographs. The two images in `public/images/philippe-park/` were resized and converted to WebP. Each retains the license linked below and its visible attribution in the park section.
  - [Old tampa bay 01.jpg](https://commons.wikimedia.org/wiki/File:Old_tampa_bay_01.jpg), Philipp Michel Reichold (Mikereichold), 2005, [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/). Widths of 480, 800, 1200 and 1600 pixels.
  - [Safety Harbor Site top-down 01.jpg](https://commons.wikimedia.org/wiki/File:Safety_Harbor_Site_top-down_01.jpg), Ebyabe, 2007, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Widths of 320, 480 and 800 pixels.
- Keep the submitted staff clothing and backgrounds. See [staff portraits](#staff-portraits) for the current sources.

## Maintenance

- `app/data/facility-photos.ts` holds filenames, English alternative text, dimensions and order. `app/locales/es.json` holds Spanish equivalents. `app/components/facility-image.tsx` handles responsive selection.
- Clinical care takes place in Oldsmar. The separate lodging is in Safety Harbor. Keep the two galleries separate and keep descriptions in the accessibility text.
- Run `node --test tests/facility-photos.test.mjs` to check encoded dimensions, text and gallery order. Run `node scripts/test-page-layout.mjs` to check placements and CMS editing.
