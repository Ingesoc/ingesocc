/**
 * Validación de videos compartida por el admin y `CloudinaryService`.
 * Solo se aceptan formatos que Cloudinary procesa de forma nativa y que los
 * navegadores reproducen sin plugins.
 */

export const ACCEPTED_VIDEO_MIME_TYPES = ['video/mp4', 'video/webm'] as const;

export const ACCEPTED_VIDEO_TYPES_LABEL = 'MP4 o WebM';

const ACCEPTED_VIDEO_EXTENSIONS = ['mp4', 'webm'] as const;

/** Límite para la galería de operaciones: 50 MB. */
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export function isAcceptableVideoFile(file: File): boolean {
  if (!ACCEPTED_VIDEO_MIME_TYPES.includes(file.type as (typeof ACCEPTED_VIDEO_MIME_TYPES)[number])) {
    return false;
  }
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return (ACCEPTED_VIDEO_EXTENSIONS as readonly string[]).includes(extension);
}

export const VIDEO_VALIDATION_MESSAGES = {
  format: `Formato de video no soportado. Solo se aceptan ${ACCEPTED_VIDEO_TYPES_LABEL}.`,
  size: (maxMb: number) => `El video supera el tamaño permitido (máximo ${maxMb} MB).`,
} as const;

export function validateVideoFile(file: File, maxBytes: number = MAX_VIDEO_BYTES): string | null {
  if (!isAcceptableVideoFile(file)) {
    return VIDEO_VALIDATION_MESSAGES.format;
  }
  if (file.size > maxBytes) {
    return VIDEO_VALIDATION_MESSAGES.size(Math.round(maxBytes / (1024 * 1024)));
  }
  return null;
}
