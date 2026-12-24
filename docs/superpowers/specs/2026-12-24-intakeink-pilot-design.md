# IntakeInk pilot: design

Date: 2026-12-24. Status: reviewed draft, awaiting owner approval. Source: the IntakeInk PRD (2026-12-21) plus the owner's decisions on 2026-12-24.

How to read this: **[Owner]** marks something the owner decided. **[Call]** marks a default filled in while writing; correct any that are wrong. Legal points are our reading of the sources, not legal advice.

## 1. What this is and why

An artist agrees a booking in Instagram DMs, then drops one private link into the chat. Before arriving, the client answers health questions, reads the aftercare sheet, signs the shop's waiver and pays the deposit. After the session, aftercare texts send themselves.

It is for a Winnipeg shop that does both tattoos and piercings, and that has agreed to be the pilot **[Owner]**. Today the shop chases waivers and deposits across DMs, payment apps and paper.

**What "better than the others" means [Call]:**
- One link does everything. The closest rival sells waivers, deposits and texting as separate products.
- Aftercare texts work for a Canadian shop, with different instructions for tattoos and piercings.
- It feels great on a phone, opens cleanly from an Instagram DM, resumes where the client stopped, and never asks for an account.
- Health concerns reach the artist before the client pays.
- We set it up for the shop with its own waiver, wording and logo.

## 2. Goals, non-goals, anti-goals

**Pilot goals [Call]:** 20 real links sent; at least 70% finished before the visit; the shop agrees to a named monthly price. Record completion time, but do not promise "60 seconds".

**Not in the pilot:** ID photo upload, remote-only guardian signing, reusable artist links, Google Places autofill, template or form editor, self-serve signup, calendar, social agent, day-3 and week-3 texts, partial refunds, subscription billing, multi-location.

- *Google Places autofill* was the owner's idea of 2026-12-23. It is deferred because Google's terms bar saving the names and addresses it returns, and one hand-set-up shop does not need it. The owner can overrule this.
- *ID photo upload* was in the PRD. It is replaced by a staff "ID checked" step, because no rule we found requires a copy and privacy regulators say copying a licence generally goes too far.

**It has failed, even if it works, if:** a health answer or signed record reaches the wrong person; a client is charged twice; a minor's appointment shows as ready without the guardian steps; or the shop still runs its old DM-and-clipboard process alongside this one. Paper the by-law itself requires (sections 5 and 9) does not count as failure.

## 3. Approaches considered

**Under-18s [Owner picked A]**
- **A. Start at home, finish at the shop.** The guardian fills in details and pays through the link; staff confirm presence and ID, and the guardian signs the city's form on paper at the shop. One more screen and a printout.
- B. Adults on the link, minors on paper. Faster to build, but keeps the messiest paperwork.
- C. Guardian signs remotely. Ruled out: Winnipeg By-law 40/2005 s.6(10)(d) requires the guardian to accompany the minor.

**How it is built [Call]**
- **A. One Cloudflare Worker that renders pages on the server, with small scripts only where needed (picked).** Fast first load inside Instagram's browser, little code, one thing to deploy.
- B. A React app plus a separate API. More moving parts and a slower first load, with nothing here that needs it.
- C. Resell an existing tool as a set-up service. Cheapest, but the owner wants a better product than those tools.

## 4. The client's experience

One column, one main button per screen, shop logo at the top, progress across four steps. Every step saves to the server, so the same link resumes at the first unfinished step.

```
[ Shop logo ]
Hi Sam. Piercing with Jo, Sat 17 Jan, 2:00 pm
●───○───○───○   About 3 minutes

 1 You  →  2 Health  →  3 Sign  →  4 Deposit
```

1. **You.** Date of birth first, played back before it counts: "Born 4 March 2008, age 17 on the day. Is that right?" After that only staff can change it. Then legal name, address and phone. Two separate boxes, both unticked and optional:
   - Box 1: "Text me about this appointment: booking and payment updates, aftercare instructions and one check-in."
   - Box 2: "[Shop] may also text me review requests and offers."

   Under both: the shop's name, mailing address and contact; "I can withdraw any time. Reply STOP to opt out, HELP for help. Message and data rates may apply. Message frequency varies"; links to terms and privacy. Neither box blocks the next step.
2. **Health.** Opens with a short plain notice: what is collected, why, who sees it, how long it is kept, and that service providers may store it outside Canada. The client must agree before the questions appear; the wording version and time are saved. Someone who declines is told to message their artist and do it in person; staff then use **Done on paper** (section 6). Then yes/no questions set by appointment type. Always includes the by-law's four risk conditions: diabetes; skin sensitivity to soaps, disinfectants, pigments or dyes; haemophilia or bleeding history; medications such as blood thinners. Every "yes" offers a short optional note or "I'd rather discuss this in person".
3. **Sign.** What the procedure involves, the by-law risk warnings, the written aftercare sheet including signs of infection (must be opened or scrolled before continuing), the shop's deposit rules, then the shop's waiver. Sign by drawing or by typing a name.
4. **Deposit.** Repeats the amount and deposit rules above the button. The button says what happens: "Pay $80 deposit". Opens Stripe's hosted payment page (card, Apple Pay, Google Pay).

**Done.** A tick draws once, then the date, address, prep notes and what to bring (photo ID, never a health card). From then on the link is a locked receipt: date, prep notes, what to bring, aftercare sheet and deposit status. It never shows health answers or the waiver again.

**Rules**
- **Any "yes" to a flagged question pauses the deposit.** The client can still sign, then sees "Your artist will take a quick look before you pay" (or "at your form" if no deposit is owed). That screen has a "Copy message for my artist" button ("I've finished my form, it needs your OK"), ready to paste into the chat, with no health detail.
- **Approve** reopens the deposit. If the client confirmed texts, they get one saying to open the link in their Instagram chat with the artist; otherwise the artist tells them there. The link itself is not in the text, because only its hash is stored.
- **Decline** closes the appointment with the reason "declined", which only staff see. It cannot be undone; the artist makes a new appointment instead. If a deposit was already paid, the owner is prompted to refund it.
- Reopening a half-finished link shows only which steps are done. It never redisplays any saved detail or answer. On a different browser it first asks for the date of birth already given, with five tries before staff must send a new link. A finished link does the same.
- After paying, and whenever the link is opened with a payment started, the server checks with Stripe before drawing the page. If the result is not in yet: "Confirming your payment. You don't need to pay again", with no pay button. If the client backed out or the card failed, step 4 returns with a plain message.
- If the shop's Stripe is not active, step 4 says the shop will arrange the deposit and the client's side is finished. Staff see "Shop to collect".
- A deposit of $0 skips step 4 (walk-ins, trusted regulars).
- Opening a link never uses it up, because chat apps fetch links for previews. The preview shows the shop name only.
- Wrong, expired or replaced links all show the same page: "This link isn't active. Message your artist for a new one."
- A genuine link to a cancelled, declined or missed booking says: "This booking isn't going ahead. Message your artist", plus the deposit's state if there is one (refunded, refund on its way, returned, kept).

## 5. Under-18s

Age is worked out on the server, on the appointment date, in the shop's time zone.

| Appointment | Under 18 |
|---|---|
| Tattoo | Guardian steps required, if the shop accepts minors at all |
| Piercing, not ear | Guardian steps required |
| Ear piercing | The by-law does not apply; the shop sets the age below which guardian steps are required |

Per-shop settings: minimum age for tattoo, body piercing and ear piercing; guardian-required age for ears. Below the minimum, the link stops after date of birth, collects nothing else and says to contact the shop.

**At home.** After a date of birth under the limit, the screen says a parent or guardian must continue, with "I'm the parent or guardian" and "Copy link to send them". The guardian enters their own name, relationship and phone number, then the minor's details and health answers, reads the same step 3 material, and pays the deposit. The guardian does not sign at home. Texts go to the guardian's number. Step 3 is labelled "Read" and says the signature happens at the shop.

Before paying, and again on the receipt, the guardian sees what to bring: come along and stay for the whole procedure, photo ID for both people, and proof of relationship, with accepted examples and "not a health card".

**At the shop.** The appointment stays "Needs guardian" until staff:
1. tap **Guardian present**;
2. tap **ID checked** for the minor and for the guardian;
3. record the type of proof of relationship they saw;
4. print the consent form, get it signed in ink, and tap **Form signed**. The paper stays with the shop; it is never photographed or uploaded.

The form reproduces the by-law's Appendix B wording exactly, pre-filled with guardian name, minor's name, age, procedure and date. The shop's own minor waiver, if it has one, prints behind it. Paper stays until a public health inspector or lawyer confirms an electronic signature is acceptable for this form.

**Ear piercing** prints the shop's own minor form instead, because the by-law's form does not apply. Guardian steps for ears can only be switched on once the shop has supplied that form. The risk warnings and health questions are the same as for other piercings.

**Health cards:** never listed as an ID option, with a "Do not use a health card" note. Manitoba law bars a shop from collecting the number on it.

## 6. The staff side

Phone-first, because artists live on their phones. Staff log in with a code sent to their email; no passwords.

**New appointment:** type (tattoo, body piercing, ear piercing), what and where on the body, client first name, date and time, artist, deposit amount (pre-filled by type). Then **Copy link**. The full link is shown once, with a QR code beside it so a walk-in can scan it with their own phone. **Walk-in** pre-fills today, now and $0. Clients never fill in the form on a staff member's signed-in phone.

**New link** makes another and kills the old one, including copies already sent to a guardian, and says so. It asks "Same client?" If yes, a new link is always allowed. If not, staff enter the new first name, and everything entered so far is cleared, including staff checks. If a deposit has been paid or the form is signed (online or on paper), changing the client is blocked and staff are told to make a new appointment. **[Call]**

**List:** upcoming clients, each with Health, Signed and Deposit, plus one plain status. When several apply, the highest in this table wins. Past appointments nobody closed stay pinned at the top with two buttons: **Session done** and **Didn't happen**. A plain **Closed** link under the list opens finished and cancelled appointments, newest first. A closed appointment with money still to sort out (a dispute, an unexpected payment, a failed refund, or a paid deposit on a cancelled, declined or missed booking that nobody has refunded, returned or kept) stays pinned until an owner settles it. **[Call]**

| Status | Meaning |
|---|---|
| Payment problem | Disputed, or paid when it should not have been. Shows even on a closed appointment |
| Done / Cancelled / Declined / Didn't happen | Closed |
| Needs your review | A health answer needs Approve or Decline |
| Waiting on client | Any client step unfinished |
| Shop to collect | Client finished, but the deposit must be taken another way |
| Needs guardian | Minor; in-shop steps not finished |
| Check ID | Everything else done; in-shop checks remain |
| Ready | Everything needed before starting is done |

**Telling the artist.** When a form needs review, the artist gets a text saying only "A client form needs your review" with a link to the staff page. This needs the texting number; until it is approved, the client's copyable message is the only prompt.

Health, signature, deposit and in-shop checks are stored separately; the status is worked out from them, never stored as one value.

**Client page actions**
- Approve / Decline a health flag.
- **Before starting:** ID checked (type only, matches name and date of birth), not under the influence, skin at the site clear, nothing changed in health answers, procedure and signs of infection explained (to the guardian too, for a minor).
- **Something's different:** staff can correct the name or date of birth, or mark that a health answer changed. The age rules run again, the affected steps reopen on the same link, the old signed record is kept and marked replaced, and the deposit stays attached. If the client turns out to be below the minimum age, staff are prompted to cancel and refund.
- **Paid another way** (e-transfer or cash): amount, who recorded it, when. **Waive deposit.**
- **Deposit returned:** for e-transfer or cash, an owner records that the shop gave the money back, how and when. We cannot send that money. **[Call]**
- **Done on paper:** for a client who will not do the health form or waiver online. Staff confirm both paper forms are filled in and signed. They first type in any missing legal name, date of birth, address and phone from the paper, and the age rules run as usual; the text boxes stay unticked. They also confirm the artist has read the health answers and is happy to go ahead. A health flag already raised online must be approved or declined first. Then a numbered record marked "done on paper" is saved, with who and when but no answers or signature in it, Health and Signed count as done, and the deposit opens. For a minor this replaces only the guardian's steps at home: all four in-shop steps are still required, and **Form signed** links to this record. The paper stays with the shop, the printed record says so, and we treat the booking as signed for retention. **[Call]**
- **Refund** (full only) and **Keep deposit**. The refund dialog says Stripe's fee is usually not returned.
- **Reschedule**, **Cancel**, **New link**.
- **Session done:** confirms who performed it, the actual time, and that aftercare was explained in person, then schedules aftercare texts. It is blocked until a date of birth is saved, the ID check is done and, for minors, every guardian step is done. Anything else unfinished shows a warning.
- **Didn't happen:** closes it as a no-show; the owner then keeps or refunds the deposit. Until the record is deleted, staff can change it to **Session done** from the Closed list, with the same checks. Money already refunded stays refunded.
- **Print record.**

**Roles:** an owner sees everyone in the shop. An artist sees only their own clients. Artists can record **Paid another way**; only an owner can refund, waive, keep or return a deposit. Every money action records who and when. We set up staff by hand.

**Changing an appointment**
- A new date keeps the client's completed steps, moves the link's expiry and moves the deposit record. No new charge.
- Any change of date, procedure, name or date of birth clears every in-shop check, including **Guardian present**, **ID checked** and **Form signed**. The old entries stay on file.
- If the new date or procedure changes the age rules or the waiver that applies, the affected steps reopen and the client must redo them.
- Every session gets a new appointment, health form and signature, including later sessions on the same tattoo.

## 7. Deposits

- Money goes straight into the shop's own Stripe account and never through ours: Stripe Connect, direct charges, with Stripe collecting its fees from the shop and covering unrecoverable losses. No platform fee in the pilot.
- The shop sets this up on Stripe's own pages. Stripe's recommended route creates a new connected account even if the shop already uses Stripe, though its business details can be reused. Attaching an existing account uses an older route Stripe advises new platforms against, so we take the new-account route unless the shop objects. Until payments are active, links still work and step 4 says the shop will arrange the deposit.
- Charge immediately. No card holds, because they last about 7 days.
- Amounts come from the appointment on the server, never from the browser. Currency is CAD.
- One live deposit per appointment, enforced by the database. Cards only, including Apple Pay and Google Pay; slower bank methods are switched off.
- An open Stripe payment page is reused, and lasts 30 minutes. Cancel, Decline, Session done, Didn't happen, Paid another way, Waive, New link and reopened steps all close it at Stripe first. A closed booking never offers payment; after Session done the link shows the receipt. If Stripe says it is already paid, the action stops and shows that.
- Only a verified Stripe webhook, or a direct server check with Stripe, marks a deposit paid. The return page never does.
- Webhooks may repeat or arrive out of order. The event ID and the status change are saved together in one D1 `batch()`, using conditional updates that check the expected prior state. If the update changes nothing, the event is not treated as handled: the server fetches the current state from Stripe and saves that. Refunds and disputes started in Stripe's own dashboard are picked up the same way.
- Refunds: claim the row in the database first, then call Stripe with a key tied to that row, then confirm by webhook. A scheduled job compares every unsettled deposit with Stripe.
- Any payment that arrives when none was due is recorded and flagged for the owner to refund. It is not refunded automatically.
- A dispute marks the deposit "Disputed" and locks Refund. Evidence is handled in Stripe. When Stripe closes the dispute, a win sets the deposit back to paid and unlocks Refund; a loss marks it "Lost to dispute". Either one clears Payment problem.
- After a refund or return, nothing more is owed on that booking. The Deposit step stays done and the link shows "refunded" or "returned".
- Nothing about health or the procedure, and no client link, goes into Stripe descriptions, metadata or return addresses.

**Default deposit rules, for the shop to confirm [Call]:** comes off the final price; one reschedule with 48 hours' notice moves it; late cancel or no-show, the shop keeps it; artist cancels, full refund; multi-session pieces take one deposit, applied to the last session.

## 8. Texts

One toll-free number and one messaging profile for the shop, through Telnyx. A shared profile would make a STOP to one shop block every shop.

| Text | When | Needs |
|---|---|---|
| "Reply YES to get texts from [Shop]" | As soon as a box is ticked | A ticked box |
| Confirmation | When all client steps are finished | Box 1 |
| Cleared to pay | When a health flag is approved and a deposit is still owed | Box 1 |
| Day-one aftercare | 10:00 the day after the session | Box 1 |
| Week-one check-in | 10:00, seven days after | Box 1 |
| Review request | 11:00, nine days after | Box 2 |

- **Nothing else is sent until the client replies YES.** Telnyx's guide says Canadian toll-free numbers need this second step. Staff see "Texts not confirmed" until then. We build it this way, and ask Telnyx to confirm the rule in writing and whether box 2 needs its own YES.
- Every text starts with the shop's name and ends with "Reply STOP to opt out" and a short link to a public page with the shop's legal name, mailing address and contact. The system adds all of this. HELP gets the same contact details back.
- Aftercare texts link to the shop's public aftercare page for tattoos or piercings. That page holds no client data.
- Aftercare texts carry no review link or offer. The review text goes to everyone who ticked box 2, with no filtering by how happy they are, because Google bans that.
- Texts never mention health answers, the procedure or the body site.
- Scheduled texts send between 9:00 and 20:00 shop time; later ones wait until 10:00 the next day. The YES request, confirmation and cleared-to-pay texts answer something that just happened, so they send at once.
- If Session done is tapped late, texts whose day has passed are skipped.
- The `messages` table is the schedule. A job every 5 minutes claims due rows, re-checks consent, STOP and appointment status, then sends. A row stuck in "sending" is flagged, never resent blindly.
- STOP is recorded from the webhook and re-checked daily against Telnyx's own list.
- A daily send limit applies in our code and in Telnyx.
- Consent records are append-only: exact wording, box state, time, IP, phone, and whether the client or guardian ticked it.
- **If the number is not approved yet, everything else works** and the staff page says texts are off.

## 9. Records and printing

At signing, the server saves one unchangeable record: the exact procedure description, warnings, aftercare, deposit rules and waiver shown, the health agreement and answers, the signature, name, time (UTC and shop time), IP and browser, plus a SHA-256 hash stored separately.

For a minor, the same record is saved when the guardian finishes step 3 at home, marked "signature on paper". When staff tap **Form signed**, a second linked record adds who checked, the ID types, the type of relationship proof and the time. The printout says the signed original is on paper under the same record number. Wording lives in numbered versions that are never edited. A correction creates a new record.

**Print record** gives a page with the client details by-law s.9(1)(a) asks for: name, address, phone, date of birth; date, time and nature of the procedure; body site; technician; and copies of the consents and information given. For a minor, the phone number is the guardian's and is labelled that way **[Call]**. Each has a sequential record number for the shop. The by-law asks for a bound book with numbered pages, so **we do not claim to replace the paper book** until the shop's inspector confirms electronic records are fine.

Records are web pages laid out for printing; staff can save them as PDF from the browser. There is no separate PDF generator.

## 10. Privacy, security and retention

All of this is in place before the first real client.

- **Links:** 128-bit random token, only its SHA-256 hash stored, expires 7 days after the appointment. Pages send no referrer, are not cached or indexed, and load nothing from third parties. Lookups and submissions are rate-limited.
- **Shop separation:** every query is limited by the shop from the staff session, never from the request. The artist limit is enforced the same way. Tests cover both.
- **Viewing records:** one route checks the login, shop and role, writes the access log, then sends the file. If the log cannot be written, the file is not sent. No shareable file links.
- **Where data lives:** health answers, signatures and signed records are files in private storage (R2), so they can really be deleted. The database (D1) holds contact details, dates, statuses and whether a health flag exists, but never the answers. All storage goes through one module so it can move later.
- **Location:** Cloudflare only, for now **[Owner]**. Cloudflare cannot guarantee storage in Canada, so the health notice and privacy page say data may be stored and processed outside Canada, and we never tell a shop or client otherwise.
- **Logs** never contain form contents, tokens, names or phone numbers. Cloudflare's automatic request logs are switched off, because they record addresses that contain the link token.
- **Input:** everything validated on the server, prepared statements only, output escaped, strict content security policy, cross-site request protection on every form.
- **Secrets** in Worker secrets only. Stripe and Telnyx webhook signatures verified on the raw body.

**Retention [Call; the shop's insurer or lawyer should confirm]**

| Data | Kept |
|---|---|
| ID | No image or number, ever. Only type, who checked and when |
| Never signed, and not marked Session done | Everything the client entered is deleted 30 days after the appointment date |
| Signed, then marked cancelled, declined or didn't happen | Health answers, signature, address and date of birth deleted 30 days later |
| Signed, but nobody closed the appointment | Never deleted automatically; staff are prompted to close it |
| Any record after a procedure, signed or not, with contact and guardian details | No deletion until the shop sets a period. Never less than 2 years, which is the provincial guideline's minimum, not the full time someone has to make a claim |
| Minor's record after a procedure | As above, and never before age 20 |
| Deposits and refunds | 7 years, with the client's name removed when their record goes |
| Sent texts | 1 year |
| Text consent and STOP | While relied on, plus 3 years |
| Access log | As long as the record it covers |

A daily job deletes what is due. An owner can place a hold on one client's record. Deletions are logged by ID outside the database. D1 keeps restorable history for 30 days; the privacy page says so.

**If the database is ever restored**, a written checklist applies: switch off scheduled jobs and payments; repeat logged deletions; skip texts already due; reload STOPs from Telnyx and payments from Stripe; match files to rows; then switch back on. Rehearse it once before launch.

**Paperwork before launch:** privacy page, terms, a short data agreement between us and the shop, and a one-page breach plan. We draft them; a lawyer should read them.

## 11. Look and feel

The companion UI spec, `2026-12-24-intakeink-ui-design.md`, covers every screen, component and animation, each based on real products in Refero **[Owner]**. Exact motion timing comes from Emil Kowalski's skills, because Refero shows still images. The rules below always apply.

- **The look is the owner's brand [Owner]:** bright yellow and black on white cards over a pale dotted canvas, Poppins headlines, Inter text, pill buttons. The shop's logo leads every client page; shops do not get their own colour in the pilot **[Call]**. Shop name in type if there is no logo.
- Labels, not placeholders. Inputs at least 16px so iPhones do not zoom. Correct keyboards for phone and dates. Zoom is never disabled.
- Press feedback on every button (100–160ms). Step changes under 300ms. The final tick is the only flourish. Nothing moves for people who ask for reduced motion.
- Works without a mouse, with a screen reader, and with typed signatures.
- **Images must look completely real, with no hint of AI [Owner].** In order of preference: the shop's own photos (studio, artists, real work); then licensed photographs by real photographers. If neither fits, the screen has no image, because every screen must work without one.
  - Never use a generated image to show the shop, its artists, its clients, tattoos, piercings or healing. Clients would take it as the shop's real work.
  - The brand's small flat icons may sit in the first and last headlines. Otherwise no illustrations, 3D renders, stock-looking smiles, plastic skin, fake ink or glossy gradients.
  - Photos stay natural: real light, real skin texture, no heavy filters. Anyone recognisable has agreed to be shown.
  - Images never slow the form: fixed space reserved, compressed, and none on the health, signing or payment steps.
- Nothing jumps while loading. The client page should be usable in under 2 seconds on mid-range 4G.
- Check worst cases: very long names, non-Latin names, a waiver several pages long, small screens, large text.

## 12. How it is made

- One Cloudflare Worker (TypeScript, Hono, server-rendered JSX) serving client pages, staff pages, webhooks and scheduled jobs. D1 for data, R2 for files. Workers Paid, about US$5 a month plus texts.
- `intakeink.com` for client links and public pages; `app.intakeink.com` for staff. The domain's DNS moves to Cloudflare.
- Staff login by Cloudflare Access with emailed one-time codes. The Worker verifies Access's signed token and matches the email to a staff row. This suits a hand-set-up shop; replace it before self-serve signup.
- Dependencies: Hono, the Stripe SDK, and a small library to verify the Access token. Telnyx by plain HTTP. A small generator for the QR code. Signature drawing is a small script of our own.
- Shop setup is a config file loaded by a script: details, branding, staff, questions, wording versions, deposit defaults, prep notes for each appointment type, age rules.
- Separate test and live environments. Test mode uses Stripe test keys and never sends real texts.
- Every row carries `shop_id`, so a second shop needs no rewrite.

**Main tables:** `shops`, `staff`, `appointments`, `clients` (one per appointment, with guardian fields), `content_versions`, `health_reviews`, `signed_records`, `shop_checks`, `deposits`, `refunds`, `stripe_events`, `sms_consents`, `sms_optouts`, `messages`, `access_log`.

**Testing:** automated tests for age rules, status, shop and artist separation, link expiry, double payment, double refund, repeated and out-of-order webhooks, STOP, quiet hours, retention and record hashing. Browser tests for the adult, flagged and guardian paths. Then real phones: opening a link from an Instagram DM on an iPhone and an Android, with Apple Pay and Google Pay.

## 13. Left to the builder

File layout, exact table columns, visual design within section 11, exact screen wording outside the legal text, and test tooling.

## 14. Needed from the shop

None of this blocks building with sample content. All of it blocks the first real client.

1. Current tattoo and piercing waivers, aftercare sheets, a short description of each procedure, and its own minor form for ear piercing. Also prep notes for each type (such as "eat first"), the photo ID and proof of relationship it accepts, and whether "If you're not sure, choose Yes and add a note" may appear above the health questions. We do not write waiver wording. We check the aftercare sheets against the by-law's Appendix A.
2. Deposit amounts, and the cancellation and reschedule rules.
3. Whether it has a Stripe account, and whether deposits go to the shop or to each artist. *This design assumes the shop.* If it has one, whether a second account under the same login is acceptable.
4. Legal name, business number, mailing address and contact, for Stripe and to register the texting number. Telnyx also wants a named contact, a live website or social page, a matching contact email, and public terms, privacy and sample consent pages, which we host. Approval can take from days to several weeks, so start early.
5. Minimum ages, and the ear-piercing guardian age.
6. Its inspector's answer on electronic records, printed records fixed into the bound book, and electronic guardian signatures. Ask now; the answer decides how much paper stays.
7. A printer staff can use from a phone.
8. Its logo, and 5 to 10 real photos of the studio, artists and work, with permission from anyone recognisable.
9. Its insurer's answer on ID copies, waiver wording, how long to keep records, and where data is stored.

## 15. Decided by the owner on 2026-12-24

- **Storage: Cloudflare only, for now.** Canadian storage through a second provider was considered (about US$30 a month in total instead of US$5) and not chosen. The closest rival does promise Canadian storage to Canadian shops, so revisit this if the shop or its insurer asks for it (section 14, item 9), and before the second shop, because moving real records later is harder.
- **Look and motion: the owner's own brand, with every page, component and animation based on Refero research.** The companion UI spec records both.

## Sources

- Winnipeg Body Modification By-law 40/2005: https://dmis.winnipeg.ca/ViewByLaw?bylawId=8330&version=C
- Privacy commissioners on driver's licences: https://www.priv.gc.ca/en/privacy-topics/sins-and-drivers-licences/drivers-licences/guide_edl/
- Manitoba personal services guideline: https://gov.mb.ca/health/publichealth/environmentalhealth/protection/docs/psf_guideline.pdf
- Personal Health Information Act (health card numbers): https://web2.gov.mb.ca/laws/statutes/ccsm/p033-5.php
- Limitations Act: https://web2.gov.mb.ca/laws/statutes/ccsm/l150.php
- Stripe card holds: https://docs.stripe.com/payments/place-a-hold-on-a-payment-method
- Google Maps Platform terms: https://cloud.google.com/maps-platform/terms
- Cloudflare D1 and R2 locations: https://developers.cloudflare.com/d1/configuration/data-location/ and https://developers.cloudflare.com/r2/reference/data-location/
- Telnyx toll-free requirements, including Canadian double opt-in: https://support.telnyx.com/en/articles/10729979-toll-free-verification-request-guide
- CASL information and consent rules (SOR/2012-36): https://gazette.gc.ca/rp-pr/p2/2012/2012-03-28/html/sor-dors36-eng.html
- Stripe on connecting existing accounts: https://docs.stripe.com/connect/oauth-standard-accounts
- Supabase regions and pricing: https://supabase.com/docs/guides/platform/regions and https://supabase.com/pricing
