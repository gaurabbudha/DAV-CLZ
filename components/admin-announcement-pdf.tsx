"use client";

import { useState } from "react";
import { Download, FileText, Paperclip, Trash2 } from "lucide-react";

export function AdminAnnouncementPdf({ initialFileName }: { initialFileName: string | null }) {
  const [fileName, setFileName] = useState(initialFileName);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function selectFile(selected?: File) {
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith(".pdf") || (selected.type && selected.type !== "application/pdf")) {
      setFile(null);
      setError("Choose a PDF file.");
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setFile(null);
      setError("PDFs must be 10 MB or smaller.");
      return;
    }
    setFile(selected);
    setError("");
    setNotice("");
  }

  async function attach() {
    if (!file) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/admin/settings/announcement-pdf", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The PDF could not be attached.");
      setFileName(result.fileName);
      setFile(null);
      setNotice("The announcement PDF is attached.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The PDF could not be attached.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!fileName) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings/announcement-pdf", { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The PDF could not be removed.");
      setFileName(null);
      setFile(null);
      setNotice("The announcement PDF was removed.");
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "The PDF could not be removed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="announcement-pdf-manager">
    <div className="announcement-pdf-heading"><span className="settings-section-icon"><FileText size={15}/></span><span><strong>Announcement PDF</strong><small>Optional download link beside the public announcement. PDF only, up to 10 MB.</small></span></div>
    <div className="announcement-pdf-actions">
      <label className="admin-button-secondary announcement-pdf-picker"><Paperclip size={13}/>{file ? file.name : "Choose PDF"}<input type="file" accept="application/pdf,.pdf" onChange={(event) => selectFile(event.target.files?.[0])}/></label>
      {file && <button className="admin-button-primary" type="button" onClick={attach} disabled={busy}>{busy ? "Attaching…" : "Attach PDF"}</button>}
      {fileName && <a className="announcement-pdf-current" href="/api/site/announcement/pdf" download><Download size={13}/><span>{fileName}</span></a>}
      {fileName && <button className="announcement-pdf-remove" type="button" onClick={remove} disabled={busy} aria-label="Remove announcement PDF"><Trash2 size={14}/></button>}
    </div>
    {error && <p className="announcement-pdf-feedback error" role="alert">{error}</p>}
    {notice && <p className="announcement-pdf-feedback success">{notice}</p>}
  </div>;
}
