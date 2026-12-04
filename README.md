# Car list demo

Two static pages sharing one JSON "database" in a GitHub repository.

| File | Purpose |
|---|---|
| `index.html` | Shows the data |
| `edit.html` | Changes colour and price, requests a change |
| `cars.json` | The data (fictitious cars and prices) |
| `common.js` | Repository settings and data loading |
| `style.css` | Styling |
| `.github/` | Workflow, script and list of editors that apply changes |

## Publish

1. Create a **public** repository (e.g. `car-demo`) and push these files to `main`.
2. Repository **Settings > Pages > Build and deployment**: Source = *Deploy from a branch*, branch `main`, folder `/ (root)`, **Save**.
3. Open `https://<user>.github.io/<repo>/`.

With a custom domain, set `owner` and `repo` in `common.js`.

## How saving works

1. The edit page opens a pre-filled GitHub issue describing the change.
2. The editor signs in to GitHub (the browser keeps that session) and submits it.
3. The `Apply car change` workflow checks the author, validates the values, commits `cars.json`, replies and closes the issue.

No tokens or passwords are handled by the pages.

## Who can edit

Add GitHub usernames to `.github/editors.json`. Editors need a GitHub account but **no** access to the repository.

## Limits

- Demo only. The data and the change requests are public.
- Anyone can open a request; only those from listed editors are applied.
- Saving is not instant: the workflow has to run.
- Unauthenticated API reads are limited to 60 per hour per IP address. Beyond that the pages show the published copy, which may be behind.
- Each change has an issue and a commit, so there is a history and a way to roll back.

## Official documentation used

- https://docs.github.com/en/rest/repos/contents
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue
- https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow
- https://docs.github.com/en/rest/pages/pages
