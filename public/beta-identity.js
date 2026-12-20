/* Website-only browser identifier for free beta key claims. */
(() => {
  "use strict";
  let memoryId;
  function getBrowserId() {
    const name = "chryptBetaBrowser";
    const valid = value => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value || "");
    const readCookie = () => document.cookie.split(";").map(value=>value.trim()).find(value=>value.startsWith(`${name}=`))?.slice(name.length+1);
    let local;
    try { local = localStorage.getItem(name); } catch {}
    const cookie = readCookie();
    const id = valid(cookie) ? cookie : valid(local) ? local : memoryId || crypto.randomUUID();
    memoryId = id;
    try { localStorage.setItem(name,id); } catch {}
    try {
      document.cookie = `${name}=${id}; Path=/; Max-Age=${180*86400}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    } catch {}
    // Account ownership is server-side, so blocked cookies do not prevent login
    // or allow a logged-in account to obtain a different key.
    return id;
  }
  globalThis.ChryptBetaIdentity = {getBrowserId};
})();
