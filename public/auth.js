(() => {
  "use strict";
  const API = "https://chrypt.frossdev.us/api";
  const STORAGE_KEY = "chryptAccountSession";
  const messages = {
    invalid_authorization:"This extension login request expired or was already used. Start login again from Chrypt.",
    device_in_use:"Your account is connected to another browser. Select Replace another signed-in device to move it here.",
    login_required:"Log in to your account to continue.",
    email_verification_required:"Verify your email address on the Account page before requesting a key.",
    invalid_email:"Enter a valid email address.",
    email_required:"Add an email address to your account before continuing.",
    email_already_verified:"Your email was already verified. Refresh your Account page.",
    invalid_account_password_length:"Use an account password between 8 and 256 characters.",
    invalid_account_credentials:"The account details are incorrect. Check your email, username, password or recovery code.",
    username_unavailable:"That account already exists. Log in or reset your password.",
    email_unavailable_for_account:"That email address is already linked to an account. Log in or use Forgot password.",
    email_unavailable:"Email verification is not configured yet. Please try again once Chrypt's email sender is connected.",
    email_delivery_failed:"The email could not be sent. Try again later from your Account page.",
    invalid_email_link:"This email link is invalid, expired, already used, or belongs to another account. Request a new link or log into the matching account.",
    too_many_attempts:"Too many attempts. Wait before trying again; email limits reset hourly.",
    accounts_unavailable:"Accounts are temporarily unavailable. Try again later.",
    invalid_recovery_password:"Enter the original recovery password for your existing product key.",
    browser_key_assigned:"This browser's key is linked to another account. Log into that account to retrieve it.",
    beta_closed:"New free beta keys are currently paused. Existing keys still work.",
    beta_unavailable:"Free beta keys are temporarily unavailable. Try again later.",
    invalid_browser_id:"Your browser identifier is invalid. Reload this page and try again.",
    invalid_existing_key:"Enter a valid existing Chrypt beta key, or leave that field empty to claim your account's key.",
    website_only:"Open this form on chrypt.work.gd and try again.",
  };
  let session = null;
  let expiryTimer;

  function user() {
    return session ? {username:session.username,email:session.email || null,emailVerified:Boolean(session.emailVerified)} : null;
  }

  function setSession(value) {
    clearTimeout(expiryTimer);
    session = value;
    try {
      if (value) sessionStorage.setItem(STORAGE_KEY,JSON.stringify(value));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch { /* The page controller explains blocked tab storage before login. */ }
    render();
    if (value) expiryTimer = setTimeout(() => setSession(null),Math.max(0,value.expiresAt-Date.now()));
    dispatchEvent(new CustomEvent("chrypt-account-changed",{detail:{loggedIn:Boolean(value),emailVerified:Boolean(value?.emailVerified)}}));
  }

  function render() {
    document.querySelectorAll("[data-logged-in]").forEach(node => { node.hidden = !session; });
    document.querySelectorAll("[data-logged-out]").forEach(node => { node.hidden = Boolean(session); });
    document.querySelectorAll("[data-verified-only]").forEach(node => { node.hidden = !session?.emailVerified; });
    document.querySelectorAll("[data-unverified-only]").forEach(node => { node.hidden = Boolean(session?.emailVerified); });
    document.querySelectorAll("[data-account-name]").forEach(node => { node.textContent = session?.email || session?.username || ""; });
  }

  async function request(path,body = {},authenticated = true) {
    const token = session?.token;
    if (authenticated && (!token || session.expiresAt <= Date.now())) {
      setSession(null);
      throw new Error(messages.login_required);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),15000);
    try {
      const response = await fetch(`${API}/${path}`,{method:"POST",signal:controller.signal,
        headers:{"content-type":"application/json",...(authenticated?{authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)});
      const result = await response.json();
      if (authenticated && session?.token !== token) throw new Error("Your account changed while this request was running. Try again.");
      if (!response.ok) {
        if (response.status === 401 && authenticated) setSession(null);
        const error = new Error(messages[result.error] || "The request could not be completed. Try again.");
        error.code = result.error;
        throw error;
      }
      return result;
    } catch(error) {
      if (controller.signal.aborted) throw new Error("The request timed out. Try again.");
      throw error;
    } finally { clearTimeout(timer); }
  }

  function accept(result) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(result.token) || !Number.isFinite(result.expiresAt) || result.expiresAt <= Date.now()) throw new Error("The server returned an invalid session. Log in again.");
    setSession({token:result.token,expiresAt:result.expiresAt,username:result.username,email:result.email || null,emailVerified:Boolean(result.emailVerified)});
  }

  async function refresh() {
    const token = session?.token;
    const result = await request("account/session");
    if (session?.token === token) setSession({...session,...result});
    return user();
  }

  async function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || !/^[A-Za-z0-9_-]{43}$/.test(saved.token) || !Number.isFinite(saved.expiresAt) || saved.expiresAt <= Date.now()) return setSession(null);
      session = saved;
      await refresh();
    } catch { setSession(null); }
  }

  function storageAvailable() {
    try { sessionStorage.setItem("chryptStorageCheck","1"); sessionStorage.removeItem("chryptStorageCheck"); return true; }
    catch { return false; }
  }

  async function logout() { await request("account/logout"); setSession(null); }
  globalThis.ChryptAccount = {request,accept,refresh,logout,user,isLoggedIn:() => Boolean(session),isVerified:() => Boolean(session?.emailVerified),storageAvailable,ready:restore()};
})();
