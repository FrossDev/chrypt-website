(() => {
  "use strict";
  const API = "https://chrypt-license.elisha87654321.workers.dev";
  const form = document.getElementById("reset-form");
  const status = document.getElementById("reset-status");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    status.textContent = "Checking your key…";
    try {
      const response = await fetch(`${API}/reset`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          key: form.elements.key.value.trim(),
          recoveryPassword: form.elements.password.value,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error("The key or recovery password was incorrect, or the licensing service is unavailable.");
      status.textContent = result.ok
        ? "Reset complete. Open the Chrypt extension and activate your key again."
        : "The reset could not be completed.";
      if (result.ok) form.reset();
    } catch (error) {
      status.textContent = error.message || "Could not reach the licensing service. Try again later.";
    } finally {
      button.disabled = false;
    }
  });
})();
