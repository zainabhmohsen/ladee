import type { Locale } from "@/domain/locale";
import { visitor } from "@/infrastructure/visitor";

export interface GroupWords {
  chooseOne: string;
  send: string;
  sent: string;
  failed: string;
  check: string;
}

/**
 * The parent-groups form on the Family Support page: a name, a phone number or email, ONE group
 * and the agreement to be contacted. Sent to LADEE's team (saved, then emailed).
 */
/** Used until the texts from the dashboard reach the page (they are cached for up to an hour). */
const FALLBACK: Record<Locale, GroupWords> = {
  en: { chooseOne: "Which group interests you? Choose one.", send: "Request an invitation", sent: "Thank you. The group coordinator will contact you.", failed: "We could not send your request. Please try again.", check: "Please add your name, a phone number or email, choose a group and agree to be contacted." },
  ar: { chooseOne: "أيّ مجموعة تهمّكم؟ اختاروا واحدة.", send: "اطلبوا دعوة", sent: "شكرًا لكم. سيتواصل معكم منسّق المجموعة.", failed: "تعذّر إرسال طلبكم. حاولوا مرة أخرى.", check: "يرجى إدخال اسمكم ورقم هاتف أو بريد إلكتروني، واختيار مجموعة، والموافقة على التواصل معكم." },
  fr: { chooseOne: "Quel groupe vous intéresse ? Choisissez-en un.", send: "Demandez une invitation", sent: "Merci. Le coordinateur du groupe vous contactera.", failed: "Votre demande n’a pas pu être envoyée. Réessayez.", check: "Indiquez votre nom, un téléphone ou un e-mail, choisissez un groupe et acceptez d’être contacté." },
};

export function parentGroups(locale: Locale, given: GroupWords) {
  // A text that is still missing shows as its key (e.g. "groups.send"): use the built-in wording.
  const words = Object.fromEntries(
    Object.entries(given).map(([k, v]) => [k, v && !v.startsWith("groups.") ? v : FALLBACK[locale][k as keyof GroupWords]]),
  ) as unknown as GroupWords;
  const fieldset = document.querySelector<HTMLInputElement>('#parent-groups fieldset input[name="contact"]')?.closest<HTMLFieldSetElement>("#parent-groups > fieldset");
  if (!fieldset || fieldset.dataset.ready) return;
  fieldset.dataset.ready = "1";
  fieldset.disabled = false;

  // The "Preview only, not open yet" line sits just above the form.
  const note = fieldset.previousElementSibling;
  if (note instanceof HTMLParagraphElement && !note.querySelector("a")) note.hidden = true;

  const name = fieldset.querySelector<HTMLInputElement>('input[name="parent_name"]')!;
  const contact = fieldset.querySelector<HTMLInputElement>('input[name="contact"]')!;
  const permission = fieldset.querySelector<HTMLInputElement>('input[name="permission"]')!;
  const groups = [...fieldset.querySelectorAll<HTMLInputElement>('input[name="group"]')];
  name.required = contact.required = true;
  name.maxLength = 120;
  name.autocomplete = "name";
  contact.maxLength = 160;

  // Only one group can be ticked: ticking one clears the others.
  const legend = fieldset.querySelector(".parent-group-options legend span");
  if (legend && words.chooseOne) legend.textContent = words.chooseOne;
  groups.forEach((g) =>
    g.addEventListener("change", () => {
      if (g.checked) groups.forEach((o) => o !== g && (o.checked = false));
    }),
  );

  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary";
  button.textContent = words.send;
  const status = document.createElement("p");
  status.className = "message";
  status.setAttribute("role", "status");
  status.hidden = true;
  fieldset.append(button, status);

  const say = (text: string) => {
    status.textContent = text;
    status.hidden = false;
  };
  const looksOk = (v: string) => (v.includes("@") ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) : v.replace(/\D/g, "").length >= 7);
  button.addEventListener("click", async () => {
    const who = name.value.trim();
    const reach = contact.value.trim();
    const group = groups.find((g) => g.checked)?.value;
    if (who.length < 2 || !looksOk(reach) || !group || !permission.checked) return say(words.check);
    button.disabled = true;
    try {
      await visitor.requestGroupInvite({ name: who, contact: reach, group, permission: true, locale });
      fieldset.disabled = true;
      button.hidden = true;
      say(words.sent);
    } catch {
      button.disabled = false;
      say(words.failed);
    }
  });
}
