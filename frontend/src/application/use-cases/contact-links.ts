/**
 * A tel: link for a Lebanese or international number as written in the directory,
 * or "" when the number can't be dialled as written. Same rules as the original site.
 */
export function telUrl(value: string): string {
  const text = String(value || "");
  const ext = /\(ext\.?\s*\d+\s*,/i.test(text) ? null : text.match(/(?:ext\.?|extension)\s*([\d]+)/i);
  let main = text.split(/ext\.?|extension/i)[0]!.replace(/\([^)]*\)/g, "").replace(/[^\d+]/g, "");
  if (main.startsWith("00961")) main = "+" + main.slice(2);
  else if (main.startsWith("961")) main = "+" + main;
  else if (/^[1-9]\d{6}$/.test(main)) main = "+961" + main;
  else if (/^0\d{7}$/.test(main)) main = "+961" + main.slice(1);
  else if (/^\d{8}$/.test(main)) main = "+961" + main;
  if (!/^\+\d{7,15}$/.test(main)) return "";
  if (main.startsWith("+961") && !/^\+961(?:[1-9]\d{6}|(?:70|71|76|78|79|81|82)\d{6})$/.test(main)) return "";
  return "tel:" + main + (ext ? ";ext=" + ext[1] : "");
}

/** Only plain http(s) addresses without a user name or password. */
export function safeWebsites(values: string[]): string[] {
  return values.filter((v) => {
    try {
      const u = new URL(v);
      return ["http:", "https:"].includes(u.protocol) && !u.username && !u.password;
    } catch {
      return false;
    }
  });
}

export function hostOf(url: string): string {
  return new URL(url).hostname;
}
