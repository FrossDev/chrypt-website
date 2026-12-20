(() => {
  "use strict";
  const API = "https://chrypt-license.elisha87654321.workers.dev";
  const form = document.getElementById("beta-form");
  const status = document.getElementById("beta-status");
  const button = document.getElementById("claim-beta");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const password = document.getElementById("beta-password").value;
    if (password !== document.getElementById("beta-confirm").value) { status.textContent="The recovery passwords do not match."; return; }
    if (password.length < 12 || password.length > 256) {status.textContent="Choose a password between 12 and 256 characters.";return;}
    button.disabled = true; status.textContent = "Preparing your beta key…";
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),10000);
    try {
      const browserId = ChryptBetaIdentity.getBrowserId();
      const response = await fetch(`${API}/claim`, {method:"POST",headers:{"content-type":"application/json"},signal:controller.signal,body:JSON.stringify({browserId,recoveryPassword:password})});
      const result = await response.json();
      if (!response.ok) {
        const errors = {
          invalid_recovery_password:"A key was already claimed in this browser. Enter its original recovery password to retrieve it.",
          beta_closed:"New free beta keys are currently paused. Existing keys still work.",
          beta_unavailable:"Free beta keys are not available yet. Please try again later.",
          invalid_browser_id:"Your browser identifier is invalid. Reload this page and try again.",
        };
        throw new Error(errors[result.error] || "The licensing service could not issue a key. Please try again later.");
      }
      if (!/^CHRYPT-BETA-(?:[A-F0-9]{4}-){7}[A-F0-9]{4}$/.test(result.key || "")) throw new Error("The licensing service returned an invalid key.");
      document.getElementById("issued-key").value = result.key;
      document.getElementById("beta-result").hidden = false;
      form.reset();
      status.textContent = result.existing ? "Your existing beta key was retrieved. Save it somewhere safe." : "Your free beta key is ready and registered. Save your key and recovery password.";
    } catch(error) { status.textContent = controller.signal.aborted ? "The request timed out. Try again; you will receive the same key." : error.message; }
    finally {clearTimeout(timer);button.disabled=false;}
  });
  document.getElementById("copy-beta-key").addEventListener("click", async()=>{
    const field=document.getElementById("issued-key");
    try {await navigator.clipboard.writeText(field.value);status.textContent="Product key copied.";}
    catch {field.select();status.textContent=document.execCommand("copy") ? "Product key copied." : "Select and copy the product key above.";}
  });
})();
