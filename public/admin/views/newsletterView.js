import { $ } from "./dom.js";
import { getEditorHtml, setEditorHtml } from "./richEditor.js";

export function renderResendStatus(data) {
  const badge = $("#resend-status");
  const source = data.resend_api_key_source || "none";
  if (source === "database") badge.textContent = "Resend configured (key in database)";
  else if (source === "environment") badge.textContent = "Resend configured (environment variable)";
  else badge.textContent = "Resend not configured";
  badge.classList.toggle("off", source === "none");

  const hint = $("#newsletter-key-hint");
  if (source === "database") hint.textContent = "There is an API key stored in the database. Leave this field empty to keep it, or enter a new one to replace it.";
  else if (source === "environment") hint.textContent = "Using RESEND_API_KEY from the environment. You can save a key in the database to override it.";
  else hint.textContent = "No API key configured. You can save one here or set RESEND_API_KEY on the server.";
}

function extractBodyHtml(fullHtml) {
  if (!fullHtml || !fullHtml.trim()) return "";
  const doc = new DOMParser().parseFromString(fullHtml, "text/html");
  return doc.body.innerHTML;
}

export function buildTemplateHtml(bodyHtml, templateSource) {
  const fallback = "<!DOCTYPE html><html><head><meta charset=\"UTF-8\"></head><body style=\"font-family: Arial, sans-serif; background:#f8f7f5; color:#181818; padding:20px;\"></body></html>";
  const source = templateSource && templateSource.includes("<body") ? templateSource : fallback;
  const doc = new DOMParser().parseFromString(source, "text/html");
  doc.body.innerHTML = bodyHtml;
  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

export function fillNewsletterForm(data, templateSource) {
  $("#newsletter-enabled").checked = Boolean(data.enabled);
  $("#newsletter-subject").value = data.subject || "";
  $("#newsletter-from-name").value = data.from_name || "";
  $("#newsletter-from-email").value = data.from_email || "";
  setEditorHtml("newsletter-template-editor", extractBodyHtml(templateSource));
  $("#newsletter-resend-key").value = "";
  $("#newsletter-clear-key").checked = false;
  renderResendStatus(data);
}

export function readNewsletterForm(templateSource) {
  const payload = {
    enabled: $("#newsletter-enabled").checked,
    subject: $("#newsletter-subject").value,
    from_name: $("#newsletter-from-name").value,
    from_email: $("#newsletter-from-email").value,
    template_html: buildTemplateHtml(getEditorHtml("newsletter-template-editor"), templateSource),
    clear_resend_api_key: $("#newsletter-clear-key").checked,
  };
  const newKey = $("#newsletter-resend-key").value.trim();
  if (newKey && !payload.clear_resend_api_key) payload.resend_api_key = newKey;
  return payload;
}
