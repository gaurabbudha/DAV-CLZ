"use client";

import { useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";

type Props = {
  ipAddress: string | null;
  ipConsentAt: string | null;
  locationLatitude: number | null;
  locationLongitude: number | null;
  locationAccuracyMeters: number | null;
  locationSharedAt: string | null;
};

function formatTime(value: string | null) {
  return value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "Not recorded";
}

export function AdminSubmissionSignals({ ipAddress, ipConsentAt, locationLatitude, locationLongitude, locationAccuracyMeters, locationSharedAt }: Props) {
  const [mapOpen, setMapOpen] = useState(false);
  const hasLocation = locationLatitude !== null && locationLongitude !== null && locationSharedAt !== null;
  const latitude = hasLocation ? locationLatitude : 0;
  const longitude = hasLocation ? locationLongitude : 0;
  const latitudePad = 0.012;
  const longitudePad = 0.012 / Math.max(0.15, Math.cos(latitude * Math.PI / 180));
  const bbox = [Math.max(-180, longitude - longitudePad), Math.max(-90, latitude - latitudePad), Math.min(180, longitude + longitudePad), Math.min(90, latitude + latitudePad)].map((value) => value.toFixed(6)).join(",");
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`;
  const externalMapUrl = `https://www.openstreetmap.org/?mlat=${latitude.toFixed(6)}&mlon=${longitude.toFixed(6)}#map=16/${latitude.toFixed(6)}/${longitude.toFixed(6)}`;

  return <section className="admin-submission-signals" aria-label="Private submission details">
    <div className="admin-submission-signals-heading"><div><span>PRIVATE SUBMISSION DETAILS</span><small>Visible to moderators and admins</small></div><MapPin size={16}/></div>
    <div className="admin-submission-signals-grid">
      <div><span>Connection IP</span><code>{ipAddress ?? "Not provided by hosting platform"}</code></div>
      <div><span>IP notice acknowledged</span><strong>{ipConsentAt ? formatTime(ipConsentAt) : "Older submission / no record"}</strong></div>
    </div>
    {hasLocation ? <div className="admin-submission-location">
      <strong>One-time location snapshot</strong>
      <small>Shared {formatTime(locationSharedAt)}{locationAccuracyMeters !== null ? ` · reported accuracy ±${Math.round(locationAccuracyMeters)} m` : ""}</small>
      <button type="button" className="admin-location-map-toggle" onClick={() => setMapOpen((open) => !open)}>{mapOpen ? "Hide map" : "Load map from OpenStreetMap"}</button>
      {mapOpen && <><iframe className="admin-location-map" title="Location shared with this confession" src={mapUrl} loading="lazy" referrerPolicy="no-referrer"/><a className="admin-location-external" href={externalMapUrl} target="_blank" rel="noreferrer">Open larger map <ExternalLink size={12}/></a></>}
      <small className="admin-location-provider-note">OpenStreetMap receives the coordinates only when a moderator loads the map.</small>
    </div> : <p className="admin-location-empty">No location snapshot was shared with this submission.</p>}
  </section>;
}
