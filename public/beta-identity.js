/* First-party identifier shared with the extension through this site's cookie. */
(() => {
  "use strict";
  function getBrowserId() {
    const name = "chryptBetaBrowser";
    const valid = value => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value || "");
    const readCookie = () => document.cookie.split(";").map(value=>value.trim()).find(value=>value.startsWith(`${name}=`))?.slice(name.length+1);
    let local;
    try { local = localStorage.getItem(name); } catch {}
    const cookie = readCookie();
    const id = valid(cookie) ? cookie : valid(local) ? local : crypto.randomUUID();
    try { localStorage.setItem(name,id); } catch {}
    let cookieSaved = false;
    try {
      document.cookie = `${name}=${id}; Path=/; Max-Age=${180*86400}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
      cookieSaved = readCookie() === id;
    } catch {}
    if (!cookieSaved) throw new Error("Allow cookies for this site before requesting a free beta key, so the website and extension can retrieve the same key.");
    return id;
  }
  globalThis.ChryptBetaIdentity = {getBrowserId};
})();
