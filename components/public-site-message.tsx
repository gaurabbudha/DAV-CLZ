"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, Megaphone, Wrench, X } from "lucide-react";

type Message = {
  announcement: string;
  announcementPdf: { fileName: string; url: string } | null;
  maintenance: boolean;
};

export function PublicSiteMessage() {
  const path = usePathname();
  const [message, setMessage] = useState<Message | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (path.startsWith("/admin")) return;
    let active = true;
    fetch("/api/site/public", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active && data) {
          setMessage(data);
          setDismissed(false);
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [path]);

  if (path.startsWith("/admin") || !message) return null;
  if (message.maintenance) {
    return <div className="maintenance-screen" role="alert"><div className="maintenance-mark"><Wrench size={22}/></div><span className="eyebrow">A LITTLE PAUSE FOR THE HALL</span><h1>We’ll be right<br/><em>back.</em></h1><p>The community hall is taking a moment for care and maintenance. Please check in again soon.</p><small>Published stories and submissions are temporarily unavailable.</small>{message.announcementPdf && <a className="maintenance-download" href={message.announcementPdf.url} download><Download size={14}/> Download {message.announcementPdf.fileName}</a>}</div>;
  }
  if ((!message.announcement && !message.announcementPdf) || dismissed) return null;

  return <div className="public-announcement" role="status">
    <Megaphone size={14}/>
    <span className="public-announcement-copy">{message.announcement || "A new announcement is available."}</span>
    {message.announcementPdf && <a className="public-announcement-download" href={message.announcementPdf.url} download><Download size={13}/> Download PDF</a>}
    <button onClick={() => setDismissed(true)} aria-label="Dismiss announcement"><X size={14}/></button>
  </div>;
}
