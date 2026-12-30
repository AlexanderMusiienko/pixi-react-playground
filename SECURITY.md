# Security Policy

## Supported versions

This is a learning project with no releases. Only the latest `main` branch
gets security fixes.

| Version         | Supported |
| --------------- | --------- |
| `main` (latest) | ✅        |
| anything older  | ❌        |

## Reporting a vulnerability

**Please don't open a public issue, PR or discussion for a security problem.**
Report it privately through GitHub instead:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability**
   ([direct link](https://github.com/AlexanderMusiienko/pixi-react-playground/security/advisories/new)).
3. Describe the problem, how to reproduce it, and what an attacker could do
   with it. A proof of concept helps but isn't required.

Only the maintainer can see the report.

## What happens next

- You'll get an answer within **7 days**.
- If the report is confirmed, a fix is aimed for within **30 days**,
  depending on how serious it is. You'll be kept updated in the advisory.
- Once it's fixed, a GitHub Security Advisory is published, and you're
  credited unless you'd rather not be.

## In scope

- The code in this repository: the game (`src/`), its build setup and the
  GitHub Actions workflows (`.github/`).
- Dependencies, when the way this project uses them makes a known
  vulnerability exploitable here.

## Out of scope

- Vulnerabilities in a dependency itself, with no impact on this project:
  report them to that project. Dependabot already tracks known ones here.
- Problems that need a compromised machine or browser to begin with.
- Missing security headers or similar on a local dev server (`npm run dev`).

## How this repository is protected

- **CodeQL code scanning** runs on every pull request and on `main`.
- **Dependabot** alerts on vulnerable dependencies, opens security fixes, and
  proposes weekly updates (`.github/dependabot.yml`).
- **Secret scanning with push protection** blocks pushes that contain keys or
  tokens.
- **A ruleset on `main`**: changes go in only through a pull request, and only
  once the tests and code scanning pass. Force-pushing and deleting `main` are
  blocked.
