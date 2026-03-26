import React, { useEffect, useRef, useState } from 'react';
import { Stage, Layer, Image as KonvaImage } from 'react-konva';
import { useWorldStore } from '../store/worldStore';
import { EntitySprite } from './EntitySprite';
import { DebugOverlay } from './DebugOverlay';
import { useEntityStore } from '../store/entityStore';
import { useLayers } from '../hooks/useLayers.ts';

interface TerrariumCanvasProps {
  duskOverlayUrl?: string;
  nightOverlayUrl?: string;
  dawnOverlayUrl?: string;
}

export const TerrariumCanvas: React.FC<TerrariumCanvasProps> = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [masks, ...layers] = useLayers()

  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  
  const entities = useEntityStore(state => state.entities).sort((a, b) => a.position.y - b.position.y);
  const navigation = useWorldStore(state => state.navigation);
  const loadMask = useWorldStore(state => state.loadMask);
  const setIsUserWatching = useWorldStore(state => state.setIsUserWatching);
  const setMousePosition = useWorldStore(state => state.setMousePosition);

  // const atmosphereOpacities = useEventStore(state => state.atmosphereOpacities);

  // // Load Images
  // const [duskImage] = useImage(duskOverlayUrl || '');
  // const [nightImage] = useImage(nightOverlayUrl || '');
  // const [dawnImage] = useImage(dawnOverlayUrl || '');

  useEffect(() => {
    if (!masks) return;
    Object.entries(masks).forEach(([name, url]) => loadMask(url, name as keyof typeof masks));
  }, [ masks, loadMask]);

  useEffect(() => {
    const handleVisibilityChange = () => { setIsUserWatching(!document.hidden); };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    setIsUserWatching(!document.hidden);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [setIsUserWatching]);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && navigation) {
        const containerWidth = containerRef.current.clientWidth;
        const containerHeight = containerRef.current.clientHeight;
        
        const scaleX = containerWidth / navigation.width;
        const scaleY = containerHeight / navigation.height;
        const bestScale = Math.min(scaleX, scaleY);
        
        setScale(bestScale);
        setDimensions({
          width: navigation.width * bestScale,
          height: navigation.height * bestScale
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [navigation]);

  if (!navigation || !masks) return <div className="loading-canvas pixel-box">Loading Map...</div>;

  return (
    <div 
      ref={containerRef} 
      style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
      // onMouseEnter={() => setIsUserWatching(true)}
      // onMouseLeave={() => {
      //   setIsUserWatching(false);
      //   setMousePosition(null);
      // }}
    >
      <Stage 
        width={dimensions.width} 
        height={dimensions.height}
        scaleX={scale}
        scaleY={scale}
        style={{ imageRendering: 'pixelated' }}
        onMouseMove={(e) => {
          const pos = e.target.getStage()?.getPointerPosition();
          if (pos) {
            setMousePosition({ x: pos.x / scale, y: pos.y / scale });
          }
        }}
      >
        <Layer imageSmoothingEnabled={false} listening={true}>

          {layers.map((layer, i) => (
            <React.Fragment key={`layer-${i}`}>
              {layer.map((asset, j) => (
                <KonvaImage 
                  key={`asset-${j}`}
                  image={asset} 
                  width={navigation.width} 
                  height={navigation.height} 
                />
              ))}
              {entities.filter(e => e.depth === i).map((entity) => ( <EntitySprite key={entity.id} entity={entity} /> ))}
            </React.Fragment>
          ))}
          
          {/* Atmosphere Overlays (Top of the sandwich) */}
          {/* {duskImage && atmosphereOpacities.dusk > 0 && (
            <KonvaImage image={duskImage} width={navigation.width} height={navigation.height} globalCompositeOperation="multiply" opacity={atmosphereOpacities.dusk} listening={false} />
          )}
          {nightImage && atmosphereOpacities.night > 0 && (
            <KonvaImage image={nightImage} width={navigation.width} height={navigation.height} globalCompositeOperation="multiply" opacity={atmosphereOpacities.night} listening={false} />
          )}
          {dawnImage && atmosphereOpacities.dawn > 0 && (
            <KonvaImage image={dawnImage} width={navigation.width} height={navigation.height} globalCompositeOperation="multiply" opacity={atmosphereOpacities.dawn} listening={false} />
          )} */}
          
          {/* Debug Masks */}
          <DebugOverlay masks={masks} />

        </Layer>
      </Stage>
    </div>
  );
};
