import type { Locale } from "@/domain/locale";
import { visitor } from "@/infrastructure/visitor";

export interface CallbackWords {
  patientName: string;
  send: string;
  sent: string;
  failed: string;
  check: string;
}

/**
 * The Join form on the registry page: the patient's name (required), the caller's name
 * (optional) and a phone number, sent to the study coordinator. While LADEE has the form
 * switched off it stays greyed out, as on the original site.
 */
export function registryCallback(locale: Locale, open: boolean, words: CallbackWords) {
  const fieldset = document.querySelector<HTMLFieldSetElement>(".intake-panel fieldset");
  if (!fieldset || !open || fieldset.dataset.ready) return;
  fieldset.dataset.ready = "1";
  document.querySelectorAll<HTMLElement>(".flow-status").forEach((s) => (s.hidden = true));
  fieldset.disabled = false;

  // The patient's name comes first; the page's own fields follow.
  const patientLabel = document.createElement("label");
  const patientText = document.createElement("span");
  patientText.textContent = words.patientName;
  const patient = document.createElement("input");
  patient.name = "patient_name";
  patient.type = "text";
  patient.required = true;
  patient.maxLength = 120;
  patient.autocomplete = "off";
  patientLabel.append(patientText, patient);
  fieldset.prepend(patientLabel);

  const name = fieldset.querySelector<HTMLInputElement>('input[name="contact_name"]');
  const phone = fieldset.querySelector<HTMLInputElement>('input[name="phone"]')!;
  const permission = fieldset.querySelector<HTMLInputElement>('input[name="contact_permission"]')!;
  if (name) {
    name.autocomplete = "name";
    name.maxLength = 120;
  }
  phone.autocomplete = "tel";
  phone.inputMode = "tel";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary";
  button.textContent = words.send;
  const status = document.createElement("p");
  status.className = "message";
  status.setAttribute("role", "status");
  status.hidden = true;
  fieldset.append(button, status);

  // Arriving from "Join": bring the fields themselves into view, after the section has opened.
  const panel = fieldset.closest<HTMLElement>(".intake-panel") ?? fieldset;
  const toForm = () => {
    if (location.hash === "#level-2-form") setTimeout(() => panel.scrollIntoView({ block: "center", behavior: "smooth" }), 250);
  };
  toForm();
  window.addEventListener("hashchange", toForm);

  const say = (text: string) => {
    status.textContent = text;
    status.hidden = false;
  };
  button.addEventListener("click", async () => {
    const patientName = patient.value.trim();
    const number = phone.value.trim();
    if (patientName.length < 2 || number.replace(/\D/g, "").length < 7 || !permission.checked) return say(words.check);
    button.disabled = true;
    try {
      await visitor.requestCallback({ patientName, contactName: name?.value.trim() || undefined, phone: number, permission: true, locale });
      fieldset.disabled = true;
      button.hidden = true;
      say(words.sent);
    } catch {
      button.disabled = false;
      say(words.failed);
    }
  });
}
