# Local editor

Edits `cars.json` on GitHub with the sign-in Git already saved on this PC. No token box.

## Use
1. Clone the repository with Git (needs write access).
2. Double-click `local\edit.cmd`. The editor opens in the browser.
3. Keep the console window open while editing. Close it to stop.

## How it works
- The script asks Git for the credential (`git credential fill`) and keeps it. The browser never receives it.
- It listens on `localhost` only. The link carries a random key for that run, not the Git credential.
- It can only read and write `cars.json` on the `main` branch.

## If it does not start
- A script policy set by your organisation can block it.
- Scripts from a downloaded ZIP can be blocked; use `git clone` or `git pull`.

## Documentation
- https://git-scm.com/docs/git-credential
- https://docs.github.com/en/rest/repos/contents
- https://learn.microsoft.com/en-us/dotnet/fundamentals/runtime-libraries/system-net-httplistener
