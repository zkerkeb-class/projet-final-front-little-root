import { create } from 'zustand';
import { findPath, getDistractionWaypoints, getRandomWalkablePoint, type Point } from '../utils/Pathfinder';
import { useWorldStore } from './worldStore';
import { useItemStore, type HiddenItem } from './itemStore';

export interface PathMeta {
  waypointQueue: Point[];
}

export interface ItemMeta {
  eventId: string;
  itemType: string;
}

export interface GoalMeta {
  item: HiddenItem;
}

export type Metadata = Partial<PathMeta & ItemMeta & GoalMeta>;

export type Action = 'SCARE' | 'GO_SLEEP' | 'SLEEP' | 'GO_SEEK' | 'SEEK' | 'DIG' | 'WANDER' | 'IDLE';
export type EntityType = 'pet' | 'discovery_flag';

export interface EntitiesState {
  entities: Entity[];
  add: (entity: Entity) => void;
  remove: (id: string) => void;
  find: (id: string) => Entity | undefined;
  update: (id: string, updates: Partial<Entity>) => void;
}

export const useEntityStore = create<EntitiesState>((set, get) => ({
  entities: [],
  add: (entity) => set((state) => ({ entities: (state.find(entity.id) ? state.entities : [ ...state.entities, entity ]) })),
  remove: (id) => set((state) => ({ entities: state.entities.filter(e => e.id !== id) })),
  find: (id) =>  get().entities.find(e => e.id === id),
  update: (id, updates) => set((state) => ({ entities: state.entities.map(e => e.id === id ? Object.assign(e, updates) as Entity : e) })),
}));

abstract class Entity {
  readonly id: string;
  readonly type: EntityType;
  readonly sprite: string;
  position: Point;
  depth: number;
  action?: Action;
  target?: Point | null;
  metadata?: Metadata;
  path?: Point[];

  speed: number = 20;
  side: 'left' | 'right' | null = null;
  animation: string = 'default';

  constructor(id: string, type: EntityType, sprite: string, position: Point, depth: number, metadata?: Metadata) {
    this.id = id;
    this.type = type;
    this.sprite = sprite;
    this.position = position;
    this.depth = depth;
    this.metadata = metadata;
    if (type === 'pet') this.setAction('WANDER')
  }

  protected update() {
    const store = useEntityStore.getState();
    store.update(this.id, this);
  }

  protected getDir(dest: Point) {
    const dx = dest.x - this.position.x;
    const dy = dest.y - this.position.y;
    if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) return 0

    const angle = Math.atan2(dy, dx);
    return ((Math.round(8 * angle / (2 * Math.PI) + 2) + 8) % 8) + 1;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected anim(_dir?: number): string {
    return 'default';
  }

  setAction(action: Action) {
    if (this.action === action) return;
    this.action = action;
    this.animation = this.anim();
  }

  updateMetadata(metadata: Metadata) {
    this.metadata = metadata;
    this.update();
  }

  remove() {
    const store = useEntityStore.getState();
    store.remove(this.id);
  }

  protected setPath() {
    const { navigation: navigation } = useWorldStore.getState();
    if (!navigation) return;
    if (!this.target || this.path) return;

    if ( ( this.metadata?.waypointQueue?.length || 0 ) == 0 ) { // direct path
      this.path = findPath(this.position, this.target, navigation)
      return;
    }

    this.path = []; // clumsy path
    let pos = this.position;
    for (const p of this.metadata!.waypointQueue!) {
      this.path = this.path.concat(findPath(pos, p, navigation))
      pos = p
    }
  }

  protected walk(dt: number) {
    const { navigation: navigation } = useWorldStore.getState();
    if (!navigation) return;
    if (!this.path || this.path.length === 0) {
      this.target = null;
      this.path = undefined;
      return;
    }

    const dest = { ...this.path[0] }
    const dx = dest.x - this.position.x;
    const dy = dest.y - this.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 0.2) { // reached position check next
      this.path.shift();
      if (!this.metadata?.waypointQueue || (this.metadata.waypointQueue.length || 0) == 0) return;
      const next = this.metadata.waypointQueue[0];
      if (Math.abs(dest.x - next.x) + Math.abs(dest.y - next.y) < 0.1) this.metadata.waypointQueue.shift(); 
      return;
    }
    
    const dir = this.getDir(dest);
    this.animation = this.anim(dir);
    this.side = dir === 0 || dir === 1 || dir === 5 ? null : dir < 5 ? 'right' : 'left';

    const toMove = Math.min(dist, this.speed * dt);
    this.depth = navigation.depthMap[Math.round(this.position.y) * navigation.width + Math.round(this.position.x)];
    this.position = { 
      x: this.position.x + (dx / dist) * toMove, 
      y: this.position.y + (dy / dist) * toMove
    };
  }

  abstract tick(dt: number): void;
}

export class DiscoveryFlag extends Entity {

  constructor(id: string, sprite: string, position: Point, depth: number, metadata?: Metadata) {
    super(id, 'discovery_flag', sprite, position, depth, metadata);
  }

  shouldRemove() {
    const { item } = this.metadata || {};
    return Date.now() > (item?.expiresAt || 0);
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  tick(_dt: number): void {
    if (this.shouldRemove()) this.remove();
  }
}

export class Pet extends Entity {
  private idleTill: number = Date.now();

  static readonly BLOCKING_ACTIONS: Action[] = ['SEEK', 'DIG'];

  constructor(id: string, sprite: string, position: Point, depth: number, metadata?: Metadata) {
    super(id, 'pet', sprite, position, depth, metadata);
  }

  protected anim(dir: number = 0) {
    switch (this.action) { // Specific actions
      // case 'SLEEP': return 'sleep';
      case 'DIG': return 'dig';
      case 'SEEK': return 'idle';
      case 'IDLE': return this.animation === 'side' ? 'idle_side' : 'idle';
    }

    return dir === 0 ? 'idle' : 'side'; // TODO temporary missing animations
    switch (dir) {
      case 1: return 'up';
      case 2: return 'up_side';
      case 3: return 'side';
      case 4: return 'down_side';
      case 5: return 'down';
      case 6: return 'down_side';
      case 7: return 'left';
      case 8: return 'up_side';
      default: return 'idle';
    }
  
  }

    setBehaviour() {
    const { navigation, hiding, periodOfDay, isUserWatching, trustLevel } = useWorldStore.getState();
    const { items } = useItemStore.getState();

    if (!hiding || !navigation || this.target || Pet.BLOCKING_ACTIONS.includes(this.action || 'IDLE')) return;
    
    // SCARE: low trust and user is focused on the page
    if (isUserWatching && trustLevel < 50) {
      if (hiding.isValid(this.position)) { // reached position and is properly hidden
        this.setAction('IDLE');
        console.log('[BRAIN] Hidden')
        return
      }

      // go hide directly
      this.setAction('SCARE');
      this.target = getRandomWalkablePoint(hiding || navigation);
      this.metadata = { ...this.metadata, waypointQueue: [] };

      console.log('[BRAIN] Scared')
      return;
    }

    // SLEEP: searches for a sleeping spot and then sleeps (give a bit of a timeout when the night falls by randomly trying to go sleep)
    if (periodOfDay() === 'night' && !isUserWatching) {
      if (this.action === 'SLEEP') return;

      if (this.action !== 'GO_SLEEP') { // not going or sleeping
        if (Math.random() >= 0.2) return; // randomly go sleep

        this.target = getRandomWalkablePoint(hiding || navigation);
        this.setAction('GO_SLEEP');
        this.metadata = { ...this.metadata, waypointQueue: [] };

        console.log('[BRAIN] Go sleep')
        return;
      }
      
      console.log('[BRAIN] Sleeping')
      this.setAction('SLEEP');
      return;
    }

    // SEARCH: when there exists a searchEvent find a search spot then idle and then dig
    if (items.length > 0) {
      if (this.action === 'DIG' || this.action === 'SEEK') return;

      if (this.action === 'GO_SEEK') {
        console.log('[BRAIN] Idle before digging (SEEK)')
        this.setAction('SEEK');
        
        const awaitDig = () => {
          const itemStore = useItemStore.getState();
          const item = itemStore.find(this.metadata?.item?.id);
          
          if (item) {
            useEntityStore.getState().add(new DiscoveryFlag(
              `flag_${item.id}`,
              '/entities/mound',
              { x: this.position.x, y: this.position.y + 2 },
              this.depth,
              { item }
            ));

            itemStore.remove(item.id);
          }

          this.setAction('IDLE');
          this.idleTill = Date.now() + 1000 + Math.random() * 1000;
          this.metadata = { 
            ...this.metadata, 
            waypointQueue: [], 
            item: undefined
          };
          this.update();
        }


        const awaitSeek = () => {
          console.log('[BRAIN] Digging')
          this.setAction('DIG');
          this.update();

          setTimeout(awaitDig, 2000);
        }

        setTimeout(awaitSeek, 2000);
        return;
      }

      this.target = getRandomWalkablePoint(navigation, true);
      if (!this.target) return; // will try again after

      this.setAction('GO_SEEK');
      this.metadata = { 
        ...this.metadata, 
        waypointQueue: [],
        item: items[0]
      };

      console.log('[BRAIN] Go seek')
      return;
    }

    // IDLE: a bit after wandering around
    if (this.action === 'WANDER') {
      this.idleTill = Date.now() + Math.random() * 10000;
      console.log('[BRAIN] Idle')
      this.setAction('IDLE');
      return
    }

    // WANDER: default behaviour
    if (this.idleTill > Date.now()) return;

    this.target = getRandomWalkablePoint(navigation);
    if (!this.target) return
    
    this.setAction('WANDER');
    this.metadata = { ...this.metadata, waypointQueue: [ ...getDistractionWaypoints(this.position, this.target, navigation, 3), this.target ] };

    console.log('[BRAIN] Wander')
  }

  tick(dt: number): void {
    this.setBehaviour();
    this.setPath();
    this.walk(dt);

    this.update()
  }
}
