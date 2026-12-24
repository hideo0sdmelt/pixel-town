import { INN } from './inn';
import { human } from './looks';
import { RIVERSIDE } from './riverside';
import { TOWN } from './town';
import type { EntityDef, SceneDef, SceneId } from './types';

export const SCENES: Record<SceneId, SceneDef> = { town: TOWN, inn: INN, riverside: RIVERSIDE };

/** 始まりの場面 */
export const START_SCENE: SceneId = 'town';

export const HERO: EntityDef = { x: 11, y: 18, spd: 6, look: human('#6b3d22', '#3b5dc9', '#29366f', '#5d4a3a') };
