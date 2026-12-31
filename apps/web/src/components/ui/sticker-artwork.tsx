import Image from "next/image";

/** The production SVG remains the source of truth; reserve its natural aspect ratio. */
export function StickerArtwork({ viewBox, light, dark, size }: {
  viewBox: readonly number[]; light: string; dark: string; size: number;
}) {
  const width = viewBox[2];
  const height = viewBox[3];
  const longest = Math.max(width, height);
  const dimensions = {
    width: Math.max(1, Math.round(size * width / longest)),
    height: Math.max(1, Math.round(size * height / longest)),
  };
  return (
    <>
      <Image src={light} alt="" unoptimized {...dimensions} className={light === dark ? "sticker-image" : "sticker-image light-only"} />
      {light !== dark && <Image src={dark} alt="" unoptimized {...dimensions} className="sticker-image dark-only" />}
    </>
  );
}
