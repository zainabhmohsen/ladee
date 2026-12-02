"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/domain/locale";
import { EDITOR_HINT_COOKIE, hasCookie } from "@/shared/cookies";

/** For signed-in editors only: a small button to open this page in edit mode. Visitors never see it. */
export function EditThisPage({ locale, slug }: { locale: Locale; slug: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(hasCookie(EDITOR_HINT_COOKIE)), []);
  if (!show) return null;
  return (
    <a className="le-edit-fab" href={`/${locale}/edit${slug === "home" ? "" : `/${slug}`}`} dir="ltr" lang="en">
      ✎ Edit this page
    </a>
  );
}
