"use client";

import { useState } from "react";
import { Archive, Check, ChevronDown, Eye, MessageCircle, Pencil, Pin, RotateCcw, Trash2, X } from "lucide-react";

type Item = { id: string; publicId: string; title: string | null; content: string; categoryId: string; status: string; deletedAt: Date | null; isPinned: boolean; isFeatured: boolean; category: { name: string } };
export function AdminConfessionActions({ item, categories = [], role }: { item: Item; categories?: { id: string; name: string }[]; role: string }) {
  const [editing, setEditing] = useState(false); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState("");
  const manage = role === "SUPER_ADMIN" || role === "ADMIN";
  const moderate = role === "SUPER_ADMIN" || role === "ADMIN" || role === "MODERATOR";
  const edit = manage || (role === "EDITOR" && item.status === "APPROVED" && !item.deletedAt);
  async function action(name: string, data: Record<string, unknown> = {}) { setBusy(true); try { const response = await fetch(`/api/admin/confessions/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: name, ...data }) }); const body = await response.json(); if (!response.ok) throw new Error(body.error ?? "Action failed."); setNotice(name === "delete" ? "Moved to trash." : `${name} saved.`); if (["approve", "reject", "delete", "restore", "archive"].includes(name)) window.setTimeout(() => location.reload(), 450); else window.setTimeout(() => setNotice(""), 2500); } catch (error) { setNotice(error instanceof Error ? error.message : "Action failed."); } finally { setBusy(false); } }
  async function purge() { if (!confirm("Permanently delete this confession? This cannot be undone.")) return; setBusy(true); try { const response = await fetch(`/api/admin/confessions/${item.id}`, { method: "DELETE" }); const body = await response.json(); if (!response.ok) throw new Error(body.error ?? "Could not permanently delete."); location.reload(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not permanently delete."); } finally { setBusy(false); } }
  return <div className="admin-row-actions">
    {edit && <button disabled={busy} onClick={() => setEditing(true)} title="Edit"><Pencil size={14}/></button>}
    {moderate && item.status !== "APPROVED" && !item.deletedAt && <button disabled={busy} onClick={() => action("approve")} title="Approve"><Check size={15}/></button>}
    {moderate && item.status !== "REJECTED" && !item.deletedAt && <button disabled={busy} onClick={() => action("reject")} title="Reject"><X size={15}/></button>}
    {item.deletedAt ? manage && <><button disabled={busy} onClick={() => action("restore")} title="Restore"><RotateCcw size={14}/></button><button disabled={busy} onClick={purge} title="Permanently delete"><Trash2 size={14}/></button></> : <>
      {(role === "SUPER_ADMIN" || role === "ADMIN" || role === "EDITOR") && <><button disabled={busy} onClick={() => action("pin")} title={item.isPinned ? "Unpin" : "Pin"}><Pin size={14}/></button><button disabled={busy} onClick={() => action("feature")} title={item.isFeatured ? "Unfeature" : "Feature"}><Eye size={14}/></button></>}
      {moderate && <button disabled={busy} onClick={() => action("comments")} title="Toggle comments on this post"><MessageCircle size={14}/></button>}
      {manage && <><button disabled={busy} onClick={() => action("delete")} title="Move to trash"><Trash2 size={14}/></button><button disabled={busy} onClick={() => action("archive")} title="Archive"><Archive size={14}/></button></>}
    </>}
    {notice && <span className="admin-action-notice">{notice}</span>}
    {editing && <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(false); }}><form className="admin-edit-modal" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); void action("edit", { title: data.get("title"), content: data.get("content"), categoryId: data.get("categoryId") }).then(() => setEditing(false)); }}><div className="admin-modal-heading"><div><span className="admin-eyebrow">CONTENT DESK / EDIT STORY</span><h2>Give it a careful edit.</h2></div><button type="button" onClick={() => setEditing(false)}><X size={18}/></button></div><label>Title<input name="title" maxLength={100} defaultValue={item.title ?? ""}/></label><label>Story<textarea name="content" minLength={20} maxLength={10000} defaultValue={item.content}/></label><label>Category<select name="categoryId" defaultValue={item.categoryId}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><div className="admin-modal-actions"><button type="button" className="admin-button-secondary" onClick={() => setEditing(false)}>Cancel</button><button className="admin-button-primary" disabled={busy}>Save changes <ChevronDown size={14}/></button></div></form></div>}
  </div>;
}
