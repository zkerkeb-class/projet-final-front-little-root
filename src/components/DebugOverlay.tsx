import React, { useMemo } from 'react';
import { Line, Circle, Group, Image } from 'react-konva';
import { useWorldStore } from '../store/worldStore';
import type { Point } from '../utils/Pathfinder';
import { useEntityStore } from '../store/entityStore';

interface DebugOverlayProps {
  masks: { navigation: ImageDataArray | null, hiding: ImageDataArray | null }
}

const imageDataToCanvas = (
  data: ImageDataArray, 
  width: number, 
  height: number
): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  
  if (ctx) {
    const imageData = new ImageData(data, width, height);
    ctx.putImageData(imageData, 0, 0);
  }
  
  return canvas;
};

export const DebugOverlay: React.FC<DebugOverlayProps> = ({ masks }) => {
  const navigation = useWorldStore(state => state.navigation);
  const entities = useEntityStore(state => state.entities);
  const debug = useWorldStore(state => state.debug);
  
  const [hidingImage, navigationImage] = useMemo(() => !navigation ? [null, null] : [
    masks.hiding ? imageDataToCanvas(masks.hiding, navigation.width, navigation.height): null,
    masks.navigation ? imageDataToCanvas(masks.navigation, navigation.width, navigation.height): null
  ], [masks, navigation])
  if (!navigation) return null;

  return (
    <React.Fragment>
      {debug.showNavMask && navigationImage && (
        <Image image={navigationImage} width={navigation.width} height={navigation.height} opacity={0.3} listening={false} />
      )}
      {debug.showHidingMask && hidingImage && (
        <Image image={hidingImage} width={navigation.width} height={navigation.height} opacity={0.3} listening={false} />
      )}
      {debug.showPaths && entities.map(entity => {
        if (!entity.path || entity.path.length === 0) return null;

        // Flatten the points array for Konva Line [x1, y1, x2, y2, ...]
        const points = [  entity.position, ...entity.path ].flatMap(p => [p.x, p.y]);

        return (
          <Group key={`debug-${entity.id}`}>
            {/* Draw Path */}
            <Line
              points={points}
              stroke={entity.action === 'SCARE' ? 'red' : 'purple'}
              strokeWidth={2}
              opacity={0.7}
              lineCap="round"
              lineJoin="round"
              dash={[5, 5]}
            />
            
            {/* Draw Target Crosshair */}
            {entity.target && (
              <Group x={entity.target.x} y={entity.target.y}>
                <Line points={[-5, 0, 5, 0]} stroke="yellow" strokeWidth={2} />
                <Line points={[0, -5, 0, 5]} stroke="yellow" strokeWidth={2} />
                <Circle radius={5} stroke="yellow" strokeWidth={1} />
              </Group>
            )}

            {/* Draw Waypoints (if it's clumsy) */}
            {entity.metadata?.waypointQueue?.map((wp: Point, i: number) => (
              <Circle 
                key={`wp-${i}`} 
                x={wp.x} 
                y={wp.y} 
                radius={3} 
                fill="orange" 
              />
            ))}

            {/* Draw Feet Hitbox Radius */}
            <Circle
              x={entity.position.x}
              y={entity.position.y}
              radius={10}
              stroke="blue"
              strokeWidth={1}
              opacity={0.5}
            />
          </Group>
        );
      })}
    </React.Fragment>
  );
};
