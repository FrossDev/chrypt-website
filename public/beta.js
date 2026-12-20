(() => {
  "use strict";
  const form = document.getElementById("beta-form");
  const status = document.getElementById("beta-status");
  const button = document.getElementById("claim-beta");
  addEventListener("chrypt-account-changed",() => {
    form.reset();
    document.getElementById("issued-key").value = "";
    document.getElementById("beta-result").hidden = true;
    status.textContent = "";
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!ChryptAccount.isVerified()) { document.getElementById("account-status").textContent="Log in and verify your email on the Account page before requesting a product key."; return; }
    const password = document.getElementById("beta-password").value;
    if (password !== document.getElementById("beta-confirm").value) { status.textContent="The recovery passwords do not match."; return; }
    if (password.length < 12 || password.length > 256) {status.textContent="Choose a password between 12 and 256 characters.";return;}
    button.disabled = true; status.textContent = "Preparing your beta key…";
    try {
      const browserId = ChryptBetaIdentity.getBrowserId();
      const result = await ChryptAccount.request("claim",{browserId,recoveryPassword:password,existingKey:document.getElementById("beta-existing-key").value.trim()});
      if (!/^CHRYPT-BETA-(?:[A-F0-9]{4}-){7}[A-F0-9]{4}$/.test(result.key || "")) throw new Error("The licensing service returned an invalid key.");
      document.getElementById("issued-key").value = result.key;
      document.getElementById("beta-result").hidden = false;
      form.reset();
      status.textContent = result.existing ? "Your existing beta key was retrieved. Save it somewhere safe." : "Your free beta key is ready and registered. Save your key and recovery password.";
    } catch(error) { status.textContent = error.message; }
    finally {button.disabled=false;}
  });
  document.getElementById("copy-beta-key").addEventListener("click", async()=>{
    const field=document.getElementById("issued-key");
    try {await navigator.clipboard.writeText(field.value);status.textContent="Product key copied.";}
    catch {field.select();status.textContent=document.execCommand("copy") ? "Product key copied." : "Select and copy the product key above.";}
  });
  document.addEventListener("visibilitychange",() => {
    if (document.visibilityState === "visible" && ChryptAccount.isLoggedIn() && !ChryptAccount.isVerified()) ChryptAccount.refresh().catch(error => { document.getElementById("account-status").textContent=error.message; });
  });
})();
