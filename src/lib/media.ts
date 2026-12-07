import path from "node:path";
import sharp from "sharp";

export interface MediaInfo { src: string; width: number; height: number; transparent: boolean }

const IMAGES_DIR = path.join(process.cwd(), "public", "images");
const cache = new Map<string, Promise<MediaInfo | null>>();

/**
 * Lee (en build) las dimensiones reales y si la imagen tiene canal alfa.
 * Un retrato transparente se muestra "contenido" sobre un fondo temático;
 * una captura de escena (opaca) se muestra a sangre. Devuelve null si falta el archivo.
 */
export function mediaInfo(imagePath: string | null | undefined): Promise<MediaInfo | null> {
  if (!imagePath) return Promise.resolve(null);
  let entry = cache.get(imagePath);
  if (!entry) {
    entry = sharp(path.join(IMAGES_DIR, imagePath))
      .metadata()
      .then((m) => ({ src: `/images${imagePath}`, width: m.width ?? 512, height: m.height ?? 512, transparent: m.hasAlpha === true }))
      .catch(() => null);
    cache.set(imagePath, entry);
  }
  return entry;
}
