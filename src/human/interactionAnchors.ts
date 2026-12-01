import type {
  HumanBehaviorId,
  HumanInstance,
  InteractionAnchor,
  LabObject,
  Rotation3Deg,
  Vector3Mm,
} from '../types/lab';
import { degToRad } from '../utils/units';

export function getObjectInteractionAnchors(obj: LabObject): InteractionAnchor[] {
  const w = obj.dimensionsMm.width;
  const d = obj.dimensionsMm.depth;

  if (obj.type === 'chair' || obj.templateId === 'tpl-chair-blue-folding') {
    return [
      {
        anchorId: 'seat_main',
        type: 'seat',
        label: 'Seat Anchor (Ngồi trên ghế)',
        localPositionMm: { x: 0, y: 0, z: 20 },
        localRotationDegY: 0,
      },
    ];
  }

  if (
    obj.type === 'desk_parametric' ||
    obj.type === 'table_wooden_large' ||
    obj.type === 'table' ||
    obj.type === 'workbench' ||
    obj.type === 'steel_workbench' ||
    obj.type === 'integrated_desk_bench' ||
    obj.templateId === 'desk_grey_panel'
  ) {
    return [
      {
        anchorId: 'keyboard_front',
        type: 'keyboard',
        label: 'Keyboard Anchor (Ngồi làm việc)',
        localPositionMm: { x: 0, y: 0, z: d / 2 + 380 },
        localRotationDegY: 180,
      },
      {
        anchorId: 'observe_front',
        type: 'observation',
        label: 'Observation Anchor (Đứng cạnh bàn)',
        localPositionMm: { x: w * 0.35, y: 0, z: d / 2 + 580 },
        localRotationDegY: 180,
      },
    ];
  }

  if (obj.type === 'tv_stand') {
    return [
      {
        anchorId: 'present_side',
        type: 'presentation',
        label: 'Presentation Anchor (Thuyết trình)',
        localPositionMm: { x: w * 0.65, y: 0, z: d / 2 + 420 },
        localRotationDegY: 30,
      },
    ];
  }

  if (
    obj.type === 'cnc' ||
    obj.type === 'cnc_laser_enclosure' ||
    obj.type === 'cnc_micromill_2000' ||
    obj.type === 'cnc_mirac_pc' ||
    obj.type === 'spindle_test_rig' ||
    obj.type === 'equipment' ||
    obj.type === 'electrical_control_cabinet' ||
    obj.type === 'bowl_feeder_vision_system'
  ) {
    return [
      {
        anchorId: 'operator_front',
        type: 'operator',
        label: 'Operator Anchor (Vận hành máy)',
        localPositionMm: { x: 0, y: 0, z: d / 2 + 540 },
        localRotationDegY: 180,
      },
      {
        anchorId: 'control_panel',
        type: 'control_panel',
        label: 'Control Panel Anchor (Bảng điều khiển)',
        localPositionMm: { x: w * 0.25, y: 0, z: d / 2 + 480 },
        localRotationDegY: 180,
      },
      {
        anchorId: 'observe_machine',
        type: 'observation',
        label: 'Observation Anchor (Quan sát)',
        localPositionMm: { x: -w * 0.3, y: 0, z: d / 2 + 820 },
        localRotationDegY: 165,
      },
    ];
  }

  return [
    {
      anchorId: 'observe_default',
      type: 'observation',
      label: 'Observation Anchor',
      localPositionMm: { x: 0, y: 0, z: d / 2 + 520 },
      localRotationDegY: 180,
    },
  ];
}

export function getSuggestedBehaviorForAnchor(
  anchor: InteractionAnchor,
  fallback: HumanBehaviorId
): HumanBehaviorId {
  switch (anchor.type) {
    case 'seat':
      return 'sitting';
    case 'keyboard':
      return 'computer_working';
    case 'operator':
    case 'control_panel':
      return 'machine_operating';
    case 'presentation':
      return 'presenting';
    case 'observation':
      return 'observing';
    default:
      return fallback;
  }
}

export function resolveHumanWorldTransform(
  instance: HumanInstance,
  objects: LabObject[]
): { position: Vector3Mm; rotation: Rotation3Deg } {
  if (!instance.targetObjectId) {
    return {
      position: instance.position,
      rotation: instance.rotation,
    };
  }

  const target = objects.find((o) => o.id === instance.targetObjectId);
  if (!target) {
    return {
      position: instance.position,
      rotation: instance.rotation,
    };
  }

  const anchors = getObjectInteractionAnchors(target);
  const anchor =
    anchors.find((a) => a.anchorId === instance.interactionAnchorId) ?? anchors[0];

  const offset = instance.manualOffsetMm ?? { x: 0, y: 0, z: 0 };
  const lx = (anchor?.localPositionMm.x ?? 0) + offset.x;
  const ly = (anchor?.localPositionMm.y ?? 0) + offset.y;
  const lz = (anchor?.localPositionMm.z ?? 0) + offset.z;

  const rad = degToRad(target.rotationDeg.y || 0);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // Three.js Y-rotation local (lx, lz) -> world XZ
  const wx = target.positionMm.x + lx * cos + lz * sin;
  const wz = target.positionMm.z - lx * sin + lz * cos;
  const wy = Math.max(0, target.positionMm.y + ly);

  const worldRotY = (((target.rotationDeg.y || 0) + (anchor?.localRotationDegY ?? 0)) % 360 + 360) % 360;

  return {
    position: {
      x: Math.round(wx),
      y: Math.round(wy),
      z: Math.round(wz),
    },
    rotation: {
      x: 0,
      y: Math.round(worldRotY),
      z: 0,
    },
  };
}
