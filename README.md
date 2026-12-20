# Chrypt website — GitHub Pages

This directory is intended to be its own GitHub repository. Only this website project needs to be published; the browser-extension repository does not need to be made public.

The GitHub Actions workflow in `.github/workflows/pages.yml` publishes `public/` to GitHub Pages whenever a commit is pushed to `main`.

## One-time setup from PowerShell (no administrator access needed)

Create a new **public** repository named `chrypt-website` at [github.com/new](https://github.com/new). Do not initialize it with a README, license, or `.gitignore`; the files are already in this directory. If that name is taken, choose another and use that name in the commands below.

Then open PowerShell and run these commands. Replace `<YOUR-GITHUB-USERNAME>` with your GitHub username:

```powershell
Set-Location "C:\Users\Family\Downloads\Chrypt\site"
git init -b main
git add .
git commit -m "Initial Chrypt website"
git remote add origin "https://github.com/<YOUR-GITHUB-USERNAME>/chrypt-website.git"
git push -u origin main
```

Git Credential Manager is included with the Git installation in this environment and should open a browser sign-in when you push. No GitHub CLI installation or administrator access is needed. If Git asks you to set a name/email, use the name and email you want associated with your commits:

```powershell
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

After the first push:

1. In the GitHub repository, open **Settings → Pages**.
2. Set the build/deployment source to **GitHub Actions** if it is not already selected.
3. Open **Actions** and wait for **Deploy Chrypt website** to finish.
4. The site will be available at `https://<your-github-username>.github.io/chrypt-website/`.

## Publishing future changes from PowerShell

Account, login, signup, verification, password recovery, and beta-key pages are generated from `scripts/render-account-pages.mjs`. Edit those templates, then run `node scripts/render-account-pages.mjs` before previewing. The Pages workflow also runs it before publishing, so all pages keep the same navigation. Shared session handling is in `public/auth.js`; page actions are in `public/account.js`. Configure the Worker email sender before publishing mandatory email verification; see `../license-api/EMAIL_SETUP.md`.

Edit files under `public/`, then run:

```powershell
Set-Location "$HOME\Downloads\Chrypt\site"
git add .
git commit -m "Update Chrypt website"
git push
```

GitHub Actions deploys the new version after each push. To view deployment status in PowerShell, open the repository's **Actions** page in your browser.

## Using your Freedomain.one subdomain

GitHub Pages supports custom domains when you can add the required DNS record. After the default GitHub Pages URL works:

1. Tell me the exact subdomain you want to use. Add it to `public/CNAME` as the only line (no `https://` or path); for example:

   ```powershell
   Set-Content -NoNewline -Path .\public\CNAME -Value "www.example.com"
   git add public/CNAME
   git commit -m "Set website custom domain"
   git push
   ```

2. In the repository, open **Settings → Pages → Custom domain** and enter the same hostname.
3. In Freedomain.one DNS, create a **CNAME** record for the subdomain pointing to `<your-github-username>.github.io` (do not include the repository name in the target). If the provider does not support CNAME records for that subdomain, GitHub Pages custom-domain hosting may not work with it.
4. Wait for DNS to update, then use **Settings → Pages → Enforce HTTPS** when GitHub makes it available.

## Before publishing

- Verify that `support@chrypt.work.gd` is monitored and “Chrypt Creators” is the intended public publisher name.
- Verify the privacy policy against the exact extension build and actual data practices. It states that processed content and passphrases are not sent to a Chrypt-operated server, history is plaintext in local extension storage, and Gmail attachments selected through Chrypt are encrypted before upload, and attachment-download keys remain only in memory.
- Keep `public/LICENSE` synchronized with the repository license if it changes.

The website is informational and the legal text is not legal advice. Have counsel review it for your jurisdiction and release.
