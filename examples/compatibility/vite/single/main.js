import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { Coffee } from "doodlez-bits";
createRoot(document.getElementById("root")).render(h(Coffee,{size:96,"aria-label":"Coffee"}));
