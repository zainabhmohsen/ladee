"use client";

import { useEffect, useState } from "react";
import type { AdminOverview } from "@/domain/entities/admin";
import { admin } from "@/infrastructure/admin";
import { useAdminUser } from "@/presentation/admin/AdminShell";
import { when } from "@/presentation/admin/format";
import { Icon } from "@/presentation/admin/icons";
import { errorText, useToast } from "@/presentation/admin/Toast";

const editHref = (slug: string) => `/ar/edit${slug === "home" ? "" : `/${slug}`}`;

/** The first screen after signing in: the three things the team does, with what is waiting. */
export default function OverviewPage() {
  const user = useAdminUser();
  const toast = useToast();
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    admin.overview().then(setData).catch((e) => toast(errorText(e), "error"));
  }, [toast]);

  const first = user?.name.split(" ")[0];

  return (
    <>
      <div className="ad-head">
        <div>
          <h1>Welcome{first ? `, ${first}` : ""}</h1>
          <p>What would you like to do today?</p>
        </div>
      </div>

      <div className="ad-home">
        <a className="ad-card ad-home-main" href="/ar/edit">
          <span className="ad-home-icon" aria-hidden="true">✎</span>
          <span>
            <strong>Edit the website</strong>
            <span>See the site as visitors do and click any text to change it, in Arabic, English and French. Press Publish when you are done.</span>
          </span>
          <span className="ad-home-go" aria-hidden="true">→</span>
        </a>

        <a className="ad-card ad-home-tile" href="/admin/registry">
          <span className="ad-home-icon soft" aria-hidden="true"><Icon.phone /></span>
          <strong>Join requests</strong>
          <span className="ad-home-big">{data?.openRequests ?? "–"}</span>
          <span>{data ? (data.openRequests === 1 ? "family waiting for a call" : "families waiting for a call") : " "}</span>
          <span className={data?.callbacksOpen ? "ad-badge" : "ad-badge off"}>{data ? (data.callbacksOpen ? "Join form is open" : "Join form is closed") : "…"}</span>
        </a>

        <a className="ad-card ad-home-tile" href="/admin/parent-groups">
          <span className="ad-home-icon soft" aria-hidden="true"><Icon.groups /></span>
          <strong>Parent groups</strong>
          <span className="ad-home-big">{data?.openGroupRequests ?? "–"}</span>
          <span>{data ? (data.openGroupRequests === 1 ? "family waiting to be contacted" : "families waiting to be contacted") : " "}</span>
          <span className="ad-badge">Invitation requests</span>
        </a>

        <a className="ad-card ad-home-tile" href="/admin/directory">
          <span className="ad-home-icon soft" aria-hidden="true"><Icon.directory /></span>
          <strong>Doctors & services</strong>
          <span className="ad-home-big">{data?.providers ?? "–"}</span>
          <span>{data ? (data.hiddenProviders ? `listed · ${data.hiddenProviders} hidden` : "listed on the website") : " "}</span>
          <span className="ad-badge">+ Add a doctor</span>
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
              <a className="ad-row" href={editHref(p.slug)}>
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
