# Vercel deployments

The project is linked to Vercel (project `music-theory-master`) from the
`cbenz/music-theory-master` GitHub repository.

## Environments

- **Production** tracks `main`. Every push to `main` creates a production
  deployment at <https://music-theory-master.vercel.app>.
- **Preview** tracks every other branch automatically (for example
  `v2-integration`, `v3-integration` or `cbenz/follow-ups`). Pushing a branch or
  opening a PR creates a preview deployment.
- Vercel Authentication is **disabled** for previews, and password protection
  is off. Preview deployments are therefore public and shareable without a
  Vercel login. Git fork protection stays enabled.

Each Git branch automatically gets a stable branch URL:
`https://music-theory-master-git-<sanitized-branch>-<hash>-christophe-benzs-projects.vercel.app`
(the hash appears when the DNS label would exceed 63 characters). Each
deployment also has a unique `music-theory-master-<hash>-christophe-benzs-projects.vercel.app`
URL.

## Named environments and custom URLs

The team is on the Vercel **Hobby** plan:

- Custom Environments (`staging`, `qa`, etc. with branch matching and a
  persistent `music-theory-master-env-<slug>-...vercel.app` URL) require a Pro
  or Enterprise plan and can only be created from the dashboard. The CLI can
  list them (`vercel environments list`) but not create them.
- A persistent custom domain per branch (for example
  `integration.example.com`) is available on all plans but requires a domain
  owned by the project, assigned in **Settings → Domains → Edit → Preview → Git
  Branch**.

Without either, the automatic preview branch URL above is the public URL.
`vercel alias set <deployment> <alias>.vercel.app` can attach a nicer alias
manually, but it does not follow later deployments on that branch.

## Commands

```sh
vercel link --project music-theory-master
vercel ls
vercel project protection status music-theory-master --json
vercel environments list
```
