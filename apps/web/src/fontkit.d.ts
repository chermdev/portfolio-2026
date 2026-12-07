// The few fontkit APIs the Secret Santa card uses (fontkit ships no types; @types/fontkit isn't worth a dependency for this).
declare module 'fontkit' {
  export interface Font {
    unitsPerEm: number;
    layout(text: string): { glyphs: { path: { toSVG(): string } }[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] };
  }
  export function create(buffer: Buffer): Font;
}
