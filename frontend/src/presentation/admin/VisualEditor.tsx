"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { direction, type Locale } from "@/domain/locale";
import { styleHref } from "@/shared/styles";

export interface VisualEditorHandle {
  /** The edited body, cleaned of the editor's own marks. */
  getHtml(): string;
  /** Runs a formatting command (bold, link, …) on the current selection. */
  run(command: string, value?: string): void;
}

/** Only for the editor: show folded and hidden parts, and mark the directory placeholder. */
const EDITOR_CSS = `
body{margin:0}
#ladee-edit-root{outline:none}
[data-widget="directory"]::before{content:"Care directory list · its entries are edited under Care directory";display:block;margin:18px 0;padding:18px;border:2px dashed #8fb8ad;border-radius:12px;color:#3f5852;font:600 14px system-ui,sans-serif;text-align:center;background:#f3f8f6}
[hidden]{display:block!important;outline:2px dashed #e0b25a;outline-offset:4px}
a{cursor:text}
::selection{background:#bfe3d8}
`;

function srcdoc(html: string, locale: Locale, styleProfile: string, mainClass: string, printable: boolean) {
  const root = printable ? `<div id="ladee-edit-root">${html}</div>` : `<main id="ladee-edit-root" class="${mainClass.replace(/"/g, "")}">${html}</main>`;
  return `<!doctype html><html lang="${locale}" dir="${direction(locale)}"><head><meta charset="utf-8"><link rel="stylesheet" href="${styleHref(styleProfile)}"><style>${EDITOR_CSS}</style></head><body>${root}</body></html>`;
}

/**
 * Edits a page body in place, inside a frame that uses the page's own stylesheet, so what
 * you see is how it will look. The frame runs no scripts.
 */
export const VisualEditor = forwardRef<VisualEditorHandle, { html: string; locale: Locale; styleProfile: string; mainClass: string; printable: boolean; onChange: () => void }>(
  function VisualEditor({ html, locale, styleProfile, mainClass, printable, onChange }, ref) {
    const frame = useRef<HTMLIFrameElement>(null);
    // The frame is built once from the starting text; later typing lives in the frame.
    const doc = useMemo(() => srcdoc(html, locale, styleProfile, mainClass, printable), [locale, styleProfile, mainClass, printable]); // eslint-disable-line react-hooks/exhaustive-deps
    const changed = useRef(onChange);
    changed.current = onChange;

    useEffect(() => {
      const iframe = frame.current;
      if (!iframe) return;
      let observer: ResizeObserver | null = null;
      const setup = () => {
        const d = iframe.contentDocument;
        if (!d) return;
        d.designMode = "on";
        // Open every folded section so all text can be edited; remember which were closed.
        d.querySelectorAll("details:not([open])").forEach((el) => {
          el.setAttribute("data-ladee-closed", "");
          (el as HTMLDetailsElement).open = true;
        });
        d.addEventListener("click", (e) => {
          if ((e.target as Element).closest("summary, a")) e.preventDefault();
        });
        d.addEventListener("input", () => changed.current());
        // Paste as plain text, so styles from Word or other sites don't come along.
        d.addEventListener("paste", (e) => {
          e.preventDefault();
          d.execCommand("insertText", false, e.clipboardData?.getData("text/plain") ?? "");
        });
        const fit = () => (iframe.style.height = `${Math.max(480, d.documentElement.scrollHeight)}px`);
        observer = new ResizeObserver(fit);
        observer.observe(d.documentElement);
        fit();
      };
      iframe.addEventListener("load", setup);
      if (iframe.contentDocument?.readyState === "complete" && iframe.contentDocument.getElementById("ladee-edit-root")) setup();
      return () => {
        iframe.removeEventListener("load", setup);
        observer?.disconnect();
      };
    }, [doc]);

    useImperativeHandle(ref, () => ({
      getHtml() {
        const root = frame.current?.contentDocument?.getElementById("ladee-edit-root");
        if (!root) return html;
        const copy = root.cloneNode(true) as HTMLElement;
        copy.querySelectorAll("[data-ladee-closed]").forEach((el) => {
          el.removeAttribute("data-ladee-closed");
          el.removeAttribute("open");
        });
        copy.querySelectorAll("[contenteditable]").forEach((el) => el.removeAttribute("contenteditable"));
        return copy.innerHTML.trim();
      },
      run(command, value) {
        const d = frame.current?.contentDocument;
        if (!d) return;
        frame.current?.contentWindow?.focus();
        d.execCommand(command, false, value);
        changed.current();
      },
    }));

    return <iframe ref={frame} className="ad-frame" title="Page editor" srcDoc={doc} sandbox="allow-same-origin" />;
  },
);
