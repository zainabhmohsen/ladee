"use client";

import { useEffect, useState } from "react";
import type { GroupRequestRow } from "@/domain/entities/admin";
import { LANGUAGE_NAMES } from "@/domain/locale";
import { admin } from "@/infrastructure/admin";
import { when } from "@/presentation/admin/format";
import { errorText, useToast } from "@/presentation/admin/Toast";

/** A phone number opens the dialler, an email opens a new message. */
function ContactLink({ value }: { value: string }) {
  const href = value.includes("@") ? `mailto:${value}` : `tel:${value.replace(/[^\d+]/g, "")}`;
  return (
    <a className="ad-phone" href={href} dir="ltr">
      {value}
    </a>
  );
}

export default function ParentGroupsPage() {
  const toast = useToast();
  const [rows, setRows] = useState<GroupRequestRow[] | null>(null);

  useEffect(() => {
    admin.groupRequests().then(setRows).catch((e) => toast(errorText(e), "error"));
  }, [toast]);

  const handled = async (r: GroupRequestRow, value: boolean) => {
    try {
      await admin.setGroupRequestHandled(r.id, value);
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
          <h1>Parent groups</h1>
          <p>Families who asked for an invitation to a parent group on the Family Support page. Each request is also sent by email.</p>
        </div>
      </div>
      <h2 className="ad-section-title">
        Requests {rows && <span className={waiting ? "ad-badge warn" : "ad-badge off"}>{waiting} waiting</span>}
      </h2>
      <div className="ad-card ad-table-wrap">
        <table className="ad-table">
          <thead>
            <tr>
              <th>Group</th>
              <th>Name</th>
              <th>Phone or email</th>
              <th>Language</th>
              <th>Sent</th>
              <th>Contacted</th>
            </tr>
          </thead>
          <tbody>
            {!rows && (
              <tr>
                <td colSpan={6}><div className="ad-skel" /></td>
              </tr>
            )}
            {rows && !rows.length && (
              <tr>
                <td colSpan={6} className="ad-empty">No requests yet.</td>
              </tr>
            )}
            {rows?.map((r) => (
              <tr key={r.id} className={r.handledAt ? "done" : undefined}>
                <td><strong>{r.groupName}</strong></td>
                <td dir="auto">{r.name}</td>
                <td className="nowrap"><ContactLink value={r.contact} /></td>
                <td className="nowrap">{LANGUAGE_NAMES[r.locale]}</td>
                <td className="nowrap">{when(r.createdAt)}</td>
                <td>
                  <label className="ad-switch" aria-label={`Contacted ${r.name}`}>
                    <input type="checkbox" checked={!!r.handledAt} onChange={(e) => handled(r, e.target.checked)} />
                    <i />
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
