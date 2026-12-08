import type { Locale } from "@/domain/locale";
import { visitor } from "@/infrastructure/visitor";

export interface GroupWords {
  chooseOne: string;
  send: string;
  sent: string;
  failed: string;
  check: string;
  needName: string;
  needContact: string;
  needGroup: string;
  needAgree: string;
}

/**
 * The parent-groups form on the Family Support page: a name, a phone number or email, ONE group
 * and the agreement to be contacted. Sent to LADEE's team (saved, then emailed).
 */
/** Used until the texts from the dashboard reach the page (they are cached for up to an hour). */
const FALLBACK: Record<Locale, GroupWords> = {
  en: { chooseOne: "Which group interests you? Choose one.", send: "Request an invitation", sent: "Thank you. The group coordinator will contact you.", failed: "We could not send your request. Please try again.", check: "Please add your name, a phone number or email, choose a group and agree to be contacted.", needName: "Please write your name.", needContact: "Please write a phone number (at least 7 digits) or an email address.", needGroup: "Please choose a group.", needAgree: "Please tick “I agree to be contacted” at the end of the form." },
  ar: { chooseOne: "أيّ مجموعة تهمّكم؟ اختاروا واحدة.", send: "اطلبوا دعوة", sent: "شكرًا لكم. سيتواصل معكم منسّق المجموعة.", failed: "تعذّر إرسال طلبكم. حاولوا مرة أخرى.", check: "يرجى إدخال اسمكم ورقم هاتف أو بريد إلكتروني، واختيار مجموعة، والموافقة على التواصل معكم.", needName: "يرجى كتابة اسمكم.", needContact: "يرجى كتابة رقم هاتف (7 أرقام على الأقل) أو بريد إلكتروني.", needGroup: "يرجى اختيار مجموعة.", needAgree: "يرجى وضع علامة على «أوافق على التواصل معي» في آخر النموذج." },
  fr: { chooseOne: "Quel groupe vous intéresse ? Choisissez-en un.", send: "Demandez une invitation", sent: "Merci. Le coordinateur du groupe vous contactera.", failed: "Votre demande n’a pas pu être envoyée. Réessayez.", check: "Indiquez votre nom, un téléphone ou un e-mail, choisissez un groupe et acceptez d’être contacté.", needName: "Indiquez votre nom.", needContact: "Indiquez un numéro de téléphone (au moins 7 chiffres) ou une adresse e-mail.", needGroup: "Choisissez un groupe.", needAgree: "Cochez « J’accepte d’être contacté » à la fin du formulaire." },
};

const SENT_TITLE: Record<Locale, string> = { en: "Request sent", ar: "تم إرسال طلبكم", fr: "Demande envoyée" };
const GROUP_LABEL: Record<Locale, string> = { en: "Group", ar: "المجموعة", fr: "Groupe" };

export function parentGroups(locale: Locale, given: GroupWords) {
  // A text that is still missing shows as its key (e.g. "groups.send"): use the built-in wording.
  const words = Object.fromEntries(
    Object.entries(given).map(([k, v]) => [k, v && !v.startsWith("groups.") ? v : FALLBACK[locale][k as keyof GroupWords]]),
  ) as unknown as GroupWords;
  const fieldset = document.querySelector<HTMLInputElement>('#parent-groups fieldset input[name="contact"]')?.closest<HTMLFieldSetElement>("#parent-groups > fieldset");
  if (!fieldset || fieldset.dataset.ready) return;
  fieldset.dataset.ready = "1";
  fieldset.disabled = false;

  const name = fieldset.querySelector<HTMLInputElement>('input[name="parent_name"]')!;
  const contact = fieldset.querySelector<HTMLInputElement>('input[name="contact"]')!;
  const permission = fieldset.querySelector<HTMLInputElement>('input[name="permission"]')!;
  const groups = [...fieldset.querySelectorAll<HTMLInputElement>('input[name="group"]')];
  name.required = contact.required = true;
  name.maxLength = 120;
  name.autocomplete = "name";
  contact.maxLength = 160;
  // The agreement is set apart from the list of groups by a light line.
  permission.closest("label")?.classList.add("pg-agree");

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
    // Say exactly what is missing, and move to it.
    const missing: [boolean, string, HTMLElement | undefined][] = [
      [who.length < 2, words.needName, name],
      [!looksOk(reach), words.needContact, contact],
      [!group, words.needGroup, groups[0]],
      [!permission.checked, words.needAgree, permission],
    ];
    const first = missing.find(([bad]) => bad);
    if (first) {
      say(first[1]);
      first[2]?.focus();
      first[2]?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    if (!group) return;
    button.disabled = true;
    try {
      await visitor.requestGroupInvite({ name: who, contact: reach, group, permission: true, locale });
      // Replace the form with a clear confirmation that names the group.
      const groupName = groups.find((g) => g.checked)?.closest("label")?.textContent?.trim() ?? "";
      const done = document.createElement("div");
      done.className = "pg-sent";
      done.setAttribute("role", "status");
      const tick = document.createElement("span");
      tick.className = "pg-tick";
      tick.setAttribute("aria-hidden", "true");
      tick.textContent = "✓";
      const text = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = SENT_TITLE[locale];
      const thanks = document.createElement("p");
      thanks.textContent = words.sent;
      const chosen = document.createElement("p");
      chosen.className = "pg-chosen";
      chosen.textContent = `${GROUP_LABEL[locale]}: ${groupName}`;
      text.append(title, thanks, chosen);
      done.append(tick, text);
      fieldset.hidden = true;
      fieldset.after(done);
      done.scrollIntoView({ block: "center", behavior: "smooth" });
    } catch {
      button.disabled = false;
      say(words.failed);
    }
  });
}
