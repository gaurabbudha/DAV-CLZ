"use client";
import { useState } from "react";
import { Ban } from "lucide-react";
export function RevokeSession({id}:{id:string}){const [busy,setBusy]=useState(false);return <button className="admin-icon-action revoke-session" title="Revoke session" disabled={busy} onClick={async()=>{if(!confirm("Revoke this administrator session?"))return;setBusy(true);const response=await fetch(`/api/admin/security/sessions/${id}`,{method:"DELETE"});if(response.ok)location.reload();else alert((await response.json()).error??"Could not revoke session.");setBusy(false);}}><Ban size={14}/></button>;}
