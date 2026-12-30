# Ella & Lasse · 11.6.2027 · Trogir

**Live site:** https://ratylasse.github.io/ellassen-haat/

## Changing the site

Open Claude Code (desktop app or [claude.ai/code](https://claude.ai/code)), pick this repository and just say what you want, for example:

- "Vaihda illallisen alkamisajaksi 19.00"
- "Lisää pukukoodi: kesäinen juhlapukeutuminen"
- "Here's a photo of us, put it at the top"

Claude makes the change, publishes it and sends you the link. Refresh the site on your phone about a minute later.

## Guest list and invite links

Everything about guests lives in a Google Sheet that only you two can open. That sheet is your admin page.

- **One row = one invitation** (a person, couple or family). Type the main guest in **Nimi**, e.g. "Anna". If the invitation includes others, type them in **Avec**, e.g. "Mikko" or "Iida & Erik". Guests can't add avecs themselves. A personal link appears in **Kutsulinkki**. Its code has at most two first names, e.g. `anna-ja-mikko-x7k2p`; to get both names in it, fill in **Avec** before **Nimi**. To make a new code, empty the row's **Koodi** cell (the old link then stops working).
- **Send that link** to them, e.g. on WhatsApp. When they open it, the site greets them by name. They fill in whether they're coming, who of them is coming, dates, flights and a private message.
- **They can change their answers anytime** with the same link. The site also remembers them on their phone.
- **You can fix anything** by editing the cells. The site shows the change immediately. Delete a row to remove an invitation.
- Only people with a link can see the guest list or answer. Each guest chooses who sees their dates and flights (**Näkyvyys**): *kaikille* (all guests), *vain meille* (only you two) or *ei* (not given). **Viesti** (dietary needs etc.) is always visible only to you.

### One-time setup (about 3 minutes)

1. Create a new Google Sheet, e.g. "Häävieraat".
2. In the sheet: **Extensions → Apps Script**.
3. Delete the code there, paste everything from [`apps-script.gs`](apps-script.gs) and click **Save**.
4. Click **Deploy → New deployment**. Under the gear icon choose **Web app**. Set *Execute as*: **Me** and *Who has access*: **Anyone**. Click **Deploy** and allow access. Google shows a warning because you wrote the app yourself: click **Advanced → Go to (project) (unsafe)**.
5. Copy the **Web app URL** (ends in `/exec`) and send it to Claude: "Connect the guest list: <URL>".
6. Reload the sheet. A **Vieraat** tab and a **Häät** menu appear. Start typing names.

Tip: in the sheet, **Tools → Notification settings** can email you whenever someone answers.
