import type { Locale } from "@/domain/locale";
import { visitor } from "@/infrastructure/visitor";

export interface CallbackWords {
  patientName: string;
  condition: string;
  send: string;
  sent: string;
  failed: string;
  check: string;
}

/**
 * The Join form on the registry page: the patient's name and condition (required), the
 * caller's name (optional) and a phone number, sent to the study coordinator. While LADEE has the form
 * switched off it stays greyed out, as on the original site.
 */
export function registryCallback(locale: Locale, open: boolean, words: CallbackWords) {
  // Only the Join form has a phone field; other intake panels (e.g. parent groups) are left alone.
  const fieldset = document.querySelector<HTMLInputElement>('.intake-panel fieldset input[name="phone"]')?.closest("fieldset");
  if (!fieldset || !open || fieldset.dataset.ready) return;
  fieldset.dataset.ready = "1";
  document.querySelectorAll<HTMLElement>(".flow-status").forEach((s) => (s.hidden = true));
  fieldset.disabled = false;

  // The patient's name and condition come first; the page's own fields follow.
  const field = (label: string, name: string, max: number) => {
    const wrap = document.createElement("label");
    const text = document.createElement("span");
    text.textContent = label;
    const input = document.createElement("input");
    input.name = name;
    input.type = "text";
    input.required = true;
    input.maxLength = max;
    input.autocomplete = "off";
    wrap.append(text, input);
    return { wrap, input };
  };
  const patientField = field(words.patientName, "patient_name", 120);
  const conditionField = field(words.condition, "condition", 200);
  const patient = patientField.input;
  const condition = conditionField.input;
  fieldset.prepend(patientField.wrap, conditionField.wrap);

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
    const conditionText = condition.value.trim();
    const number = phone.value.trim();
    if (patientName.length < 2 || conditionText.length < 2 || number.replace(/\D/g, "").length < 7 || !permission.checked) return say(words.check);
    button.disabled = true;
    try {
      await visitor.requestCallback({ patientName, condition: conditionText, contactName: name?.value.trim() || undefined, phone: number, permission: true, locale });
      fieldset.disabled = true;
      button.hidden = true;
      say(words.sent);
    } catch {
      button.disabled = false;
      say(words.failed);
    }
  });
}
