import { useEffect, useState } from "react";
import useImage from "use-image";

interface SpriteMeta {
  width: number;
  height: number;
  frameRate: number;
  animations: { [key: string]: number[]; };
}


export const useAnimatedImage = (url: string): { image: HTMLImageElement | null } & SpriteMeta  => {
  const [image] = useImage(url + '.png');
  const [meta, setMeta] = useState<SpriteMeta | null>(null);

  useEffect(() => {
    if (meta || !image) return;
    fetch(url + '.json')
      .then(res => res.json())
      .catch(() => ({ // assume single line animation
        height: image.height, 
        width: image.height, 
        frameRate: 4, 
        animations: {'default': Array.from(
            { length: Math.floor(image.width / image.height) },
            (_, i) => [i * image.height, 0, image.height, image.height]
        ).flat() }
      }))
      .then(setMeta)
  }, [url, image, meta]);

  if (!image || !meta) return { image: null, width: 0, height: 0, frameRate: 0, animations: {} };
  return { image, ...meta };
}