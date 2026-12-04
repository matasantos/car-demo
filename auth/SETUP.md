# Sign in with GitHub (test page)

`signin-edit.html` is a test page. `edit.html` is unchanged.

## 1. Cloudflare Worker
1. Workers & Pages > Create application > Start with Hello World! > Get started.
2. Name it `car-demo-auth` and Deploy.
3. Edit code: replace everything with `auth/worker.js`, then Deploy.
4. Note its `workers.dev` address.

## 2. GitHub App
Create at https://github.com/settings/apps/new
- Name: any free name.
- Homepage URL: `https://matasantos.github.io/car-demo/`
- Callback URL: `https://matasantos.github.io/car-demo/signin-edit.html`
- Expire user authorization tokens: leave selected.
- Webhook > Active: clear.
- Repository permissions > Contents: Read and write.
- Where can this GitHub App be installed: **Any account** if anyone besides you must sign in.

Then generate a client secret, note the Client ID, and install the app on **only** `car-demo`.

## 3. Worker settings
Settings > Variables and Secrets:

| Name | Type | Value |
| --- | --- | --- |
| `CLIENT_ID` | Text | GitHub App client ID |
| `CLIENT_SECRET` | Secret | GitHub App client secret |
| `ALLOWED_ORIGIN` | Text | `https://matasantos.github.io` |

Paste the secret only here. Never commit it.

## 4. Page settings
Fill in `clientId` and `authUrl` in `signin-config.js` and commit.

## Who can save
Only people with write access to the repository. The token is limited to what both the app and the user can do.
It is kept in the browser until it expires or Sign out is used: do not stay signed in on a shared computer.

## Official documentation
- https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app
- https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app
- https://developers.cloudflare.com/workers/configuration/environment-variables/
- https://developers.cloudflare.com/workers/configuration/secrets/
