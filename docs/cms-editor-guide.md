# CMS Editor Guide

How to manage content in **Payload Admin** (`/admin`) for the AFRS public website.

## Where to edit each part of the site

Everything on the public site is now edited in the CMS. Leaving a text field empty shows the built-in default; emptying a list shows the default list.

| On the site | Edit it in |
|---|---|
| Home: hero, section headings, FAQs | Page copy → Home page → *Hero & headings*, *FAQs* |
| Home: Forensic Training Programs cards, Internship block | Home page → *Training & internship* |
| Home: intro video, "The AFRS Impact" cards | Home page → *Video & impact* (video = Cloudinary https link) |
| Home: AFSL block (service cards, training panel, get-in-touch panel) | Home page → *AFSL block* |
| Home: Quick Links | Home page → *Quick links* (pick an icon per link) |
| About: "Who it serves" table, Awards heading | Page copy → About page → section text (*audience* and *awards* fields) |
| Leadership & Executive Committee cards (photo, bio, socials) | Website content → Leadership & Committee |
| Resource persons (Courses page + their own Google-searchable pages) | Courses & training → Resource Persons |
| Courses page "Archive" box | Course site settings → *Archive sidebar* (rows) and *Archive totals* (the numbers; National Events adds up by itself, an empty number counts finished events on the website) |
| /events and /courses/events hero text | Course site settings → *Events page hero*, *Online Events Hub hero* |
| Exam preparation pages (UGC-NET, FACT, CUET, and new exams) | Student Hub → **Exam preparation** — one record per exam: hero image, Register button target (event / programme / any link), linked batches, content, learners, FAQs, gallery, SEO. **Create new** adds an exam with its own page and Student Hub card. |
| Article topics / event types | Website content → Article categories; Events & registrations → Event types |
| Privacy Policy, Terms of Service | Page copy → Legal pages |
| Phone, email, address (also used for Google business details) | Site-wide settings → Site identity (+ *Head office address (for Google)*) |
| Chatbot extra facts and suggested questions | Site identity → *Website assistant (chatbot)* |

Home hero photos: Home page → *Hero & headings* → **Slideshow photos** (square, any order). Photos with a **Black-and-white version** turn to colour under the mouse (home About and Internship sections, About page hero and Our Purpose). Images left empty keep the current picture. Articles without a cover automatically use the same generated image that appears when the link is shared.

## Forms and inquiries

For every public form (contact, course interest, events, what is missing for UGC/FACT/CUET), see **[form-matrix.md](./form-matrix.md)** — where submissions land in admin and who gets email.

### Answering an inquiry

Open **Inbox → Website inquiries**, choose the inquiry, write in the **Reply by email** box and press **Send reply**. The person gets an email with your answer and their own question, the inquiry becomes **Resolved**, and the reply stays listed there. Chatbot "talk to a person" requests appear in the same list as **Chatbot request**.

If the person replies to that email, their answer does not appear in the admin panel. It arrives in the mailbox set in **Site-wide settings → Site Settings**: *Lab email* for lab, service and legal inquiries, *Email* for everything else.

## Admin basics

- **Published** items appear on the live site; drafts do not (where applicable).
- **Order** controls sort position (lower numbers first).
- Upload images via **Media** first, then link them in other collections.
- **Private files:** tick **Private (staff only)** *before* uploading ID documents, receipts or anything personal. Private files open only for signed-in staff. PDFs can only be uploaded as private files. Files sent by participants are always private.
- After saving, check the public page (may need a hard refresh).

## Site-wide settings

| Global | What it controls |
|--------|------------------|
| **Site Settings** | Phone, email, address, map, visitor counter |
| **Header / Footer Settings** | Navigation and footer content |
| **Home Page** | Hero, section text, FAQs |
| **About Page** | About copy and sections |
| **Leadership & Committee** | Leadership Team and Executive Committee member profiles and bios |
| **Services Page** | AFSL page text, kits, legal links |
| **Programme categories** | Course and training category copy and display order |
| **Programmes** | Individual courses, searchable and paginated, with registration and fee settings |
| **Course site settings** | Archive links and fallback content |
| **Registration Form** | Shared registration field settings |
| **Student Hub Content** | UGC NET, FACT, CUET page content & achievers |

## Gallery albums (photos)

**Collection:** Content → **Gallery**

One entry = one **album** (an event, lab visit, training batch…), holding any number of photos. On `/gallery`, albums show newest first, grouped by year; clicking one opens a full-screen photo viewer.

**Adding this month's photos:** Gallery → **Create new** → enter a title, date and place → in **Photos**, click **Create new** and select or drag all the photos at once (bulk upload; alt text is filled from the file name, so you don't need to type it) → Save. Drag photos to reorder them.

### Fields

| Field | Purpose |
|-------|---------|
| **Title** | Album name, also used as photo alt text |
| **Date** / **Place** | When and where the photos were taken (albums sort by date) |
| **Photos** | All photos in the album — select many files together |
| **Cover photo** | Optional; the first photo is used when empty |
| **Short caption** | Optional one-line caption |
| **Category** | Lab, Training, Events, or Other |
| **Brand** | AFRS, AFSL, or Both |
| **Service** | Optional — links photo to one AFSL service detail page |
| **Exam program** | Optional — UGC NET, FACT, or CUET |
| **Featured** | Preferred cover for category hub tiles |
| **Published** | Must be on for public display |
| **Order** | Sort order within lists |

### Where photos appear

| Page | What shows | How to tag |
|------|------------|------------|
| **Home** | Lab / Training / Events hub tiles | Brand: AFRS or Both; Category: lab, training, or events; **Featured** for tile cover |
| **About** | Awards gallery hub | Same as home |
| **Student Hub** | Training + Events hub | Brand: AFRS; Category: training or events |
| **Courses** | Events preview widget | Brand: AFRS; Category: events |
| **Events page** | Full hub | Brand: AFRS; all three hub categories |
| **AFSL /services** | Lab photo preview grid | Brand: AFSL or Both; Category: **lab** |
| **Service detail** (`/services/[slug]`) | That service’s gallery | Set **Service** relationship to the service |
| **/gallery** | Full filterable gallery | Respects category, brand, service filters |

### Examples

**AFSL lab photo on Services page:**

- Category: Lab  
- Brand: AFSL (or Both)  
- Published: ✓  

**Photo on Crime Scene Investigation service page:**

- Category: Lab (or relevant)  
- Brand: AFSL  
- Service: Crime Scene Investigation  
- Published: ✓  

**Homepage “Training” tile cover:**

- Category: Training  
- Brand: AFRS  
- Featured: ✓  
- Published: ✓  

Public gallery URL patterns:

- All: `/gallery`
- Lab only: `/gallery?category=lab`
- AFSL lab: `/gallery?category=lab&brand=afsl`
- One service: `/gallery?service=service-slug`

## Services (AFSL)

**Collection:** Content → **Services**

- Each service has a **slug** used in URLs (`/services/[slug]`).
- **Published** must be on.
- **Order** controls listing on `/services`.
- **Banner** (1920 × 1080 px) is the photo at the top of the service page and on its card. Add its **black-and-white version** below it to get the colour-on-hover effect.
- Link gallery images via Gallery Items → **Service** field.

## Events

**Collection:** Events & Programmes → **Events**

- Set dates, registration settings, and custom registration fields.
- Publish when ready; registration flows read from this collection.

## Testimonials

**Collection:** Content → **Testimonials**

- Set **Display on** (AFRS home, AFSL services page, etc.).
- Only published testimonials appear.

## Scientists vs resource persons

| Collection | Used on |
|------------|---------|
| **Scientists** | Homepage “Experts” section |
| **Resource Persons** | Courses page widget |

Both support photo, title, bio, order, and published flag.

## Executive Committee bios

Open **Page copy → Leadership & Committee** and edit the member. The **Short bio** appears on the profile card; **Full biography** is shown when a visitor selects the card. Keep **Executive Committee Member** enabled so the profile stays in the “Executive Committee & Members” section. Upload a portrait through Media if you need to replace the existing image. Unpublished members are hidden.

## Articles and SEO tags

In **Content → Articles**, add one or more **SEO tags** to each article. These are article-specific keywords, displayed at the end of the article and included in its search metadata. Leave the field empty if the article has no relevant tags; the site does not add default tags.

## Scheduled programmes and Events

Programme cards keep **Register Interest** until a scheduled Event is linked. In **Courses & training → Programmes**, search for and open the relevant programme, then set **Scheduled event slug** to the slug of the published record in **Events & registrations → Events**. The card changes to **Register Now** and opens that Event page, where the Event’s dates and registration-open setting control the actual registration action. Clear the slug to return to the general interest form.

## Visitor counter

The site-wide counter now increments automatically for a new browser after it visits a public page. It counts unique browser cookies, not people: clearing cookies or changing browser/device can count again. In **Site identity**, `totalVisitors` is an optional historical starting total; do not keep updating it with the live counter.

## Laboratory intake enquiry form

On the Services page, visitors can enter their name, case type, mobile number, email, and enquiry details. They can fill the fields before completing the security check; the submit button remains unavailable until Turnstile is ready.

## Contact & registrations inbox

| Collection | Source |
|------------|--------|
| **Contact Messages** | Contact form, lab inquiry, service consult |
| **Event Registrations** | Event registration flow |
| **Course Registrations** | Course/training registration |

Staff receive email alerts when `SUBMISSION_NOTIFY_EMAIL` is configured. DOCX exports may attach to records when applicable.

Opening a registration shows **Registration form answers** at the top: every question from the form (including custom ones you added to the event, e.g. "Choose preferred slot") with the participant's answer. The Excel/CSV export has one column per question, headed by the question text.

## Notices & partners

- **Notices** → Homepage “Latest news” strip  
- **Partners Logo** → Partner logo carousel  

## Tips

1. Upload high-quality images; they are served from Cloudinary.
2. Use **Featured** sparingly — one strong image per category hub.
3. For AFSL, use Brand **AFSL** or **Both** so photos are not hidden on `/services`.
4. After bulk uploads, spot-check `/gallery`, `/services`, and the homepage.

## Need help?

Technical issues (deploy, env vars, broken pages): see [deployment.md](./deployment.md) or contact your developer.
