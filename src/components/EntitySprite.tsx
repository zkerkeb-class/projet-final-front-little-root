import React, { useEffect } from 'react';
import { Group, Sprite } from 'react-konva';
import { type Entity } from '../store/entityStore';
import { api } from '../api';
import { useAnimatedImage } from '../hooks/useAnimatedImage';

interface EntitySpriteProps {
  entity: Entity;
  size: number;
}

// here any because KonvaNodeComponent wouldn't work
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const Generic: React.FC<EntitySpriteProps & any> = ({ entity, size, ...extra }) => {
  const { image, animations, width, height, frameRate } = useAnimatedImage(entity.sprite)

  if (!image) return null;

  return (
    <Group
      x={entity.position.x}
      y={entity.position.y - height * size}
      offsetX={width / 2}
      scale={{ x: size * (entity.side !== 'left' ? 1 : -1), y: size }}
      { ... extra }
    >
      <Sprite
        ref={(node) => { if(node && !node.isRunning()) node.start(); }}
        image={image}
        animation={entity.animation}
        animations={animations}
        frameRate={frameRate}
      />
    </Group>
  );
};

export const Flag: React.FC<EntitySpriteProps> = ({ entity, size }) => {
  const handleFlagClick = () => {
    if (!entity.metadata?.eventId) return;
    api.post('/terrarium/events/found-item', { eventId: entity.metadata.eventId })
      .then(res => { if (res.status === 200) entity.remove() })
      .catch(err => console.error('Failed to claim item', err));
  };

  return (
    <Generic 
      entity={entity}
      size={size * 0.3}
      onClick={handleFlagClick}
      onTap={handleFlagClick}
    />
  );
}

export const EntitySprite: React.FC<Omit<EntitySpriteProps, 'size'>> = ({ entity }) => {
  const size = 0.7 + ((1.2 - 0.7) * (entity.position.y / 1024))

  useEffect(() => {
    let frameId: number;
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      // Only tick if the entity has the method and a valid dt
      if (entity.tick && dt > 0) entity.tick(dt);
      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [entity]);

  switch (entity.type) {
    case 'pet': return <Generic entity={entity} size={size} />;
    case 'discovery_flag': return <Flag entity={entity} size={size} />;
    default: return null;
  }
}

/* {feetOverlay && (<Shape
  width={feetOverlay.width}
  height={feetOverlay.height}
  sceneFunc={(context) => {
    // Use a temporary offscreen canvas to perform the globalCompositeOperation
    // This isolates the mask so it doesn't erase the background/asset layers below it
    const offscreenCanvas = document.createElement('canvas');
    offscreenCanvas.width = feetOverlay.width;
    offscreenCanvas.height = feetOverlay.height;
    const ctx = offscreenCanvas.getContext('2d');
    if (!ctx) return;
    
    if (spriteRef.current) {
      const sprite = spriteRef.current;
      const x = entity.position.x - (width / 2);
      const y = entity.position.y - (height - feetOffset);

      // Draw the current sprite frame onto the offscreen canvas to use as a mask
      ctx.drawImage(
        image!,
        animations[entity.animation as keyof typeof animations][sprite.frameIndex() * 4],
        animations[entity.animation as keyof typeof animations][sprite.frameIndex() * 4 + 1] + height - feetOffset - 6,
        128, 6, Math.floor(x), Math.floor(y) + height - feetOffset - 5, 128, 6
      );
      ctx.globalCompositeOperation = 'source-in';
    }
    ctx.drawImage(feetOverlay, 0, 0, ctx.canvas.width, ctx.canvas.height);

    const nativeCtx = context._context || context;
    nativeCtx.drawImage(offscreenCanvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
  }}
/>)} */
