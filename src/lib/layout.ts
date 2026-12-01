// Places detection boxes correctly on top of a photo shown with resizeMode "contain".
//
// Phones have different screen shapes (iPhone vs Android, notches, edge-to-edge), so the photo
// is usually letterboxed. Backend boxes are fractions of the PHOTO, so we must first work out
// where the photo actually sits inside its container.

import type { BBox } from '@/src/types/api';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The area a photo of imgW x imgH occupies inside a boxW x boxH container (contain-fit, centred). */
export function containRect(imgW: number, imgH: number, boxW: number, boxH: number): Rect {
  if (imgW <= 0 || imgH <= 0 || boxW <= 0 || boxH <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const scale = Math.min(boxW / imgW, boxH / imgH);
  const width = imgW * scale;
  const height = imgH * scale;
  return { x: (boxW - width) / 2, y: (boxH - height) / 2, width, height };
}

/** Converts a fractional box to absolute style values inside the container. */
export function bboxToStyle(b: BBox, photo: Rect) {
  return {
    left: photo.x + b.x * photo.width,
    top: photo.y + b.y * photo.height,
    width: b.w * photo.width,
    height: b.h * photo.height,
  };
}

/** The area a photo of imgW x imgH occupies when it covers a boxW x boxH container (cover-fit, centred). */
export function coverRect(imgW: number, imgH: number, boxW: number, boxH: number): Rect {
  if (imgW <= 0 || imgH <= 0 || boxW <= 0 || boxH <= 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  const scale = Math.max(boxW / imgW, boxH / imgH);
  const width = imgW * scale;
  const height = imgH * scale;
  return { x: (boxW - width) / 2, y: (boxH - height) / 2, width, height };
}
