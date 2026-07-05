/**
 * Komprimerar en bild client-side innan uppladdning: skalar ner till
 * max 1024px på längsta sidan och kodar om till JPEG. Ger snabbare
 * requests och färre tokens i API-anropet.
 */
export async function compressImage(
  file: File,
  maxDimension = 1024,
  quality = 0.8
): Promise<{ base64: string; mediaType: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Kunde inte skapa canvas-kontext");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const base64 = dataUrl.split(",")[1];
  return { base64, mediaType: "image/jpeg" };
}
