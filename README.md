# Car list demo

Two static pages sharing one JSON "database" in a GitHub repository.

| File | Purpose |
|---|---|
| `index.html` | Shows the data |
| `edit.html` | Changes colour and price, saves as a commit |
| `cars.json` | The data (fictitious cars and prices) |
| `common.js` | Repository settings and GitHub API calls |
| `style.css` | Styling |

## Publish

1. Create a **public** repository (e.g. `car-demo`) and push these files to `main`.
2. Repository **Settings > Pages > Build and deployment**: Source = *Deploy from a branch*, branch `main`, folder `/ (root)`, **Save**.
3. Open `https://<user>.github.io/<repo>/`.

With a custom domain, set `owner` and `repo` in `common.js`.

## Token for saving

GitHub **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**:
set an expiration, **Only select repositories** (this one), repository permission **Contents: Read and write**.
Paste it into the edit page the first time you save. With *Remember on this device* ticked it is stored in that browser (use **Forget token** to remove it). Never commit it. Revoke it after the demo.

## Limits

- Demo only: no user accounts. Anyone can read the data; saving needs a token with write access.
- Unauthenticated API reads are limited to 60 per hour per IP address. Beyond that the pages show the published copy, which may be behind.
- Each save is a commit, so the history of `cars.json` is the audit trail and rollback.

## Official documentation used

- https://docs.github.com/en/rest/repos/contents
- https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
