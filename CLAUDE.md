# Ella & Lasse's wedding website

Live site: https://ellasse.fi/ (domain and DNS at Nordweb, hosting on GitHub Pages; the old ratylasse.github.io/ellassen-haat address redirects there)

Ella and Lasse (non-technical) change this site by chatting. Talk to them in plain, friendly language: no jargon, no code in replies unless asked. Reply in the language they write in.

**The site is in Finnish** (all guests are Finnish-speaking). Write natural, warm, everyday Finnish, the way a Finnish couple would write to friends. Check grammar and cases carefully, and avoid stiff, translated-sounding phrasing. Use Finnish formats: 11.6.2027, klo 16.00, lowercase weekdays and months.

## How every change works

1. Make the change.
2. Check it at phone width (about 390px wide) if it's visual.
3. Commit straight to `main` and push. No branches, no pull requests.
4. Wait for the deploy to finish (`gh run watch` or `gh run list --limit 1`, about 1 minute).
5. Reply with one short line saying what changed, plus the live link. Tell them to refresh the page.

If something is unclear, ask one short question instead of guessing.

## Files

- `index.html`: all the text and sections. Most requests only touch this.
- `style.css`: look and feel (colours are at the top).
- `app.js`: countdown, "Vieraat" chart and RSVP form. `API_URL` at the top connects the guest list.
- `apps-script.gs`: the guest-list backend. It runs inside Ella & Lasse's Google Sheet, not on GitHub. If you change it, tell them to paste it into the sheet again (README, step 3) and to choose **Deploy → Manage deployments → Edit → New version**.
- `images/`: photos (create the folder when needed). Resize to max 2000px wide, under 400 KB.
- `og.jpg`: the preview image shown when the link is shared in chats.
- `.github/workflows/deploy.yml`: publishes on every push. It also makes sure phones load the latest CSS/JS.
- `.github/workflows/lighthouse.yml`: manual quality check (`gh workflow run lighthouse.yml`, then `gh run download -n lighthouse`). Mobile runs 3 times because shared runners are sometimes slow. SEO stays at 63 on purpose: the site is hidden from search engines (`noindex`). Locally (Windows, Node installed): start Edge headless with `--remote-debugging-port=9333 --user-data-dir=<temp>`, then `npx -y lighthouse <url> --port=9333` (plain `npx lighthouse` can't launch Edge by itself).
- Photos: keep them light (WebP, about 720px wide for gallery images) and give `<img>` a width and height.

Always write the couple as **Ella & Lasse** (Ella first).

## Design principles

- Less is more. Every word and section must earn its place, and guests should find what they need in seconds.
- Mobile first: most guests open the link on their phone from a chat.
- **Link, menu and heading always match** (Lasse's rule): the menu label, the section's `<h2>` and its `#id` are the same words (id = lowercase, ä→a, ö→o, spaces→hyphens, e.g. "Lennot ja majoitus" → `#lennot-ja-majoitus`). Renaming a section means changing all three, and keeping the old `#id` working via the redirect list in `app.js`. `deploy.yml` fails the publish if they differ.
- Sections go from most to least important: Ohjelma (one tap-to-open line per day ke 9.6. – su 13.6.; the wedding day is highlighted and starts open, showing its timeline; the other days are drafts for now, see below; last comes an undated "Tuletko aiemmin tai jäätkö pidempään?" line), Lennot ja majoitus, Vieraat (who's there when + RSVP), Pukukoodi, Lahjat. The top navigation mirrors this order. It must fit on one line on a 360px phone, so keep labels short and the list at five links or fewer.
- Mediterranean, calm and elegant: greige background (#F9F7F6), white boxes, a sand-beige wedding day (#EDE2D7), never yellowish, plus the six dress code colours, in Lasse's order: #234D74, #BADDEF, #72815C, #CCDFC6, #CEB6AA, #E1A6B6 (yellow was removed at his request). The site was matched to these dots, but the dots can now change on their own: the site keeps its olive #687851 and sand #BFA191 (Lasse, 29.12.2026). The dots have no colour names and sit on one row (Lasse's wish). The & on the phone photo is soft gold (#E9C9A0), never pink; on desktop it is olive. Serif headings (Cormorant Garamond), clean sans body (Jost).
- Ohjelma stays quiet (Lasse, 28.12.2026): date and title on one line in the same serif size for every day, details starting under the title. In the wedding timeline the times sit in the left column under the date (olive serif), the event in medium weight with the place below it in the title column, and a thin line separates each item. The wedding day stands out only by its box, never by a bigger or bolder title.
- **Never invent facts** such as times, prices, venues, phone numbers or dress code. If something is unknown, leave it out or say "coming soon".
- Photos: only good, personal or truly beautiful ones. No bland stock photos.

## Drafts only Ella & Lasse see

Undecided content stays on the page but shows only with their own invite link (the invitation whose name includes both "Ella" and "Lasse"; `isCouple` in `app.js`).

- `class="couple-only"`: only they see it. `class="guests-only"`: everyone else sees it. `class="only-us"`: the dashed note reminding them that a part is not public yet.
- Hidden now: all programme days except the wedding day. The dress code is fully public (Lasse, 29.12.2026). Keep new edits to these hidden until they ask to publish.
- To publish: remove `couple-only` from that part, and delete its `guests-only` text and `only-us` note.
- This hides, it does not protect: the text is still in the public page code and repo. Never put anything secret there.

## Facts (confirmed)

- Friday 11 June 2027, Trogir, Croatia.
- Home base: Palmezzo (Palmezzo Beachfront Suites), Kralja Tomislava 92, 21220 Trogir. Both apartments, Wed 9 – Sun 13 June, sleeps 12. Map: https://maps.app.goo.gl/2ZYWRvJTsxpz3Hwu8
- Programme (preliminary): 15:30 ceremony ("Seremonia") at Palmezzo, 18:00 dinner at a restaurant (TBC), 21:00 afterparty at Palmezzo (after 23:00 any further party would move outside the villa; undecided, not on the site).
- RSVP deadline 31.3.2027 (confirmed by Lasse, 28.12.2026). It is a line in the Vieraat section, hidden once the guest has answered; the form does not close.
- About 40 guests. Nearest airport: Split (SPU).
- No gifts wished: guests travelling to Croatia is the gift.
- Dress code (Pukukoodi section): my draft "Kesäisen juhlava". Ella will develop it further (colours, inspiration photos, sketches). The section in index.html is a template with comments showing where to add things. Keep its colours in the site palette.
- Flights: Finnair flies HEL–SPU direct Apr–Oct 2027. Norwegian has flown it in summers (2027 not confirmed yet). Air Serbia HEL–BEG resumes Apr 2027 (Mon/Thu/Sun), but a BEG–SPU connection is unconfirmed, so it's not on the site. The site links to a live Google Flights search (no flight API: free ones no longer exist and keys can't live on a public static site).

## Accommodation and trip length (background, handle with discretion)

- Guests book their own flights and accommodation. That is the baseline the site states.
- Ella & Lasse will privately invite the few guests who stay at Palmezzo. The site must not mention Palmezzo's capacity, who stays there, or anything that makes other guests feel left out. Palmezzo is presented as where Ella & Lasse stay (9–13 June) and celebrate the wedding, not as an open invitation to hang out there every day (Lasse, 28.12.2026).
- Ella & Lasse will likely stay in Croatia longer than 9–13 June, maybe moving on 13.6. to another (cheaper) place nearby for a few days with friends who want to extend. Not confirmed: don't put it on the site until they ask.

## Still open (ask before adding)

Dinner restaurant, exact times, who stays at Palmezzo, prices, airport transfers, final dress code, contact details.

## Guest data

Guest answers live in a Google Sheet owned by Ella & Lasse, never in this repo. The sheet is their admin view. One row = one invitation. Typing a name creates a personal invite link (`#matti-ja-ida-x7k2p`; old `#k=code` links still work, so keep section ids from ending in a hyphen plus five characters); guests RSVP and edit only through their link, and only link holders see the guest list. Ella & Lasse can edit or delete rows directly. The repo is public (GitHub Pages needs that on the free plan), so never commit private guest info.
