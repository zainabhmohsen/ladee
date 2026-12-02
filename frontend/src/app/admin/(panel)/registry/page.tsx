"use client";

import { useEffect, useState } from "react";
import type { CallbackRequestRow } from "@/domain/entities/admin";
import { LANGUAGE_NAMES } from "@/domain/locale";
import { admin } from "@/infrastructure/admin";
import { when } from "@/presentation/admin/format";
import { errorText, useToast } from "@/presentation/admin/Toast";

export default function RegistryPage() {
  const toast = useToast();
  const [open, setOpen] = useState<boolean | null>(null);
  const [rows, setRows] = useState<CallbackRequestRow[] | null>(null);

  useEffect(() => {
    admin.siteContent().then((s) => setOpen(s.callbacksOpen)).catch((e) => toast(errorText(e), "error"));
    admin.callbackRequests().then(setRows).catch((e) => toast(errorText(e), "error"));
  }, [toast]);

  const toggle = async (value: boolean) => {
    if (value && !window.confirm("Open the Join form? Families will be able to leave the patient’s name and a phone number.")) return;
    try {
      await admin.setCallbacksOpen(value);
      setOpen(value);
      await admin.publish().catch(() => {});
      toast(value ? "Join form is open" : "Join form is closed");
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  const handled = async (r: CallbackRequestRow, value: boolean) => {
    try {
      await admin.setCallbackHandled(r.id, value);
      setRows((all) => all?.map((x) => (x.id === r.id ? { ...x, handledAt: value ? new Date().toISOString() : null } : x)) ?? null);
    } catch (e) {
      toast(errorText(e), "error");
    }
  };

  const waiting = rows?.filter((r) => !r.handledAt).length ?? 0;

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Join requests</h1>
          <p>Families who pressed Join on the site: the patient&apos;s name and a phone number for the study coordinator to call.</p>
        </div>
      </div>
      <div className="ad-card ad-card-pad" style={{ marginBottom: 18, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div>
          <strong>Join form on the site</strong>
          <div style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
            {open ? "Open: families can send the patient’s name and a phone number." : "Closed: the form is shown greyed out, as “not available yet”."}
          </div>
        </div>
        {open !== null && (
          <label className="ad-switch">
            <input type="checkbox" checked={open} onChange={(e) => toggle(e.target.checked)} />
            <i />
            {open ? "Open" : "Closed"}
          </label>
        )}
      </div>
      <h2 className="ad-section-title">
        Requests {rows && <span className={waiting ? "ad-badge warn" : "ad-badge off"}>{waiting} waiting</span>}
      </h2>
      <div className="ad-card">
        <ul className="ad-list">
          {!rows && <li><div className="ad-skel" /></li>}
          {rows && !rows.length && <li className="ad-empty">No requests yet.</li>}
          {rows?.map((r) => (
            <li key={r.id}>
              <div className="ad-row" style={{ opacity: r.handledAt ? 0.6 : 1 }}>
                <div>
                  <div className="ad-row-title" dir="auto">{r.patientName || r.contactName}</div>
                  <div className="ad-row-sub">
                    <a className="ad-phone" href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} dir="ltr">📞 {r.phone}</a>
                    {r.contactName && r.patientName && <span dir="auto">· Caller: {r.contactName}</span>}
                    <span>· {LANGUAGE_NAMES[r.locale]}</span>
                    <span>· {when(r.createdAt)}</span>
                  </div>
                </div>
                <label className="ad-switch">
                  <input type="checkbox" checked={!!r.handledAt} onChange={(e) => handled(r, e.target.checked)} />
                  <i />
                  Called
                </label>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
