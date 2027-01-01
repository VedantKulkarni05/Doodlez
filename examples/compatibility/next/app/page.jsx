import {Coffee, CodingStickman, CurvedArrow, PocketGhost} from "doodlez-bits";
import {InteractiveSticker} from "doodlez-bits/interactions";
import ClientFixture from "./client";
export default function Page() {
  return <main>
    <h1>Doodlez Bits compatibility fixture</h1>
    <section data-testid="server" style={{display:"flex",flexWrap:"wrap",gap:12}}>
      <Coffee size={96} aria-label="Server coffee"/>
      <CodingStickman size={96}/>
      <PocketGhost size={96}/>
    </section>
    <section data-testid="responsive" style={{width:176,maxWidth:"100%"}}>
      <CurvedArrow size="100%" aria-label="लांब वर्णन असलेला बाण — Aleksandra Wiśniewska-Kowalczyk"/>
    </section>
    <section data-testid="theme" style={{background:"#191919",color:"#FAF9F6","--doodlez-ink":"#FAF9F6"}}>
      <CurvedArrow size={96}/>
      <CurvedArrow size={96} theme="dark"/>
    </section>
    <section data-testid="motion">
      <InteractiveSticker effect="pop"><Coffee size={96}/></InteractiveSticker>
      <InteractiveSticker effect="wobble"><PocketGhost size={96}/></InteractiveSticker>
    </section>
    <ClientFixture/>
    <button>After stickers</button>
  </main>;
}
