import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../public/",import.meta.url));
const release="20261221b";
const store="https://chromewebstore.google.com/detail/chrypt/nckjmdcjpeohfgobghkmcmellbpiknni";
const accountPages=["account.html","login.html","signup.html","verify-email.html","forgot-password.html","reset-password.html","authorize.html"];
const links=[["index.html","Home"],["privacy.html","Privacy"],["terms.html","Terms"],[store,"Chrome Web Store"],["account.html","Account"]];
function nav(page){
  const active=accountPages.includes(page)?"account.html":page;
  return `<header class="site-header">
    <nav class="nav wrap" aria-label="Main navigation">
      <a class="brand" href="index.html?v=${release}"><img class="brand-mark" src="icon48.png" alt=""><span>Chrypt</span></a>
      <div class="nav-links">
${links.map(([href,label])=>`        <a href="${href.startsWith("https:")?href:href+"?v="+release}"${active===href?' aria-current="page"':''}>${label}</a>`).join("\n")}
      </div>
    </nav>
  </header>`;
}
const recovery=`<section data-recovery-result hidden class="recovery-card">
  <h2>Save your account recovery code</h2>
  <p>Shown once. Keep it safe as another way to recover your account.</p>
  <label for="account-issued-recovery">Account recovery code</label>
  <input id="account-issued-recovery" readonly autocomplete="off" spellcheck="false">
  <button id="account-copy-recovery" class="button button-secondary" type="button">Copy recovery code</button>
</section>`;
const passwordFields=`<label for="account-password">Password (8–256 characters)</label>
  <input id="account-password" type="password" required minlength="8" maxlength="256" autocomplete="new-password">
  <label for="account-confirm">Confirm password</label>
  <input id="account-confirm" type="password" required minlength="8" maxlength="256" autocomplete="new-password">`;
const definitions={
  "authorize.html":{kind:"authorize",title:"Connect Chrypt",intro:"Log in to connect your Chrypt account to this browser extension.",content:`
    <p data-logged-out><a class="button button-primary" href="login.html?next=authorize">Log in to continue</a></p>
    <section data-logged-in hidden><p>Continue as <strong data-account-name></strong>.</p>
      <p data-unverified-only><a href="account.html">Verify your email address in Account settings first</a>.</p>
      <div data-verified-only hidden><p>This lets the Chrypt extension use your account on this browser. Your password stays on this website.</p>
      <label><input id="replace-device" type="checkbox" style="width:auto"> Replace another signed-in device, if needed</label>
      <button id="connect-extension" class="button button-primary" type="button" disabled>Connect extension</button></div>
    </section>`},
  "login.html":{kind:"login",title:"Log in",intro:"Log in with your email address. Existing accounts can still use their username.",content:`
    <form id="login-form" method="post" data-logged-out>
      <label for="login-identity">Email address or existing username</label>
      <input id="login-identity" required maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false">
      <label for="login-password">Password</label>
      <input id="login-password" type="password" required minlength="8" maxlength="256" autocomplete="current-password">
      <button class="button button-primary" data-submit type="submit" disabled>Log in</button>
    </form>
    <p data-logged-in hidden>You are logged in as <strong data-account-name></strong>. <a href="account.html">Open your account</a>.</p>
    <p><a href="signup.html">Create an account</a> · <a href="forgot-password.html">Forgot password?</a></p>`},
  "signup.html":{kind:"signup",title:"Create your account",intro:"Use an email address you can access. Verify it before claiming a free beta key.",content:`
    <form id="signup-form" method="post" data-logged-out>
      <label for="signup-email">Email address</label>
      <input id="signup-email" type="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false">
      ${passwordFields}
      <button class="button button-primary" data-submit type="submit" disabled>Create account</button>
    </form>
    <section id="signup-success" hidden><h2>Check your inbox</h2><p>A verification link has been requested for your email. Use it to verify your account before getting a key.</p></section>
    ${recovery}
    <p><a href="account.html" data-logged-in hidden>Continue to your account</a></p>
    <p>Already registered? <a href="login.html">Log in</a>.</p>`},
  "account.html":{kind:"account",title:"Your account",intro:"Manage email verification and access your beta key.",content:`
    <section data-logged-out><p>Log in to manage your account.</p><p class="account-actions"><a class="button button-primary" href="login.html">Log in</a><a class="button button-secondary" href="signup.html">Create account</a></p></section>
    <section data-logged-in hidden>
      <p>Logged in as <strong data-account-name></strong>.</p>
      <p id="resume-extension" hidden><a href="authorize.html">Continue extension login</a></p>
      <p>Email: <strong id="account-email-display"></strong></p>
      <p data-verified-only hidden>Your email address is verified. Open the Chrypt extension and choose <strong>Log in to Chrypt</strong> to connect it.</p>
      <div data-unverified-only><p>Verify your email address before requesting a key.</p>
        <button id="resend-verification" class="button button-secondary" type="button">Resend verification email</button>
        <details id="email-enrollment"><summary>Add or correct your unverified email address</summary>
          <form id="email-form" method="post">
            <label for="account-email">Email address</label><input id="account-email" type="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false">
            <label for="email-password">Current password</label><input id="email-password" type="password" required minlength="8" maxlength="256" autocomplete="current-password">
            <button class="button button-primary" data-submit type="submit" disabled>Save email and send verification</button>
          </form>
        </details>
      </div>
      <p><a href="forgot-password.html">Reset account password</a> · <a href="reset.html">Reset active extension installation</a></p>
      <button id="account-logout" class="button button-secondary" type="button">Log out</button>
      <button id="disconnect-extension" class="button button-secondary" type="button">Disconnect extension device</button>
    </section>`},
  "verify-email.html":{kind:"verify",title:"Verify your email",intro:"Confirm the email address for your Chrypt account.",content:`
    <p data-logged-out>Log into the account that requested this email, then return here to verify it.</p>
    <p data-logged-out><a class="button button-primary" href="login.html?next=verify">Log in to verify</a></p>
    <p data-logged-in hidden>Logged in as <strong data-account-name></strong>.</p>
    <button id="verify-email" class="button button-primary" type="button" disabled>Verify email</button>
    <p><a href="account.html">Open account settings</a> · <a href="beta.html">Get your beta key</a></p>`},
  "forgot-password.html":{kind:"forgot",title:"Recover your account",intro:"Request a password reset link at the email address linked to your account.",content:`
    <form id="forgot-form" method="post">
      <label for="forgot-email">Email address</label><input id="forgot-email" type="email" required maxlength="254" autocomplete="email" autocapitalize="none" spellcheck="false">
      <button class="button button-primary" data-submit type="submit" disabled>Send reset link</button>
    </form>
    <details><summary>Use an account recovery code instead</summary>
      <form id="recovery-form" method="post">
        <label for="recovery-identity">Email address or existing username</label><input id="recovery-identity" required maxlength="254" autocomplete="username" autocapitalize="none" spellcheck="false">
        <label for="recovery-code">Account recovery code</label><input id="recovery-code" required maxlength="80" autocomplete="off" spellcheck="false">
        <label for="recovery-password">New password (8–256 characters)</label><input id="recovery-password" type="password" required minlength="8" maxlength="256" autocomplete="new-password">
        <label for="recovery-confirm">Confirm new password</label><input id="recovery-confirm" type="password" required minlength="8" maxlength="256" autocomplete="new-password">
        <button class="button button-primary" data-submit type="submit" disabled>Recover account</button>
      </form>
    </details>
    ${recovery}
    <p><a href="login.html">Back to login</a> · <a href="account.html">Open your account</a></p>`},
  "reset-password.html":{kind:"reset-password",title:"Reset your password",intro:"Choose a new account password. Your product key and its separate recovery password will stay the same.",content:`
    <form id="reset-password-form" method="post">
      ${passwordFields}
      <button class="button button-primary" data-submit type="submit" disabled>Reset password</button>
    </form>
    ${recovery}
    <p><a href="forgot-password.html">Request another reset link</a> · <a href="account.html">Open your account</a></p>`},

};

for(const [page,definition] of Object.entries(definitions)){
  const scripts=definition.kind==="beta"?["auth.js","beta-identity.js","beta.js"]:["auth.js","account.js"];
  writeFileSync(root+page,`<!doctype html>
<!-- Generated by scripts/render-account-pages.mjs. -->
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; connect-src https://chrypt.frossdev.us; style-src 'self' 'unsafe-inline'; img-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'">
  <meta name="referrer" content="no-referrer"><meta name="robots" content="noindex, follow">
  <title>${definition.title} — Chrypt</title>
  <link rel="canonical" href="https://chrypt.frossdev.us/${page}"><link rel="icon" href="icon48.png" type="image/png">
  <link rel="stylesheet" href="styles.css?v=${release}">
</head><body data-page="${definition.kind}">
  ${nav(page)}
  <main class="license-form">
    <div class="eyebrow" style="color:#a5b4fc">Chrypt beta</div>
    <h1 style="font-size:clamp(2.4rem,7vw,4rem)">${definition.title}</h1>
    <p>${definition.intro}</p>
    ${definition.content}
    <p id="account-status" role="status" aria-live="polite"></p>
    <noscript><p>Enable JavaScript to use account and key forms.</p></noscript>
    <p><a href="privacy.html">Privacy policy</a> · <a href="terms.html">Terms of use</a></p>
  </main>
${scripts.map(script=>`  <script src="${script}?v=${release}" defer></script>`).join("\n")}
</body></html>
`.replace(/[ \t]+\n/g,"\n"));
}
for(const page of ["index.html","privacy.html","terms.html","reset.html"]){
  if(!existsSync(root+page))continue;
  let html=readFileSync(root+page,"utf8");
  html=html.replace(/<header class="site-header">[\s\S]*?<\/header>/,nav(page));
  html=html.replace(/\?v=2026122[01][a-z]/g,"?v="+release);
  writeFileSync(root+page,html);
}
console.log("Rendered account pages, beta page, and consistent shared navigation.");

for(const page of ['beta.html','reset.html']){writeFileSync(root+page,'<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=account.html"><title>Chrypt account</title></head><body><p><a href="account.html">Open your Chrypt account</a></p></body></html>\n');}
