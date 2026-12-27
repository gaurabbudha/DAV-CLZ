import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
export default function NotFound() { return <main className="not-found"><span className="eyebrow"><Sparkles size={14}/> A LITTLE OFF THE MAP</span><strong>404</strong><h1>This story isn’t<br/>on the hall.</h1><p>It may have moved, or it might still be waiting for approval.</p><Link className="button-outline" href="/confessions"><ArrowLeft size={15}/> Back to the hall</Link></main>; }
