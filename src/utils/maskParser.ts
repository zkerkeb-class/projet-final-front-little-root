import type { Point } from "./Pathfinder";

export class NavigationMap {
  width: number;
  height: number;
  collisionMap: Uint8Array; // 0 for walkable, 1 for collision
  depthMap: Uint8Array; // indices for depth based on luminance
  uniqueColors: string[]; // sorted hex colors from darkest to lightest*

  constructor(width: number, height: number, collisionMap: Uint8Array, depthMap: Uint8Array, uniqueColors: string[]) {
    this.width = width;
    this.height = height;
    this.collisionMap = collisionMap;
    this.depthMap = depthMap;
    this.uniqueColors = uniqueColors;
  }

  isValid(Point: Point): boolean {
    const idx = Math.floor(Point.y) * this.width + Math.floor(Point.x);
    return this.collisionMap[idx] === 0;
  }
}

/**
 * Converts RGB values to a Hex string.
 */
const rgbToHex = (r: number, g: number, b: number): string => {
  return '#' + [r, g, b].map(x => {
    const hex = x.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  }).join('');
};

/**
 * Calculates luminance from RGB values.
 */
const getLuminance = (r: number, g: number, b: number): number => {
  return 0.299 * r + 0.587 * g + 0.114 * b;
};

export const parseNavigationMask = (data: ImageDataArray): NavigationMap => {
  const width = Math.sqrt(data.length / 4);
  const height = width;

  const collisionMap = new Uint8Array(width * height);
  const depthMap = new Uint8Array(width * height);
  
  const colorMap = new Map<string, number>(); // hex -> luminance
  const pixelHexes = new Array<string>(width * height);
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    
    const pixelIndex = i / 4;
    
    // Treat completely transparent or black (#000000) as collision
    if (a === 0 || (r === 0 && g === 0 && b === 0)) {
      collisionMap[pixelIndex] = 1; // 1 = collision
      pixelHexes[pixelIndex] = '#000000';
    } else {
      collisionMap[pixelIndex] = 0; // 0 = walkable
      const hex = rgbToHex(r, g, b);
      pixelHexes[pixelIndex] = hex;
      
      if (!colorMap.has(hex)) {
        colorMap.set(hex, getLuminance(r, g, b));
      }
    }
  }
  
  // Sort colors: Darkest to Lightest
  const uniqueColorsData = Array.from(colorMap.entries()).map(([hex, luminance]) => ({ hex, luminance }));
  uniqueColorsData.sort((a, b) => a.luminance - b.luminance);
  const uniqueColors = uniqueColorsData.map(c => c.hex);
  
  // Map each pixel to its depth index
  for (let i = 0; i < pixelHexes.length; i++) {
    if (collisionMap[i] === 1) {
      depthMap[i] = 0; // Depth index 0 for collision
    } else {
      const hex = pixelHexes[i];
      // +1 so index 0 can mean collision/background, and 1+ are the valid depth layers
      // If you want index 0 to mean the first layer, just use indexOf.
      depthMap[i] = uniqueColors.indexOf(hex);
    }
  }
      
  return new NavigationMap(
    width,
    height,
    collisionMap,
    depthMap,
    uniqueColors
  );
};
