import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import * as stickers from "doodlez-bits";
createRoot(document.getElementById("root")).render(h("div",null,...Object.entries(stickers).map(([name,Sticker])=>h(Sticker,{key:name,size:96,"aria-label":name}))));
