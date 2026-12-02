"use client";

import { useEffect, useState } from "react";
import type { AdminOverview } from "@/domain/entities/admin";
import { admin } from "@/infrastructure/admin";
import { useAdminUser } from "@/presentation/admin/AdminShell";
import { when } from "@/presentation/admin/format";
import { Icon } from "@/presentation/admin/icons";
import { errorText, useToast } from "@/presentation/admin/Toast";

export default function OverviewPage() {
  const user = useAdminUser();
  const toast = useToast();
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    admin.overview().then(setData).catch((e) => toast(errorText(e), "error"));
  }, [toast]);

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Welcome{user ? `, ${user.name.split(" ")[0]}` : ""}</h1>
          <p>Everything on the LADEE site, in Arabic, English and French.</p>
        </div>
        <a className="ad-btn primary" href="/ar/edit">✎ Edit the website</a>
      </div>
      <div className="ad-stats">
        <a className="ad-card ad-stat" href="/admin/pages">
          <small>Pages</small>
          <strong>{data?.pages ?? "–"}</strong>
          <span>{data ? (data.hiddenPages ? `${data.hiddenPages} hidden` : "All visible") : " "}</span>
        </a>
        <a className="ad-card ad-stat" href="/admin/directory">
          <small>Care directory</small>
          <strong>{data?.providers ?? "–"}</strong>
          <span>{data ? (data.hiddenProviders ? `${data.hiddenProviders} hidden` : "providers listed") : " "}</span>
        </a>
        <a className="ad-card ad-stat" href="/admin/registry">
          <small>Join requests</small>
          <strong>{data?.openRequests ?? "–"}</strong>
          <span>{data ? (data.callbacksOpen ? "waiting to be called" : "Join form is closed") : " "}</span>
        </a>
        <a className="ad-card ad-stat" href="/admin/texts">
          <small>Site texts</small>
          <strong>{data?.texts ?? "–"}</strong>
          <span>buttons, labels, messages</span>
        </a>
      </div>
      <div className="ad-card">
        <div className="ad-card-pad" style={{ paddingBottom: 6 }}>
          <h2 className="ad-section-title">Recently changed pages</h2>
        </div>
        <ul className="ad-list">
          {!data && <li><div className="ad-skel" /></li>}
          {data?.recentPages.map((p) => (
            <li key={p.slug}>
              <a className="ad-row" href={`/admin/pages/${p.slug}`}>
                <div>
                  <div className="ad-row-title">{p.titles.en ?? p.slug}</div>
                  <div className="ad-row-sub" dir="rtl" style={{ justifyContent: "flex-end" }}>{p.titles.ar}</div>
                </div>
                <div className="ad-row-end"><span className="ad-when">{when(p.updatedAt)}</span><Icon.chevron /></div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
