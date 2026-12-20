(() => {
  "use strict";
  const API = "https://chrypt-license.elisha87654321.workers.dev";
  const STORAGE_KEY = "chryptAccountSession";
  const $ = id => document.getElementById(id);
  const messages = {
    login_required: "Log in to your account before requesting a product key.",
    invalid_username: "Use a username of 3–40 letters, numbers, dots, underscores or hyphens, starting with a letter or number.",
    invalid_account_password_length: "Use an account password between 16 and 256 characters.",
    username_unavailable: "That username is unavailable. Try logging in or choose another username.",
    invalid_account_credentials: "The account details are incorrect. Check your username and password or recovery code.",
    too_many_attempts: "Too many attempts. Wait at least 15 minutes before trying again; hourly limits may take longer.",
    accounts_unavailable: "Accounts are temporarily unavailable. Please try again later.",
    invalid_recovery_password: "Enter the original recovery password for your existing product key.",
    browser_key_assigned: "This browser's key is linked to another account. Log in to that account to retrieve it.",
    beta_closed: "New free beta keys are currently paused. Existing keys still work.",
    beta_unavailable: "Free beta keys are temporarily unavailable. Please try again later.",
    invalid_browser_id: "Your browser identifier is invalid. Reload this page and try again.",
    invalid_existing_key: "Enter a valid existing Chrypt beta key, or leave that field empty to claim your account's key.",
    website_only: "Open this form on chrypt.work.gd and try again.",
  };
  let session = null;
  let expiryTimer;
  let mode = "login";
  let busy = false;

  function setSession(value) {
    clearTimeout(expiryTimer);
    session = value;
    try {
      if (value) sessionStorage.setItem(STORAGE_KEY,JSON.stringify(value));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch { /* Login still works in memory when tab storage is blocked. */ }
    $("account-gate").hidden = Boolean(value);
    $("account-session").hidden = !value;
    $("key-section").hidden = !value;
    $("account-name").textContent = value?.username || "";
    $("account-recovery-result").hidden = true;
    $("account-issued-recovery").value = "";
    $("account-form").reset();
    if (value) expiryTimer = setTimeout(() => {
      setSession(null);
      $("account-status").textContent = "Your session expired. Log in again to access your key.";
    },Math.max(0,value.expiresAt-Date.now()));
    dispatchEvent(new CustomEvent("chrypt-account-changed",{detail:{loggedIn:Boolean(value)}}));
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
      const response = await fetch(`${API}/${path}`,{
        method:"POST",signal:controller.signal,
        headers:{"content-type":"application/json",...(authenticated?{authorization:`Bearer ${token}`}:{})},
        body:JSON.stringify(body),
      });
      const result = await response.json();
      if (authenticated && session?.token !== token) throw new Error("Your account changed while this request was running. Try again.");
      if (!response.ok) {
        if (response.status === 401 && authenticated) {
          setSession(null);
          $("account-status").textContent = messages.login_required;
        }
        throw new Error(messages[result.error] || "The request could not be completed. Please try again.");
      }
      return result;
    } catch(error) {
      if (controller.signal.aborted) throw new Error("The request timed out. Try again; your account will keep its existing key.");
      throw error;
    } finally { clearTimeout(timer); }
  }

  function chooseMode(value) {
    if (busy) return;
    mode = value;
    $("account-password").value = $("account-confirm").value = $("account-recovery-code").value = "";
    $("account-confirm-field").hidden = mode === "login";
    $("account-confirm").required = mode !== "login";
    $("account-recovery-field").hidden = mode !== "recover";
    $("account-recovery-code").required = mode === "recover";
    $("account-password").autocomplete = mode === "login" ? "current-password" : "new-password";
    $("account-password-label").textContent = mode === "recover" ? "New account password (16–256 characters)" : "Account password (16–256 characters)";
    $("account-submit").textContent = mode === "login" ? "Log in" : mode === "signup" ? "Create account" : "Reset account password";
    document.querySelectorAll("[data-account-mode]").forEach(button => button.setAttribute("aria-pressed",String(button.dataset.accountMode === mode)));
    $("account-status").textContent = "";
  }

  document.querySelectorAll("[data-account-mode]").forEach(button => button.addEventListener("click",() => chooseMode(button.dataset.accountMode)));
  $("account-form").addEventListener("submit",async event => {
    event.preventDefault();
    if (busy) return;
    const username = $("account-username").value.trim();
    const password = $("account-password").value;
    if (mode !== "login" && password !== $("account-confirm").value) {
      $("account-status").textContent = "The account passwords do not match.";
      return;
    }
    busy = true;
    $("account-submit").disabled = true;
    $("account-status").textContent = "Connecting to your account…";
    try {
      const result = await request(`account/${mode}`,{username,password,...(mode === "recover"?{recoveryCode:$("account-recovery-code").value.trim()}:{})},false);
      setSession({token:result.token,expiresAt:result.expiresAt,username:result.username});
      if (result.recoveryCode) {
        $("account-issued-recovery").value = result.recoveryCode;
        $("account-recovery-result").hidden = false;
      }
      $("account-status").textContent = result.recoveryCode ? "Logged in. Save your account recovery code below before leaving." : "Logged in. You can now claim or retrieve your key.";
    } catch(error) { $("account-status").textContent = error.message; }
    finally {
      $("account-password").value = $("account-confirm").value = $("account-recovery-code").value = "";
      busy = false;
      $("account-submit").disabled = false;
    }
  });
  $("account-logout").addEventListener("click",async () => {
    $("account-logout").disabled = true;
    try {
      await request("account/logout");
      setSession(null);
      $("account-status").textContent = "Logged out.";
    } catch(error) { $("account-status").textContent = error.message; }
    finally { $("account-logout").disabled = false; }
  });
  $("account-copy-recovery").addEventListener("click",async () => {
    const field = $("account-issued-recovery");
    try { await navigator.clipboard.writeText(field.value); $("account-status").textContent = "Account recovery code copied. Keep it safe."; }
    catch { field.select(); $("account-status").textContent = document.execCommand("copy") ? "Account recovery code copied." : "Select and copy your account recovery code."; }
  });

  async function restore() {
    busy = true;
    $("account-submit").disabled = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
      if (!saved || !/^[A-Za-z0-9_-]{43}$/.test(saved.token) || !Number.isFinite(saved.expiresAt) || saved.expiresAt <= Date.now()) {
        setSession(null);
        return;
      }
      session = saved;
      const result = await request("account/session");
      setSession({...saved,username:result.username});
    } catch {
      setSession(null);
      $("account-status").textContent = "Log in to continue.";
    } finally {
      busy = false;
      $("account-submit").disabled = false;
    }
  }
  globalThis.ChryptAccount = {request,isLoggedIn:() => Boolean(session),ready:restore()};
})();
