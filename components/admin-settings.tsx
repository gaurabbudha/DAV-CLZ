"use client";

import { useState } from "react";
import { Check, Save, Settings2 } from "lucide-react";
import { AdminAnnouncementPdf } from "@/components/admin-announcement-pdf";

type Setting = { key: string; value: string };
const defaults: Record<string, string> = {
  submissionsEnabled: "true",
  commentsEnabled: "false",
  commentsModeration: "true",
  maintenanceMode: "false",
  siteName: "DavWallah_ Confessions Hall",
  collegeName: "",
  tagline: "Your College. Your Stories. Your Secrets.",
  publicAnnouncement: "",
  minConfessionLength: "20",
  maxConfessionLength: "4000",
  submissionCooldownMinutes: "20",
};

export function AdminSettings({ initial, announcementPdfName }: { initial: Setting[]; announcementPdfName: string | null }) {
  const [values, setValues] = useState<Record<string, string>>({ ...defaults, ...Object.fromEntries(initial.map(({ key, value }) => [key, value])) });
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function set(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save(keys: string[]) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(keys.map((key) => [key, values[key] ?? defaults[key] ?? ""]))),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save.");
      setNotice("Settings saved. The hall is updated.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  const toggle = (key: string, label: string, help: string) => <label className="setting-toggle-row" key={key}><span><strong>{label}</strong><small>{help}</small></span><input type="checkbox" checked={(values[key] ?? defaults[key]) === "true"} onChange={(event) => set(key, event.target.checked ? "true" : "false")}/></label>;

  return <div className="admin-settings-layout">
    <div className="admin-settings-main">
      <section className="admin-panel settings-card">
        <div className="settings-card-head"><span className="settings-section-icon"><Settings2 size={16}/></span><div><span className="admin-eyebrow">THE DOOR TO THE HALL</span><h2>Public access</h2><p>Set how the community can take part.</p></div></div>
        {toggle("submissionsEnabled", "Accept new confessions", "Pause the submission form while keeping published stories visible.")}
        {toggle("commentsEnabled", "Enable comments", "Comments stay off until you choose to turn them on.")}
        {toggle("commentsModeration", "Review comments first", "New comments wait for moderator approval.")}
        {toggle("maintenanceMode", "Maintenance mode", "Temporarily show a maintenance message to visitors.")}
        <button className="admin-button-primary" disabled={busy} onClick={() => save(["submissionsEnabled", "commentsEnabled", "commentsModeration", "maintenanceMode"])}><Save size={14}/> Save access settings</button>
      </section>
      <section className="admin-panel settings-card">
        <div className="settings-card-head"><span className="settings-section-icon">✳</span><div><span className="admin-eyebrow">YOUR COLLEGE, YOUR VOICE</span><h2>Public identity</h2><p>These details appear around the public hall.</p></div></div>
        <div className="settings-fields">
          <label>Website name<input value={values.siteName} onChange={(event) => set("siteName", event.target.value)} maxLength={80}/></label>
          <label>College name<input value={values.collegeName} onChange={(event) => set("collegeName", event.target.value)} maxLength={80} placeholder="Optional college name"/></label>
          <label className="settings-wide">Tagline<input value={values.tagline} onChange={(event) => set("tagline", event.target.value)} maxLength={120}/></label>
          <label className="settings-wide">Announcement<textarea value={values.publicAnnouncement} onChange={(event) => set("publicAnnouncement", event.target.value)} maxLength={500} placeholder="Leave blank for no announcement"/><small>Shown in a banner at the top of public pages.</small></label>
          <label>Minimum story length<input type="number" min="20" max="1000" value={values.minConfessionLength} onChange={(event) => set("minConfessionLength", event.target.value)}/></label>
          <label>Maximum story length<input type="number" min="200" max="10000" value={values.maxConfessionLength} onChange={(event) => set("maxConfessionLength", event.target.value)}/></label>
          <label>Submission cooldown (minutes)<input type="number" min="5" max="1440" value={values.submissionCooldownMinutes} onChange={(event) => set("submissionCooldownMinutes", event.target.value)}/></label>
        </div>
        <AdminAnnouncementPdf initialFileName={announcementPdfName}/>
        <div className="announcement-publish-row"><button className="admin-button-primary" disabled={busy} onClick={() => save(["publicAnnouncement"])}><Save size={14}/> Publish announcement</button></div>
        <button className="admin-button-secondary" disabled={busy} onClick={() => save(["siteName", "collegeName", "tagline", "minConfessionLength", "maxConfessionLength", "submissionCooldownMinutes"])}><Save size={14}/> Save website details</button>
      </section>
    </div>
    <aside className="settings-aside">
      <div className="admin-panel settings-aside-card"><span className="settings-aside-graphic">✳</span><span className="admin-eyebrow">A SAFER HALL</span><h3>Approval stays in human hands.</h3><p>Submissions enter the pending queue. Automated flags can help moderators notice possible issues; they don’t decide who gets published.</p></div>
      <div className="admin-panel settings-aside-card"><span className="admin-eyebrow">COLLEGE DEFAULTS</span><div className="settings-status-line"><span>New stories</span><b>Manual review</b></div><div className="settings-status-line"><span>Public comments</span><b>{values.commentsEnabled === "true" ? "Enabled" : "Disabled"}</b></div><div className="settings-status-line"><span>Uploads</span><b>PDF announcement enabled</b></div><div className="settings-status-line"><span>CAPTCHA</span><b>{process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? "Enabled" : "Not configured"}</b></div></div>
    </aside>
    {notice && <div className="admin-toast"><Check size={14}/>{notice}</div>}
  </div>;
}
