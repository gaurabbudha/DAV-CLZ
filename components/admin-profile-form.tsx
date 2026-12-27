"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, ImagePlus, UserRound } from "lucide-react";

type AdminProfileFormProps = { username: string | null; avatarUrl: string | null };

export function AdminProfileForm({ username: initialUsername, avatarUrl: initialAvatarUrl }: AdminProfileFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState(initialUsername ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [photo, setPhoto] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!photo) return;
    const preview = URL.createObjectURL(photo);
    setAvatarUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [photo]);

  function choosePhoto(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Choose a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photos must be 2 MB or smaller.");
      return;
    }
    setError("");
    setMessage("");
    setRemovePhoto(false);
    setPhoto(file);
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const form = new FormData();
    form.set("username", username);
    if (photo) form.set("avatar", photo);
    if (removePhoto) form.set("removeAvatar", "true");
    try {
      const response = await fetch("/api/admin/profile", { method: "PATCH", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your profile could not be saved.");
      setUsername(result.username);
      setAvatarUrl(result.avatarUrl);
      setPhoto(null);
      setRemovePhoto(false);
      setMessage("Your profile is updated.");
      window.dispatchEvent(new CustomEvent("admin-profile-updated", { detail: { username: result.username, avatarUrl: result.avatarUrl } }));
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your profile could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="admin-profile-layout" onSubmit={saveProfile}>
    <section className="admin-panel profile-card profile-photo-card">
      <span className="admin-eyebrow"><Camera size={12}/> YOUR PHOTO</span>
      <div className="profile-photo-preview">
        {avatarUrl && !removePhoto ? <img src={avatarUrl} alt="Your profile"/> : <UserRound size={32}/>}
      </div>
      <p>Use a square PNG, JPEG, or WebP image up to 2 MB.</p>
      <label className="admin-button-secondary profile-file-button"><ImagePlus size={14}/>{photo ? "Choose another photo" : "Choose a photo"}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => choosePhoto(event.target.files?.[0])}/></label>
      {(avatarUrl || photo) && !removePhoto && <button className="profile-remove-button" type="button" onClick={() => { setPhoto(null); setRemovePhoto(true); setAvatarUrl(null); }}>Remove photo</button>}
      {removePhoto && <button className="profile-remove-button" type="button" onClick={() => { setRemovePhoto(false); setAvatarUrl(initialAvatarUrl); }}>Keep current photo</button>}
    </section>
    <section className="admin-panel profile-card profile-details-card">
      <span className="admin-eyebrow"><UserRound size={12}/> YOUR ACCOUNT</span>
      <h2>Make this space yours.</h2>
      <p>Your username appears in the admin workspace. Your email remains your sign-in address.</p>
      <label className="profile-field">Username<input value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={24} pattern="[A-Za-z0-9._-]{3,24}" autoComplete="nickname" required/><small>3–24 letters, numbers, dots, underscores, or hyphens.</small></label>
      {error && <p className="profile-message error" role="alert">{error}</p>}
      {message && <p className="profile-message success"><Check size={13}/>{message}</p>}
      <button className="admin-button-primary profile-save-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
    </section>
  </form>;
}
