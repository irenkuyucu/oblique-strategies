import * as THREE from "three";
import { buildCardCanvas } from "./cardCanvas";

const CACHE_LIMIT = 40;
const DEFAULT_CARD_WIDTH = 3.0;
const DEFAULT_CARD_HEIGHT = 1.85;
const DEFAULT_EDGE_RADIUS = Math.min(
  0.08,
  DEFAULT_CARD_WIDTH * 0.04,
  DEFAULT_CARD_HEIGHT * 0.06
);
const DEFAULT_BACKGROUND = "#f9f9f4";

export const CARD_TEXTURE_SETTINGS = {
  cardWidth: DEFAULT_CARD_WIDTH,
  cardHeight: DEFAULT_CARD_HEIGHT,
  edgeRadius: DEFAULT_EDGE_RADIUS,
  backgroundColor: DEFAULT_BACKGROUND,
};

const textureCache = new Map();

const buildCacheKey = ({
  bodyText = "",
  bulletItems = [],
  edgeRadius = DEFAULT_EDGE_RADIUS,
  cardWidth = DEFAULT_CARD_WIDTH,
  cardHeight = DEFAULT_CARD_HEIGHT,
  backgroundColor = DEFAULT_BACKGROUND,
  textColor = "#262626",
} = {}) =>
  JSON.stringify({
    bodyText,
    bulletItems,
    edgeRadius,
    cardWidth,
    cardHeight,
    backgroundColor,
    textColor,
  });

const buildTexture = ({
  bodyText = "",
  bulletItems = [],
  edgeRadius = DEFAULT_EDGE_RADIUS,
  cardWidth = DEFAULT_CARD_WIDTH,
  cardHeight = DEFAULT_CARD_HEIGHT,
  backgroundColor = DEFAULT_BACKGROUND,
  textColor = "#262626",
} = {}) => {
  const canvas = buildCardCanvas({
    bodyText,
    bulletItems,
    edgeRadius,
    cardWidth,
    cardHeight,
    backgroundColor,
    textColor,
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
};

const pruneCache = () => {
  if (textureCache.size <= CACHE_LIMIT) return;
  const entries = Array.from(textureCache.entries()).sort(
    (a, b) => a[1].lastUsed - b[1].lastUsed
  );
  const excess = entries.slice(0, textureCache.size - CACHE_LIMIT);
  for (const [key, entry] of excess) {
    entry.texture.dispose();
    textureCache.delete(key);
  }
};

export const getCardTexture = (options = {}) => {
  const key = buildCacheKey(options);
  const existing = textureCache.get(key);
  if (existing) {
    existing.lastUsed = performance.now();
    return existing.texture;
  }
  const texture = buildTexture(options);
  textureCache.set(key, { texture, lastUsed: performance.now() });
  pruneCache();
  return texture;
};

export const preloadCardTexture = (options = {}) => {
  getCardTexture(options);
};
