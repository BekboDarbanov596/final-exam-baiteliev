# JaryqOff

A community dashboard for reporting electricity, water, and heating outages in villages across Chui Region, Kyrgyzstan.

| Exam card | Assignment |
| --- | --- |
| Student | Bayaman Baiteliev |
| Project | 3 · JaryqOff |
| Theme | Pastel School · soft purple and pink |
| Area | Villages in Chui Region |
| Special rule | Any outage at a hospital or school is urgent |

**Live app:** [Open JaryqOff](https://bekbodarbanov596.github.io/final-exam-baiteliev/)

## Business rules

- Choose a village and a utility, then enter the number of hours without service. Decimal values and zero are valid. Negative hours are rejected before saving.
- Electricity or water reports become **Urgent** when the outage lasts more than four hours. Exactly four hours is **Normal**.
- Heating outages of any duration are **Urgent**. Checking **Hospital or school affected** also makes the report **Urgent**, even at zero hours.
- The dashboard adds all reported hours for each village and sorts the villages from highest to lowest total.

`logic.js` contains the rules. `app.js` handles the form and dashboard, and `outages-api.js` handles storage.

## Run and test

```sh
python3 -m http.server 8000
node --test
```

Open [the local app](http://localhost:8000). To try the form without writing to the shared database, clear the two settings in a local copy of `config.js`. The app labels the browser-only mode on the page.

## Database and publishing

The deployed app uses the Supabase project `jaryqoff-baiteliev`. To deploy another copy:

1. Create a Supabase project and run [schema.sql](schema.sql) in its SQL editor. The schema enables row-level security and allows anonymous visitors to read and create reports.
2. Copy the Project URL and publishable key (`sb_publishable_…`) into [config.js](config.js). Only the publishable key belongs in this file.
3. Push the files to the public `final-exam-baiteliev` repository, then choose **Settings → Pages → Deploy from a branch → main → /(root)**.
4. Verify the deployed URL and update the link at the top of this README.

[Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys) · [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## AI log

Prompts condensed from the exam handout and the selected student card:

1. Build and deploy the assigned web app with a database and keep the business rules in `logic.js`.
2. Use the JaryqOff variant for Bayaman Baiteliev, with Chui villages and a pastel purple and pink theme.
3. Make outages longer than four hours, all heating outages, and outages affecting a hospital or school urgent. Sort villages by total reported hours.

The assistant initially tried to install the latest Chromium from Playwright. That release did not support the Mac's OS version, so the browser test was switched to a compatible release.
