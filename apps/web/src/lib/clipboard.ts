/** Use the native clipboard when available; never report success on rejection. */
export async function copyText(text: string, clipboard?: Pick<Clipboard, "writeText">): Promise<boolean> {
  try {
    if (!clipboard) return false;
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
