"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { ArrowUpRight, Check, LockKeyhole, MapPin, Sparkles } from "lucide-react";

type Category = { id: string; name: string; icon: string; color: string };
type SharedLocation = { latitude: number; longitude: number; accuracy: number };
type FormResult = { ok: boolean; text: string; reference?: string; locationShared?: boolean };
type LocationStatus = "off" | "requesting" | "ready" | "error";

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: {
        sitekey: string;
        callback: (token: string) => void;
        "expired-callback": () => void;
        "error-callback": () => void;
      }) => string;
    };
  }
}

export function SubmitForm({ categories, turnstileSiteKey, minLength = 20, maxLength = 4000 }: { categories: Category[]; turnstileSiteKey?: string; minLength?: number; maxLength?: number }) {
  const [count, setCount] = useState(0);
  const [pending, setPending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReady, setCaptchaReady] = useState(false);
  const [shareLocation, setShareLocation] = useState(false);
  const [sharedLocation, setSharedLocation] = useState<SharedLocation | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("off");
  const captchaElement = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<FormResult | null>(null);

  function requestLocation(checked: boolean) {
    if (!checked) {
      setShareLocation(false);
      setSharedLocation(null);
      setLocationStatus("off");
      return;
    }
    if (!navigator.geolocation) {
      setShareLocation(false);
      setLocationStatus("error");
      return;
    }
    setShareLocation(true);
    setSharedLocation(null);
    setLocationStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
          setShareLocation(false);
          setLocationStatus("error");
          return;
        }
        setSharedLocation({ latitude, longitude, accuracy });
        setLocationStatus("ready");
      },
      () => {
        setShareLocation(false);
        setSharedLocation(null);
        setLocationStatus("error");
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
    );
  }

  async function submit(formData: FormData) {
    setPending(true);
    setResult(null);
    if (shareLocation && sharedLocation) {
      formData.set("shareLocation", "on");
      formData.set("locationLatitude", String(sharedLocation.latitude));
      formData.set("locationLongitude", String(sharedLocation.longitude));
      formData.set("locationAccuracyMeters", String(sharedLocation.accuracy));
    } else {
      formData.delete("shareLocation");
      formData.delete("locationLatitude");
      formData.delete("locationLongitude");
      formData.delete("locationAccuracyMeters");
    }
    try {
      const response = await fetch("/api/confessions", { method: "POST", body: formData });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "We couldn't receive your story. Please try again.");
      setResult({ ok: true, text: "Your secret has been received. Your story is waiting for approval.", reference: body.reference, locationShared: Boolean(body.locationShared) });
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : "Something went wrong." });
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    if (!turnstileSiteKey || !captchaReady || !captchaElement.current || !window.turnstile) return;
    window.turnstile.render(captchaElement.current, { sitekey: turnstileSiteKey, callback: setCaptchaToken, "expired-callback": () => setCaptchaToken(""), "error-callback": () => setCaptchaToken("") });
  }, [captchaReady, turnstileSiteKey]);

  if (result?.ok) return <div className="submission-success">
    <div className="success-orbit"><div><Check size={34}/></div><Sparkles className="success-spark spark-a"/><Sparkles className="success-spark spark-b"/></div>
    <span className="eyebrow">A note from the other side</span><h2>It’s out there now.</h2><p>{result.text}</p>
    {result.locationShared && <p className="submission-location-confirmation"><MapPin size={14}/> Your one-time location snapshot was shared with moderators.</p>}
    <div className="success-note"><LockKeyhole size={16}/><span>Only you can see this private reference: <strong>{result.reference}</strong></span></div>
    <a className="button-outline" href="/confessions">Go to the hall <ArrowUpRight size={16}/></a>
  </div>;

  return <form action={submit} className="submission-form">
    {turnstileSiteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={() => setCaptchaReady(true)}/>}
    <input type="hidden" name="turnstileToken" value={captchaToken}/>
    <input type="hidden" name="locationLatitude" value={sharedLocation?.latitude ?? ""}/>
    <input type="hidden" name="locationLongitude" value={sharedLocation?.longitude ?? ""}/>
    <input type="hidden" name="locationAccuracyMeters" value={sharedLocation?.accuracy ?? ""}/>
    <label className="submission-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
    <div className="form-step"><span>01</span><div><label htmlFor="title">Give your story a name <em>optional</em></label><input id="title" name="title" maxLength={100} placeholder="The moment I almost said it…"/></div></div>
    <div className="form-step form-content-step"><span>02</span><div><label htmlFor="content">Your confession <b>*</b></label><textarea id="content" name="content" required minLength={minLength} maxLength={maxLength} onChange={(event) => setCount(event.target.value.length)} placeholder="Start wherever it feels right. No names needed."/><div className="field-helper"><span>At least {minLength} characters. Leave names and contact details out.</span><span>{count}/{maxLength}</span></div></div></div>
    <div className="form-grid"><div className="form-step"><span>03</span><div><label htmlFor="category">Find its corner <b>*</b></label><select id="category" name="categoryId" required defaultValue=""><option value="" disabled>Choose a category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.icon} &nbsp; {category.name}</option>)}</select></div></div><div className="form-step"><span>04</span><div><label htmlFor="nickname">Leave a little signature <em>optional</em></label><input id="nickname" name="nickname" maxLength={30} placeholder="A familiar stranger"/></div></div></div>
    <label className="guideline-check"><input name="guidelineAgreement" type="checkbox" required/><span>I’ll keep this kind, avoid identifying details, and follow the <a href="/about#guidelines">community guidelines</a>.</span></label>
    <label className="privacy-consent"><input name="ipCollectionAgreement" type="checkbox" required/><span><strong>IP address notice</strong><small>If the hosting platform provides it, your connection IP is stored with this story and visible to the moderation team for safety and abuse review.</small></span></label>
    <label className="location-consent"><input name="shareLocation" type="checkbox" checked={shareLocation} onChange={(event) => requestLocation(event.currentTarget.checked)}/><span><strong>Optionally share one location snapshot</strong><small>Your browser will ask permission. The location is attached to this story for the moderation team, never shown publicly, and never tracked live.</small></span></label>
    {locationStatus !== "off" && <p className={`location-status ${locationStatus}`} role="status" aria-live="polite">{locationStatus === "requesting" ? "Waiting for the browser’s one-time location permission…" : locationStatus === "ready" ? "Location snapshot ready. You can remove it by unchecking the option above." : "Location wasn’t available. You can still send your story without it."}</p>}
    {turnstileSiteKey && <div className="captcha-widget"><span>SECURITY CHECK</span><div ref={captchaElement}/></div>}
    {result && <p className="form-error" role="alert">{result.text}</p>}
    <div className="form-submit-row"><p><LockKeyhole size={14}/> Your story is reviewed before it appears. <a href="/about#privacy">Learn about privacy.</a></p><button className="button-primary submit-button" disabled={pending || locationStatus === "requesting" || (!!turnstileSiteKey && !captchaToken)}>{pending ? <><span className="button-spinner"/> Sending…</> : <>Send only <ArrowUpRight size={17}/></>}</button></div>
  </form>;
}
