import Image from "next/image";

export function BrandLogo({ variant = "header", caption = "CONFESSIONS HALL" }: { variant?: "header" | "footer" | "admin"; caption?: string }) {
  return <span className={`brand-lockup brand-lockup-${variant}`}>
    <span className="brand-mark-viewport" aria-hidden="true"><Image className="brand-seasonal-mark" src="/brand/new-year-mark.png" width={320} height={315} alt="" /></span>
    <span className="brand-lockup-name"><strong>DAVWALLAH_</strong><small>{caption}</small></span>
  </span>;
}
