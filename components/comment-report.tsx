"use client";

import { useState } from "react";
import { Flag, Send, X } from "lucide-react";

export function CommentReport({ confessionId, commentId }: { confessionId: string; commentId: string }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const details = String(data.get("details") ?? "").trim();
    const reportDetails = details ? `Comment ID ${commentId} - ${details}` : `Comment ID ${commentId}`;
    const response = await fetch(`/api/confessions/${confessionId}/report`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: data.get("reason"), details: reportDetails }) });
    if (response.ok) { setSent(true); setOpen(false); }
    else setError("This report could not be sent. It may already be in the moderation queue.");
  }
  return <div className="comment-report">{sent ? <span className="comment-report-thanks">Sent to moderators</span> : <><button className="comment-report-trigger" onClick={() => setOpen(!open)} aria-expanded={open}><Flag size={12}/> Report</button>{open && <form className="comment-report-form" onSubmit={submit}><button className="comment-report-close" type="button" onClick={() => setOpen(false)} aria-label="Close report form"><X size={12}/></button><strong>Report this comment</strong><select name="reason" aria-label="Reason for report"><option value="HARASSMENT">Harassment</option><option value="BULLYING">Bullying</option><option value="PERSONAL_INFORMATION">Personal information</option><option value="THREATS">Threats</option><option value="HATE_SPEECH">Hate speech</option><option value="SPAM">Spam</option><option value="INAPPROPRIATE">Inappropriate content</option><option value="OTHER">Other</option></select><textarea name="details" maxLength={240} placeholder="Add a little context (optional)"/><button className="small-primary"><Send size={11}/> Send report</button>{error && <small role="alert">{error}</small>}</form>}</>}</div>;
}
