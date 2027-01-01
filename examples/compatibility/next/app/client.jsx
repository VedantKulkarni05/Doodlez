"use client";
import {useState,useEffect} from "react";
import {Coffee} from "doodlez-bits";
export default function ClientFixture() {
  const [large,setLarge]=useState(false);
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>setHydrated(true),[]);
  return <section data-testid="client" data-hydrated={hydrated}>
    <button onClick={()=>setLarge(s=>!s)}>Change sticker size</button>
    <div data-testid="client-art"><Coffee size={large?140:80} aria-label="Client coffee"/></div>
  </section>;
}
