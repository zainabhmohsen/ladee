"use client";

import { useEffect, useRef, useState } from "react";

/** A small centred card over a dimmed page; Escape closes it. */
function Dialog({ title, onClose, children, labelId }: { title: string; onClose: () => void; children: React.ReactNode; labelId: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="ed-overlay" dir="ltr" lang="en" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ed-card" role="dialog" aria-modal="true" aria-labelledby={labelId}>
        <h2 id={labelId}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** Shown when leaving a page with changes that are not saved yet. */
export function LeaveDialog({ saving, onSaveAndGo, onDiscard, onStay }: { saving: boolean; onSaveAndGo: () => void; onDiscard: () => void; onStay: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <Dialog title="Save your changes first?" onClose={onStay} labelId="ed-leave-title">
      <div className="ed-icon" aria-hidden="true">✎</div>
      <p>You changed text on this page that is not saved yet. If you leave now, those changes will be lost.</p>
      <div className="ed-actions">
        <button ref={first} type="button" className="ed-btn primary" disabled={saving} onClick={onSaveAndGo}>
          {saving ? "Saving…" : "Save and continue"}
        </button>
        <button type="button" className="ed-btn danger" disabled={saving} onClick={onDiscard}>
          Leave without saving
        </button>
        <button type="button" className="ed-btn ghost" onClick={onStay}>
          Stay on this page
        </button>
      </div>
    </Dialog>
  );
}

/** Asks for a link address for the selected words. `onApply` returns an error message, or null when done. */
export function LinkDialog({ onApply, onCancel }: { onApply: (url: string) => string | null; onCancel: () => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(onApply(url) ?? "");
  };
  return (
    <Dialog title="Add a link" onClose={onCancel} labelId="ed-link-title">
      <form onSubmit={submit} className="ed-form">
        <label>
          <span>Link address</span>
          <input ref={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/treatments  or  https://…" dir="ltr" inputMode="url" autoComplete="off" />
        </label>
        <small>A page of this site like <code>/treatments</code>, or a full address starting with <code>https://</code>, <code>mailto:</code> or <code>tel:</code>.</small>
        {error && <p className="ed-error" role="alert">{error}</p>}
        <div className="ed-actions row">
          <button type="button" className="ed-btn ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="ed-btn primary">Add link</button>
        </div>
      </form>
    </Dialog>
  );
}
