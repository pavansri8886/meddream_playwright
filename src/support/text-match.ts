// OCR mixes up some characters (i / l / 1, o / 0) and sometimes adds or drops
// spaces and underscores. Normalise both sides the same way before comparing.
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s_]+/g, '')
    .replace(/[i1|]/g, 'l')
    .replace(/o/g, '0');
}

export function ocrContains(ocrText: string, expected: string): boolean {
  return normalize(ocrText).includes(normalize(expected));
}
