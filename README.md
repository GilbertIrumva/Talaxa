# Talaxa website

The complete source code of the Talaxa website, ready to deploy to www.talaxaglobal.com.

The files in `public/` are byte-for-byte the same as the live Artifact on 28 December 2026 (version `1798482021-5f5a`): https://claude.ai/artifact/95BUcBpD2iodKz4DQJSqoL

## Before launch: things that need you

The website is exported as it is, including the parts that are not finished. Search for `TODO` to find most of them.

1. **Email delivery needs setup.** Verify a sending domain in Resend, then set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in Vercel (see "Contact form").
2. **Privacy policy:** complete the highlighted parts of `privacy.html` and have it reviewed.
3. **Registration:** add the exact registered name and number to `about.html`.
4. **Complaints contact:** add the confidential contact's name to `accountability.html`.
5. **Worker application form:** link to Talaxa's own form in `workers.html`.
6. **Photos and logos:** confirm that each person agrees to appear on this website, and that each company agrees to its logo being shown.

## Technology

| Part | Used |
| --- | --- |
| Pages | Plain HTML, nine pages |
| Styling | One CSS file, no framework |
| Behaviour | One JavaScript file, no libraries |
| Email | Vercel function, delivered by Resend |
| Icons | SVG inside the pages. Social media icons are from Bootstrap Icons (MIT licence) |
| Fonts | Montserrat and Lato, loaded from Google Fonts |
| Tools | Node.js 22 or later, for the local server and build. No npm packages |

This was never a React, Next.js or TypeScript project, so there are no components or framework settings to export.

## Folders

```
Talaxa-Website-Source-Code/
  public/                The website, exactly as in the Artifact
    index.html           Home
    services.html        Services and prices
    how-it-works.html    How it works
    workers.html         For workers
    universities.html    Universities
    about.html           About
    accountability.html  Accountability
    contact.html         Request form
    privacy.html         Privacy
    styles.css           All styling, for desktop and phone
    script.js            Phone menu and request form
    images/              Photos, logos and the browser icon
  api/
    contact.js           Validates requests and sends them through Resend
  scripts/
    build.js             Checks links and files, then creates dist/
    serve.js             Local web server
  generator/build.py     Optional: the script that first wrote the nine pages
  fonts/                 Optional: copies of the two fonts
  ORIGINAL-FILES.sha256  Fingerprints of the 36 original files
  package.json           Commands
  package-lock.json      Lock file (there are no packages)
  vercel.json            Vercel settings
  .env.example           Optional settings
  .gitignore
```

`scripts/`, `package.json`, `vercel.json`, `.env.example`, `.gitignore`, `fonts/` and this README were added for this export. They were not in the Artifact.

## Run it on your computer

Install Node.js 22 or later from https://nodejs.org, open a terminal in this folder, then:

```
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Shows the website from `public/`. Refresh the browser to see a change |
| `npm run check` | Checks that no file or link is missing |
| `npm run build` | Checks, then creates the finished website in `dist/` |
| `npm test` | Tests contact request validation and delivery behavior |
| `npm start` | Shows the finished website from `dist/` |

If port 3000 is busy, set another one with the `PORT` environment variable.

## Settings

`SITE_URL` is optional for builds. Email delivery requires both Resend settings. For local testing, copy `.env.example` to `.env`; `npm run dev` loads it.

| Name | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Secret API key used by the server-side email function |
| `RESEND_FROM_EMAIL` | Sender address on a domain verified in Resend |
| `SITE_URL` | `https://www.talaxaglobal.com`. Makes the sharing image work on social media |

Set the email values in Vercel's Environment Variables for deployment. For local testing, put them in `.env`; never put the API key in a public file or commit it.

## Contact form

The contact page posts to the server-side `/api/contact` function. It sends requests to `info@generationaid.org` through Resend and uses the submitter's email as the reply-to address. The Resend API key is never exposed to the browser.

1. In Resend, verify a domain you control and create an API key that can send email.
2. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in Vercel. The sender address must use the verified domain.
3. Deploy or redeploy the site, then submit a test request and confirm it arrives at info@generationaid.org.

The form collects personal details, including school results. The privacy policy identifies Resend as the email delivery provider and should be reviewed before launch.

## Deploy to Vercel

1. Put this folder in a private GitHub repository. `package.json` must be at the top level.
2. In Vercel, choose **Add New > Project** and import the repository. `vercel.json` already sets the build command and the `dist` output folder.
3. Add `RESEND_API_KEY`, `RESEND_FROM_EMAIL` and `SITE_URL` under **Environment Variables**. Deploy.
4. Test every page and send a form on the vercel.app address.
5. In the project, open **Settings > Domains** and add `www.talaxaglobal.com` and `talaxaglobal.com`. Make the first one the main address and redirect the other to it.
6. Vercel shows the DNS records to add. Copy them into the DNS settings where the domain was bought. Do not delete existing email (MX) records.
7. Wait until Vercel shows the domain as valid. It then adds the security certificate.

A setting changed in Vercel takes effect only after a new deployment.

Vercel's free Hobby plan is for non-commercial personal use only. Talaxa sells services, so it needs the Pro plan: https://vercel.com/docs/limits/fair-use-guidelines

Without GitHub: run `npx vercel` in this folder for a test address, then `npx vercel --prod`.

**Other hosts:** `dist/` contains the static pages only. The contact form also needs the server-side `api/contact.js` function and the two Resend environment variables; configure an equivalent serverless function on your host or deploy to Vercel.

**Shorter addresses:** pages use addresses such as `/services.html`, as in the Artifact. To use `/services` on Vercel, add `"cleanUrls": true` to `vercel.json`.

## External services

| Service | Used for | Needed |
| --- | --- | --- |
| Google Fonts | Montserrat and Lato | Yes, unless you use the copies in `fonts/` |
| Resend | Delivering contact requests to Generation Aid | Yes, with a verified sender domain and API key |
| LinkedIn, Facebook, Instagram, X, YouTube, generationaid.org, UNHCR report | Ordinary links | No setup |

There is no analytics, database, login or payment.

## Claude

The website does not depend on Claude. The only trace is a `<meta name="claude:search">` description near the top of each page. Browsers ignore it, and you can delete it.

## Fonts

To stop using Google Fonts, copy `fonts/` into `public/`. Then, in each page, replace the `fonts.googleapis.com` line with `<link rel="stylesheet" href="fonts/fonts.css">`. The copies cover Latin letters only. Both fonts use the SIL Open Font License, included in the folder.

## Changing the website

Edit the files in `public/`. The header and footer are repeated in each page, so change them in all nine.

You can edit `generator/build.py` instead and run `python3 generator/build.py`. It **overwrites all nine pages**, so choose one way and keep to it.

To compare `public/` with the original on Mac or Linux: `cd public && shasum -a 256 -c ../ORIGINAL-FILES.sha256`
