import { Coffee, CodingStickman, CurvedArrow, PocketGhost, type StickerProps } from "doodlez-bits";
import { InteractiveSticker } from "doodlez-bits/interactions";
const props: StickerProps = {size:"100%", theme:"dark", variant:"plain", "aria-label":"Coffee"};
export const example = <InteractiveSticker effect="pop"><Coffee {...props}/><CodingStickman/><CurvedArrow/><PocketGhost/></InteractiveSticker>;
// @ts-expect-error viewBox is deliberately controlled by the asset
export const invalidCanvas = <Coffee viewBox="0 0 1 1"/>;
// @ts-expect-error only explicitly supported variants
export const invalidVariant = <Coffee variant="new"/>;
// @ts-expect-error no arbitrary children on static stickers
export const invalidChildren = <Coffee><script/></Coffee>;
// @ts-expect-error motion only has the selected effects
export const invalidMotion = <InteractiveSticker effect="drag">x</InteractiveSticker>;
