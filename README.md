# Chrypt website source

The website and backend are deployed together to one Cloudflare Worker at https://chrypt.frossdev.us. This repository stores frontend source only; GitHub Pages is disabled.

Edit account page templates in scripts/render-account-pages.mjs and browser logic in public/. The public-assets.json manifest is the explicit upload allowlist. Backend code, SQL, credentials, source maps and deployment configuration must never be added to that list.

From the sibling license-api directory, run:

    wrangler deploy --keep-vars

Wrangler renders the pages, copies only approved assets into its generated .site-assets directory, and deploys both the server and website. See ../license-api/HOSTING.md for routing, security tests and migration details.
