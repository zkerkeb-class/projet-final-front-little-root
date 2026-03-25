import { type NavigationMap } from './maskParser';

export interface Point {
  x: number;
  y: number;
}

interface Node {
  x: number;
  y: number;
  g: number;
  f: number;
  parent: Node | null;
}

class MinHeap<T> {
  private heap: T[];
  private compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.heap = [];
    this.compare = compare;
  }

  push(val: T) {
    this.heap.push(val);
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): T | undefined {
    if (this.heap.length === 0) return undefined;
    if (this.heap.length === 1) return this.heap.pop();
    const top = this.heap[0];
    this.heap[0] = this.heap.pop() as T;
    this.bubbleDown(0);
    return top;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  private bubbleUp(index: number) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.heap[index], this.heap[parent]) >= 0) break;
      this.swap(index, parent);
      index = parent;
    }
  }

  private bubbleDown(index: number) {
    while (true) {
      let smallest = index;
      const left = 2 * index + 1;
      const right = 2 * index + 2;

      if (left < this.heap.length && this.compare(this.heap[left], this.heap[smallest]) < 0) {
        smallest = left;
      }
      if (right < this.heap.length && this.compare(this.heap[right], this.heap[smallest]) < 0) {
        smallest = right;
      }

      if (smallest === index) break;
      this.swap(index, smallest);
      index = smallest;
    }
  }

  private swap(i: number, j: number) {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;
  }
}

// Manhattan with sqrt(2) diagonal
const getHeuristic = (dx: number, dy: number): number => {
  const min = Math.min(dx, dy);
  const max = Math.max(dx, dy);
  return (Math.SQRT2 * min) + (max - min); 
};

const getNeighbors = (x: number, y: number, width: number, height: number, collisionMap: Uint8Array): Point[] => {
  const neighbors: Point[] = [];
  const dirs = [
    { x: 0, y: -1 }, { x: 0, y: 1 },
    { x: -1, y: 0 }, { x: 1, y: 0 },
    { x: -1, y: -1 }, { x: 1, y: -1 },
    { x: -1, y: 1 }, { x: 1, y: 1 }
  ];

  for (const dir of dirs) {
    const nx = x + dir.x;
    const ny = y + dir.y;

    if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
      if (collisionMap[ny * width + nx] === 0) {
        // Simple corner cutting prevention
        if (dir.x !== 0 && dir.y !== 0) {
            if (collisionMap[y * width + nx] === 1 || collisionMap[ny * width + x] === 1) {
                continue;
            }
        }
        neighbors.push({ x: nx, y: ny });
      }
    }
  }
  return neighbors;
};

// Line of sight check for path smoothing (Bresenham's line algorithm)
const lineOfSight = (p1: Point, p2: Point, width: number, height: number, collisionMap: Uint8Array): boolean => {
  let x0 = Math.round(p1.x);
  let y0 = Math.round(p1.y);
  const x1 = Math.round(p2.x);
  const y1 = Math.round(p2.y);

  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = (x0 < x1) ? 1 : -1;
  const sy = (y0 < y1) ? 1 : -1;
  let err = dx - dy;

  while (true) {
    if (x0 < 0 || x0 >= width || y0 < 0 || y0 >= height) return false;
    if (collisionMap[y0 * width + x0] === 1) return false;

    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
  return true;
};

const smoothPath = (path: Point[], width: number, height: number, collisionMap: Uint8Array): Point[] => {
  if (path.length <= 2) return path;

  const smoothedPath = [path[0]];
  let currentIndex = 0;

  while (currentIndex < path.length - 1) {
    let furthestVisibleIndex = currentIndex + 1;

    for (let i = currentIndex + 2; i < path.length; i++) {
      if (lineOfSight(path[currentIndex], path[i], width, height, collisionMap)) {
        furthestVisibleIndex = i;
      } else {
        break; // Simplification for performance
      }
    }

    smoothedPath.push(path[furthestVisibleIndex]);
    currentIndex = furthestVisibleIndex;
  }

  return smoothedPath;
};

export const findPath = (start: Point, end: Point, map: NavigationMap): Point[] => {
  const { width, height, collisionMap } = map;

  const startX = Math.round(start.x);
  const startY = Math.round(start.y);
  const endX = Math.round(end.x);
  const endY = Math.round(end.y);

  if (startX < 0 || startX >= width || startY < 0 || startY >= height) return [];
  if (endX < 0 || endX >= width || endY < 0 || endY >= height) return [];
  if (collisionMap[startY * width + startX] === 1 || collisionMap[endY * width + endX] === 1) return [];

  const openSet = new MinHeap<Node>((a, b) => a.f - b.f);
  const closedSet = new Set<number>();
  
  const startNode: Node = { x: startX, y: startY, g: 0, f: getHeuristic(Math.abs(startX - endX), Math.abs(startY - endY)), parent: null };
  openSet.push(startNode);

  const maxIterations = 50000; 
  let iterations = 0;

  while (!openSet.isEmpty()) {
    iterations++;
    if (iterations > maxIterations) {
        console.warn("A* exceeded max iterations");
        return [];
    }

    const current = openSet.pop()!;
    const currentIndex = current.y * width + current.x;

    if (closedSet.has(currentIndex)) continue;
    closedSet.add(currentIndex);

    if (current.x === endX && current.y === endY) {
      const path: Point[] = [];
      let curr: Node | null = current;
      while (curr) {
        path.push({ x: curr.x, y: curr.y });
        curr = curr.parent;
      }
      path.reverse();
      return smoothPath(path, width, height, collisionMap);
    }

    const neighbors = getNeighbors(current.x, current.y, width, height, collisionMap);
    for (const neighbor of neighbors) {
      const neighborIndex = neighbor.y * width + neighbor.x;
      if (closedSet.has(neighborIndex)) continue;

      const isDiagonal = current.x !== neighbor.x && current.y !== neighbor.y;
      const moveCost = isDiagonal ? Math.SQRT2 : 1;
      const tentativeG = current.g + moveCost;
      const h = getHeuristic(Math.abs(neighbor.x - endX), Math.abs(neighbor.y - endY));
      
      openSet.push({
        x: neighbor.x,
        y: neighbor.y,
        g: tentativeG,
        f: tentativeG + h,
        parent: current
      });
    }
  }

  return []; 
};

export const getRandomWalkablePoint = (map: NavigationMap, preferLight: boolean = false): Point | null => {
  const { width, height, collisionMap } = map;
  const maxAttempts = 200;
  let point = null;
  for (let i = 0; i < maxAttempts; i++) {
    const x = Math.floor(Math.random() * width);
    const y = Math.floor(Math.random() * height);
    if (collisionMap[y * width + x] === 0) {
      if (preferLight) {
        const depth = map.depthMap[y * width + x];
        point = { x, y };
      
        if (depth > 0) return { x, y };
        point = { x, y };
        continue;
      }
      return { x, y };
    }
  }
  return point;
};

const getRandomPointInRadius = (center: Point, radius: number, map: NavigationMap): Point | null => {
  const { width, height, collisionMap } = map;
  const maxAttempts = 20;

  for (let i = 0; i < maxAttempts; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    const x = Math.round(center.x + r * Math.cos(angle));
    const y = Math.round(center.y + r * Math.sin(angle));

    if (x >= 0 && x < width && y >= 0 && y < height) {
      if (collisionMap[y * width + x] === 0) {
        return { x, y };
      }
    }
  }
  return null;
};

export const getDistractionWaypoints = (start: Point, end: Point, map: NavigationMap, count: number = 1): Point[] => {
  const waypoints: Point[] = [];
  const dx = end.x - start.x;
  const dy = end.y - start.y;

  for (let i = 1; i <= count; i++) {
    const fraction = i / (count + 1);
    const centerBase = {
      x: start.x + dx * fraction,
      y: start.y + dy * fraction
    };
    const radius = 50 + Math.random() * 50;
    const distraction = getRandomPointInRadius(centerBase, radius, map);
    if (distraction) {
      waypoints.push(distraction);
    }
  }
  return waypoints;
};