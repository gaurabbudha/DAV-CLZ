import type { Metadata } from "next";
import { Bookmark } from "lucide-react";
import { SavedStories } from "@/components/saved-stories";
export const metadata:Metadata={title:"Saved stories",robots:{index:false,follow:false}};
export default function SavedPage(){return <main className="inner-page saved-page"><span className="eyebrow"><Bookmark size={13}/> YOUR LITTLE COLLECTION</span><h1>Keep a story<br/><em>close by.</em></h1><p>Saved to this browser, for when you want to read it again.</p><SavedStories/></main>}
