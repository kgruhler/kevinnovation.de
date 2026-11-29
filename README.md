# kevinnovation.de

Personal website of Kevin Paul – DevOps engineer & developer tools.
Plain HTML/CSS/JS, no build step, no third-party fonts or scripts. Hosted on GitHub Pages.
Visitor statistics: self-hosted Umami on the home server, exposed via Tailscale Funnel (only /script.js and /api/send) (cookieless, no IPs stored).

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000  (append ?static for a preview without animations)
```

## To do

- Résumé is intentionally not published (private data) – the button opens an email request.
- [ ] Set up the mailbox `kevin@kevinnovation.de`, then switch the contact address back from the interim `kevin.paul@tuta.io`

## Deploy (GitHub Pages)

1. Settings → Pages → branch `main`, folder `/` – custom domain `kevinnovation.de` (already in `CNAME`)
2. DNS at netcup for kevinnovation.de:
   - A `@` → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 (remove the old 46.38.243.234)
   - CNAME `www` → `kgruhler.github.io.`
3. Once DNS resolves: enable “Enforce HTTPS”
