import { useEffect, useState } from "react";
import { useMarket } from "../store/marketStore";

const getImageData = (images: HTMLImageElement[]): ImageDataArray => {
    if (images.length === 0) throw new Error('No images provided');

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not supported');


  canvas.width = Math.max(...images.map(img => img.width));
  canvas.height = Math.max(...images.map(img => img.height));

  // The browser handles PNG alpha blending automatically during drawImage
  images.forEach(img => ctx.drawImage(img, 0, 0));

  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
};

type LayersTypes = [{ navigation: ImageDataArray, hiding: ImageDataArray } | null, ... HTMLImageElement[][]]


export const useLayers = (): LayersTypes => {
  const owned = useMarket(state => state.owned);
  const ownsItem = useMarket(state => state.owns);
  const [result, setResult] = useState<LayersTypes>([null]);

  useEffect(() => {
    let isMounted = true;
    const tasks: { url: string; layer: number }[] = [];

    for (const item of owned.filter(item => item.type === 'element')) {
      for (const layer of item.layers) {
        if (layer.requires && !ownsItem(layer.requires)) continue;
        tasks.push({ url: layer.url, layer: layer.layer });
      }
    }

    const loadAll = async () => {
      try {
        const loadedEntries = await Promise.all(
          tasks.map(task => new Promise<{ img: HTMLImageElement; layer: number }>((res, rej) => {
            const img = new Image();
            img.crossOrigin = "anonymous"; // Prevents "tainted canvas" errors
            img.onload = () => res({ img, layer: task.layer });
            img.onerror = (err) => {
              console.warn("Layer loading failed", task.url);
              rej(err)
            }
            img.src = task.url;
          }))
        );

        if (!isMounted) return;

        const nav_images: HTMLImageElement[] = [];
        const hiding_images: HTMLImageElement[] = [];
        const layers: HTMLImageElement[][] = [];

        loadedEntries.forEach(({ img, layer }) => {
          if (layer === -2) hiding_images.push(img);
          else if (layer === -1) nav_images.push(img);
          else {
            layers[layer] ??= [];
            layers[layer].push(img);
          }
        });

        setResult([
          {  navigation: getImageData(nav_images), hiding: getImageData(hiding_images) }, 
          ...layers.filter(Boolean) // Remove empty slots
        ]);
      } catch (err) {
        console.error("Layer loading failed", err);
        setResult([null]);
      }
    };

    loadAll();
    return () => { isMounted = false; };
  }, [owned, ownsItem]);

  return result;
}