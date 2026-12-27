import { CAVE } from './cave';
import { INN } from './inn';
import { human } from './looks';
import { RIVERSIDE } from './riverside';
import { TOWN } from './town';
import { VANE_HOUSE_1F, VANE_HOUSE_2F } from './vaneHouse';
import type { EntityDef, SceneDef, SceneId } from './types';

export const SCENES: Record<SceneId, SceneDef> = { town: TOWN, inn: INN, riverside: RIVERSIDE, vaneHouse1f: VANE_HOUSE_1F, vaneHouse2f: VANE_HOUSE_2F, cave: CAVE };

/** 始まりの場面 */
export const START_SCENE: SceneId = 'town';

export const HERO: EntityDef = { x: 11, y: 18, spd: 6, look: { ...human('#6b3d22', '#3b5dc9', '#29366f', '#5d4a3a'), scarf: ['#e0402f', '#94222c'] } };
