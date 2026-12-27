"use client";
import { useState } from "react";
import { CheckCheck } from "lucide-react";
export function MarkAllRead() { const [busy,setBusy]=useState(false); return <button className="admin-button-secondary" disabled={busy} onClick={async()=>{setBusy(true);const response=await fetch("/api/admin/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"all-read"})});if(response.ok)location.reload();setBusy(false);}}><CheckCheck size={14}/> Mark all read</button>; }
