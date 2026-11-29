import React, { useMemo, useRef } from 'react';
import { Html, Text, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Airport } from '../../types';

type LayerVisibility = {
  runways: boolean;
  taxiways: boolean;
  terminals: boolean;
  aircraft: boolean;
  flightPaths: boolean;
  lighting: boolean;
  labels: boolean;
};

type AircraftData = {
  id: string;
  position: [number, number, number];
  heading: number;
  color: string;
  airline: string;
  airlineId?: string;
  aircraftType: string;
  status: string;
  flightId: string;
  runwayId?: string;
  gate?: string;
  label: string;
  movementType: 'arrival' | 'departure';
};

interface AirportSceneProps {
  airport: Airport;
  selectedFlightId?: string | null;
  onSelectFlight?: (flightId: string) => void;
  selectedRunwayId?: string | null;
  onSelectRunway?: (runwayId: string) => void;
  layerVisibility: LayerVisibility;
  aircraftData?: AircraftData[];
  nightMode?: boolean;
}

const runwayLength = (runway: Airport['runways'][number]) => runway.lengthM / 100;
const runwayWidth = (runway: Airport['runways'][number]) => Math.max(4.4, runway.widthM / 10);
const runwayX = (index: number, count: number) => (index - (count - 1) / 2) * 17;

function gateStand(gate: string | undefined, fallbackIndex: number, assignedSlot?: number): [number, number] {
  const terminal = Number(gate?.match(/T(\d+)/i)?.[1] || 1);
  const numbers = gate?.match(/\d+/g);
  const gateNumber = numbers?.length ? Number(numbers[numbers.length - 1]) : fallbackIndex + 1;
  const preferredIndex = ((gateNumber - 1 + (terminal - 1) * 4) % 12 + 12) % 12;
  const standIndex = assignedSlot ?? preferredIndex;
  return [-42 + standIndex * 7.6, 20];
}

function GroundMark({ position, size, color = '#f4f4ec', rotation = 0 }: {
  position: [number, number, number]; size: [number, number]; color?: string; rotation?: number;
}) {
  return <mesh position={position} rotation={[-Math.PI / 2, 0, rotation]}>
    <planeGeometry args={size} />
    <meshBasicMaterial color={color} />
  </mesh>;
}

function Runway({ runway, x, selected, onSelect, labels }: {
  runway: Airport['runways'][number]; x: number; selected: boolean; onSelect: () => void; labels: boolean;
}) {
  const length = runwayLength(runway);
  const width = runwayWidth(runway);
  const surface = runway.status === 'closed' ? '#1e1e1e' : '#1a1e22';
  const numberText = runway.identifier.split('/');
  const shoulders = width + 1.3;
  return <group position={[x, 0, 0]} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
    {/* Shoulder / blast pad */}
    <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[shoulders, length + 2]} />
      <meshStandardMaterial color="#2d3222" roughness={1} />
    </mesh>
    {/* Main pavement */}
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[width, length]} />
      <meshStandardMaterial color={surface} roughness={0.95} metalness={0.05} />
    </mesh>
    {/* Selection highlight */}
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width, length]} />
      <meshBasicMaterial color="#00d4ff" transparent opacity={selected ? 0.1 : 0} depthWrite={false} />
    </mesh>
    {/* Edge stripes */}
    {[-1, 1].map((side) => <GroundMark key={`edge-${side}`} position={[side * (width / 2 - 0.18), 0.025, 0]} size={[0.13, length - 1]} />)}
    {/* Centerline dashes */}
    {Array.from({ length: Math.floor(length / 3.2) }, (_, i) => (
      <GroundMark key={`center-${i}`} position={[0, 0.026, -length / 2 + 2 + i * 3.2]} size={[0.17, 1.55]} />
    ))}
    {/* Threshold + TDZ markings at both ends */}
    {[-1, 1].map((end) => <React.Fragment key={`threshold-${end}`}>
      {Array.from({ length: 8 }, (_, i) => (
        <GroundMark key={`bar-${i}`} position={[-width * 0.39 + i * width * 0.78 / 7, 0.028, end * (length / 2 - 1.8)]} size={[0.32, 2.5]} />
      ))}
      {[-1, 1].map((side) => <React.Fragment key={`touch-${side}`}>
        {[0, 1, 2].map((n) => <GroundMark key={n} position={[side * (width * 0.25 + n * 0.38), 0.028, end * (length / 2 - 6 - n * 2.5)]} size={[0.2, 1.6]} />)}
      </React.Fragment>)}
      {/* Hold-short bar */}
      <GroundMark position={[0, 0.03, end * (length / 2 - 4.2)]} size={[width * 0.7, 0.12]} color="#f5d65a" />
    </React.Fragment>)}
    {/* Runway designation numbers */}
    {labels && numberText.map((number, end) => <Text key={`${number}-${end}`} position={[0, 0.04, end === 0 ? -length / 2 + 4.5 : length / 2 - 4.5]} rotation={[-Math.PI / 2, 0, end === 0 ? 0 : Math.PI]} fontSize={1.45} color="#f7f7ee" anchorX="center" anchorY="middle" outlineWidth={0.015} outlineColor="#f7f7ee">{number}</Text>)}
    {/* Edge lights */}
    {Array.from({ length: Math.floor(length / 5) }, (_, i) => [-1, 1].map((side) => (
      <mesh key={`light-${i}-${side}`} position={[side * (width / 2 - 0.08), 0.055, -length / 2 + i * 5]}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshBasicMaterial color={i < 3 ? '#39e5ff' : '#fff6d5'} />
      </mesh>
    )))}
    {/* Threshold lights: green primary, red secondary */}
    {[-1, 1].map((end) => <React.Fragment key={`end-${end}`}>
      {[-2, -1, 0, 1, 2].map((offset) => <mesh key={offset} position={[offset * width / 5, 0.07, end * length / 2]}>
        <sphereGeometry args={[0.1, 8, 6]} />
        <meshBasicMaterial color={end < 0 ? '#45f1a3' : '#ff5b55'} />
      </mesh>)}
    </React.Fragment>)}
    {/* Invisible wide pick surface */}
    <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width + 2, length + 2]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  </group>;
}

function Taxiway({ from, to, width = 2.5, centerline = false }: {
  from: [number, number]; to: [number, number]; width?: number; centerline?: boolean;
}) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const middle: [number, number, number] = [(from[0] + to[0]) / 2, 0.015, (from[1] + to[1]) / 2];
  return <group>
    {/* Taxiway shoulder */}
    <mesh position={[middle[0], -0.02, middle[2]]} rotation={[-Math.PI / 2, 0, angle]} receiveShadow>
      <planeGeometry args={[width + 0.8, length + 0.4]} /><meshStandardMaterial color="#2d3222" roughness={1} />
    </mesh>
    {/* Taxiway pavement */}
    <mesh position={middle} rotation={[-Math.PI / 2, 0, angle]} receiveShadow>
      <planeGeometry args={[width, length]} /><meshStandardMaterial color="#252c2e" roughness={0.95} />
    </mesh>
    {centerline && Array.from({ length: Math.floor(length / 3) }, (_, i) => {
      const t = (i + 0.5) / Math.floor(length / 3);
      return <GroundMark key={i} position={[from[0] + dx * t, 0.035, from[1] + dz * t]} size={[0.08, 1.15]} color="#f4ca32" rotation={angle} />;
    })}
  </group>;
}

function Terminal({ airport, centerX }: { airport: Airport; centerX: number }) {
  const spans = Math.max(17, Math.min(airport.totalGates / 3.3, 28));
  return <group position={[centerX, 0, 30]}>
    {/* Main concourse */}
    <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
      <boxGeometry args={[spans, 5.2, 7]} />
      <meshStandardMaterial color="#1a2535" roughness={0.6} metalness={0.2} />
    </mesh>
    {/* Airside wing */}
    <mesh position={[0, 3.9, -7]} castShadow receiveShadow>
      <boxGeometry args={[spans * 0.78, 3.8, 9]} />
      <meshStandardMaterial color="#16202e" roughness={0.55} metalness={0.15} />
    </mesh>
    {/* Roof parapet */}
    <mesh position={[0, 5.35, -7]} castShadow>
      <boxGeometry args={[spans * 0.82, 0.35, 9.3]} />
      <meshStandardMaterial color="#2a3545" metalness={0.4} roughness={0.3} />
    </mesh>
    {/* Glass curtain wall – blue-tinted and emissive for night glow */}
    <mesh position={[0, 2.5, -3.58]}>
      <boxGeometry args={[spans * 0.95, 3.2, 0.12]} />
      <meshStandardMaterial color="#1a4a66" metalness={0.7} roughness={0.1} emissive="#0a3050" emissiveIntensity={0.6} transparent opacity={0.85} />
    </mesh>
    {/* Mullions */}
    {Array.from({ length: 13 }, (_, i) => <mesh key={`mullion-${i}`} position={[-spans * 0.46 + i * spans * 0.92 / 12, 2.55, -3.68]}>
      <boxGeometry args={[0.08, 3.45, 0.08]} /><meshStandardMaterial color="#c0ccd5" metalness={0.3} roughness={0.4} />
    </mesh>)}
    {/* Terminal interior lights */}
    {Array.from({ length: 5 }, (_, i) => <pointLight key={i} position={[-spans * 0.4 + i * spans * 0.2, 3, -5]} intensity={0.3} distance={12} color="#fff8e0" />)}
    {/* Piers / gate fingers */}
    {[-1, 0, 1].map((side, i) => <group key={i} position={[side * spans * 0.29, 0, -12]}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <boxGeometry args={[4.6, 3.2, 8]} /><meshStandardMaterial color="#1a2535" roughness={0.6} />
      </mesh>
      {/* Jetbridge lights */}
      <pointLight position={[0, 2.5, -4]} intensity={0.2} distance={6} color="#ffe8b0" />
      {[0, 1].map((gate) => <group key={gate} position={[(gate - 0.5) * 2.6, 0, -5]}>
        <mesh position={[0, 1.5, -2]} castShadow>
          <boxGeometry args={[1.3, 1.2, 4]} /><meshStandardMaterial color="#1f2e3e" />
        </mesh>
        <mesh position={[0, 2.3, -3.5]} castShadow>
          <boxGeometry args={[1.3, 0.14, 1.2]} /><meshStandardMaterial color="#2a3a4a" />
        </mesh>
      </group>)}
    </group>)}
    {/* Roof sections */}
    {[-1, 1].map((side) => <mesh key={side} position={[side * spans * 0.25, 5.35, 0]} castShadow>
      <boxGeometry args={[spans * 0.48, 0.35, 7.6]} /><meshStandardMaterial color="#1e2d3e" roughness={0.5} />
    </mesh>)}
    {/* Landside access road */}
    <mesh position={[0, 0.025, 7]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[spans + 7, 2.5]} /><meshStandardMaterial color="#1a1f1f" roughness={1} />
    </mesh>
    <GroundMark position={[0, 0.04, 7]} size={[spans, 0.09]} color="#e0bd45" />
    {/* Canopy over terminal entrance */}
    <mesh position={[0, 5.8, 3]} castShadow>
      <boxGeometry args={[spans * 0.8, 0.2, 2]} />
      <meshStandardMaterial color="#2a3545" metalness={0.5} roughness={0.3} />
    </mesh>
  </group>;
}

function ControlTower({ position }: { position: [number, number, number] }) {
  const beacon = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (beacon.current) {
      const t = (clock.elapsedTime % 2) < 0.3;
      (beacon.current.material as THREE.MeshBasicMaterial).color.setHex(t ? 0xff3300 : 0x330000);
    }
  });
  return <group position={position}>
    {/* Tower shaft */}
    <mesh position={[0, 4, 0]} castShadow>
      <cylinderGeometry args={[0.6, 0.95, 8, 12]} />
      <meshStandardMaterial color="#1e2a35" roughness={0.5} metalness={0.3} />
    </mesh>
    {/* Cab */}
    <mesh position={[0, 8.4, 0]} castShadow>
      <cylinderGeometry args={[1.5, 1.1, 1.45, 12]} />
      <meshStandardMaterial color="#0d2040" metalness={0.4} roughness={0.2} emissive="#0a2040" emissiveIntensity={0.4} transparent opacity={0.9} />
    </mesh>
    {/* Cab rim */}
    <mesh position={[0, 8.48, 0]}>
      <cylinderGeometry args={[1.55, 1.55, 0.18, 12]} />
      <meshStandardMaterial color="#2d3a45" metalness={0.3} roughness={0.3} />
    </mesh>
    {/* Mast + beacon */}
    <mesh position={[0, 9.45, 0]}>
      <cylinderGeometry args={[0.05, 0.05, 1.2, 8]} />
      <meshStandardMaterial color="#aaaaaa" metalness={0.6} />
    </mesh>
    <mesh ref={beacon} position={[0, 9.8, 0]}>
      <sphereGeometry args={[0.12, 8, 8]} />
      <meshBasicMaterial color="#ff3300" />
    </mesh>
    <pointLight position={[0, 9.8, 0]} intensity={1.5} distance={12} color="#ff3300" />
    {/* Cab interior glow */}
    <pointLight position={[0, 8.4, 0]} intensity={0.5} distance={6} color="#80c0ff" />
  </group>;
}

function Hangar({ position, size = [11, 5, 8] }: { position: [number, number, number]; size?: [number, number, number] }) {
  return <group position={position}>
    <mesh position={[0, size[1] / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#1a2230" roughness={0.75} metalness={0.2} />
    </mesh>
    {/* Roof ridge */}
    <mesh position={[0, size[1] + 0.12, 0]} castShadow>
      <boxGeometry args={[size[0] + 0.5, 0.25, size[2] + 0.5]} />
      <meshStandardMaterial color="#2a3545" metalness={0.2} roughness={0.5} />
    </mesh>
    {/* Hangar door */}
    <mesh position={[0, size[1] * 0.38, -size[2] / 2 - 0.015]}>
      <planeGeometry args={[size[0] * 0.62, size[1] * 0.68]} />
      <meshStandardMaterial color="#1a2535" roughness={0.5} metalness={0.3} emissive="#0a1525" emissiveIntensity={0.3} />
    </mesh>
    {/* Door frame */}
    {[-1, 1].map((side) => <mesh key={side} position={[side * size[0] * 0.38, size[1] * 0.38, -size[2] / 2 - 0.04]}>
      <boxGeometry args={[0.11, size[1] * 0.75, 0.12]} />
      <meshStandardMaterial color="#c0ccd5" />
    </mesh>)}
    <pointLight position={[0, 1, -size[2] / 2 + 1]} intensity={0.4} distance={8} color="#ffe0a0" />
  </group>;
}

const airlineLogoFiles: Record<string, string> = { ai: 'air-india.svg', '6e': 'indigo.svg', sg: 'spicejet.svg', uk: 'vistara.svg', ix: 'air-india-express.svg', qp: 'akasa-air.svg', qa: 'qatar-airways.svg', ek: 'emirates.svg', ba: 'british-airways.svg' };

const aircraftModelPath = (type: string) => {
  const normalized = type.toLowerCase();
  if (normalized.includes('a380')) return '/models/A380.glb';
  if (normalized.includes('737')) return '/models/B737.glb';
  if (normalized.includes('777') || normalized.includes('787')) return '/models/B787.glb';
  return '/models/A320.glb';
};

function AircraftModel({ type }: { type: string }) {
  const path = aircraftModelPath(type);
  const { scene } = useGLTF(path);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    let bounds = new THREE.Box3().setFromObject(clone);
    let size = bounds.getSize(new THREE.Vector3());
    clone.rotation.y = size.x > size.z ? Math.PI / 2 : 0;
    clone.updateMatrixWorld(true);
    bounds = new THREE.Box3().setFromObject(clone);
    size = bounds.getSize(new THREE.Vector3());
    const normalizedType = type.toLowerCase();
    const targetLength = normalizedType.includes('a380') || normalizedType.includes('777') ? 7 : 5.5;
    const scale = targetLength / Math.max(size.x, size.z);
    const center = bounds.getCenter(new THREE.Vector3());
    clone.scale.multiplyScalar(scale);
    clone.position.set(-center.x * scale, -bounds.min.y * scale + 0.08, -center.z * scale);
    clone.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, type]);
  return <primitive object={model} />;
}

function FlightPath({ points, color }: { points: [number, number, number][]; color: string }) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    return new THREE.TubeGeometry(curve, Math.max(32, points.length * 12), 0.11, 7, false);
  }, [points]);
  return <mesh geometry={geometry}><meshBasicMaterial color={color} transparent opacity={0.86} /></mesh>;
}

function Aircraft({ aircraft, selected, onClick, route, trafficSlot }: {
  aircraft: AircraftData; selected: boolean; onClick: () => void; route: [number, number, number][]; trafficSlot: number;
}) {
  const group = useRef<THREE.Group>(null);
  const routeCurve = useMemo(() => new THREE.CatmullRomCurve3(route.map((point) => new THREE.Vector3(...point)), false, 'centripetal'), [route]);
  useFrame(({ clock }) => {
    const object = group.current;
    if (!object) return;
    const moving = ['taxiing', 'airborne', 'approaching', 'en-route', 'departed'].includes(aircraft.status);
    if (!moving || route.length < 2) return;
    const duration = aircraft.status === 'taxiing' ? 48 : aircraft.status === 'approaching' ? 40 : 48;
    const startDelay = trafficSlot * 8;
    // A one-way schedule keeps aircraft separated and prevents the old loop from
    // teleporting every flight back onto the same runway path.
    const progress = THREE.MathUtils.clamp((clock.elapsedTime - startDelay) / duration, 0, 1);
    const pos = routeCurve.getPointAt(progress);
    const direction = routeCurve.getTangentAt(progress);
    object.position.copy(pos);
    if (direction.lengthSq() > 0.001) object.rotation.y = Math.atan2(direction.x, direction.z);
    object.rotation.x = aircraft.movementType === 'arrival' && pos.y > 0.7 ? -0.035
      : aircraft.movementType === 'departure' && pos.y > 1.2 ? 0.06 : 0;
  });
  return <group ref={group} position={aircraft.position} rotation={[0, aircraft.heading * Math.PI / 180, 0]}
    onClick={(event) => { event.stopPropagation(); onClick(); }}>
    <AircraftModel type={aircraft.aircraftType} />
    <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[selected ? 3.4 : 3.05, selected ? 3.56 : 3.15, 40]} />
      <meshBasicMaterial color={selected ? '#00e5ff' : '#6e9ab0'} transparent opacity={selected ? 0.95 : 0.4} side={THREE.DoubleSide} />
    </mesh>
    {selected && <Html position={[0, 3.1, 0]} center distanceFactor={13} occlude><div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', border: '1px solid #5ce4d2', borderRadius: 10, color: '#f4fbff', background: 'rgba(8, 20, 38, .94)', boxShadow: '0 4px 18px #0008', whiteSpace: 'nowrap', font: '600 12px Inter, sans-serif' }}>{airlineLogoFiles[aircraft.airlineId || ''] && <img src={'/airline-logos/' + airlineLogoFiles[aircraft.airlineId || '']} alt={aircraft.airline + ' logo'} style={{ width: 30, height: 26, padding: 2, borderRadius: 5, background: '#fff', objectFit: 'contain' }} />}<span>{aircraft.label}<small style={{ display: 'block', color: '#8eeadd', fontSize: 9, textTransform: 'uppercase' }}>{aircraft.status.replace('-', ' ')}</small></span></div></Html>}
    <mesh position={[-3.15, 0.16, 0]}><sphereGeometry args={[0.075, 8, 8]} /><meshBasicMaterial color="#fa4242" /></mesh>
    <mesh position={[3.15, 0.16, 0]}><sphereGeometry args={[0.075, 8, 8]} /><meshBasicMaterial color="#48fa98" /></mesh>
    <mesh position={[0, 0.3, -2.7]}><sphereGeometry args={[0.06, 8, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
  </group>;
}

for (const modelPath of ['/models/A320.glb', '/models/A380.glb', '/models/B737.glb', '/models/B787.glb']) useGLTF.preload(modelPath);

function Trees({ position, count = 5 }: { position: [number, number, number]; count?: number }) {
  return <group position={position}>{Array.from({ length: count }, (_, i) => {
    const x = (i % 3) * 2.3;
    const z = Math.floor(i / 3) * 2.4;
    return <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 0.65, 0]} castShadow><cylinderGeometry args={[0.12, 0.2, 1.3, 6]} /><meshStandardMaterial color="#4a3a28" /></mesh>
      <mesh position={[0, 1.55, 0]} castShadow><dodecahedronGeometry args={[0.85, 1]} /><meshStandardMaterial color={i % 2 ? '#2a4a28' : '#324832'} roughness={0.9} /></mesh>
    </group>;
  })}</group>;
}

function GroundVehicle({ position, color = '#e53030' }: { position: [number, number, number]; color?: string }) {
  return <group position={position}>
    <mesh position={[0, 0.2, 0]} castShadow>
      <boxGeometry args={[0.8, 0.4, 1.4]} />
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.3} />
    </mesh>
    <mesh position={[0, 0.5, 0.1]}>
      <boxGeometry args={[0.65, 0.3, 0.6]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
    {[-0.35, 0.35].map((x) => [-0.5, 0.5].map((z) => (
      <mesh key={`${x}-${z}`} position={[x, 0.1, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.12, 0.12, 0.1, 10]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
    )))}
  </group>;
}

// ─────────────────────────── MAIN SCENE ───────────────────────────
const AirportScene: React.FC<AirportSceneProps> = ({
  airport, selectedFlightId, onSelectFlight, selectedRunwayId, onSelectRunway,
  layerVisibility, aircraftData = [], nightMode = false,
}) => {
  const centerX = 0;
  const runwayDefs = useMemo(() => airport.runways.map((runway, index) => ({
    runway, x: runwayX(index, airport.runways.length),
  })), [airport.runways]);
  const standAssignments = useMemo(() => {
    const assignments = new Map<string, number>();
    const occupied = new Set<number>();
    aircraftData.forEach((ac, index) => {
      const preferredX = gateStand(ac.gate, index)[0];
      let slot = Math.round((preferredX + 42) / 7.6);
      for (let attempt = 0; attempt < 12 && occupied.has(slot); attempt += 1) slot = (slot + 1) % 12;
      occupied.add(slot);
      assignments.set(ac.flightId, slot);
    });
    return assignments;
  }, [aircraftData]);

  const selectedAircraft = aircraftData.find((ac) => ac.flightId === selectedFlightId);

  const routeFor = (ac: AircraftData, index: number, trafficSlot: number): [number, number, number][] => {
    const runway = runwayDefs.find((entry) => entry.runway.id === ac.runwayId) ?? runwayDefs[Math.min(1, runwayDefs.length - 1)] ?? runwayDefs[0];
    const runwayCenter = runway?.x ?? 0;
    const runwayLengthUnits = runway ? runwayLength(runway.runway) : 36;
    const [gateX, gateZ] = gateStand(ac.gate, index, standAssignments.get(ac.flightId));
    const gatePoint: [number, number, number] = [gateX, 0.3, gateZ];
    const taxiLane = trafficSlot % 2 === 0 ? -0.45 : 0.45;
    const taxiX = runwayCenter + 5.3 + taxiLane;
    const thresholdZ = -runwayLengthUnits / 2 + 4;
    const taxiToRunway: [number, number, number][] = [
      gatePoint,
      [gateX, 0.3, 13],
      [taxiX, 0.3, 13],
      [taxiX, 0.3, thresholdZ],
      [runwayCenter + 1.1, 0.3, thresholdZ],
      [runwayCenter, 0.3, thresholdZ],
    ];

    if (ac.movementType === 'arrival') {
      const taxiToGate: [number, number, number][] = [
        [runwayCenter, 0.3, thresholdZ],
        [runwayCenter + 1.1, 0.3, thresholdZ],
        [taxiX, 0.3, thresholdZ],
        [taxiX, 0.3, 13],
        [gateX, 0.3, 13],
        gatePoint,
      ];
      if (ac.status === 'taxiing') return taxiToGate;
      const approachLane = (trafficSlot % 3 - 1) * 4;
      const approachHeight = 7 + (trafficSlot % 3) * 2.5;
      return [
        [runwayCenter + approachLane, approachHeight, -runwayLengthUnits / 2 - 38],
        [runwayCenter + approachLane * 0.45, 3.2 + (trafficSlot % 2) * 0.8, -runwayLengthUnits / 2 - 8],
        ...taxiToGate,
      ];
    }

    if (ac.status === 'taxiing') return taxiToRunway;
    const takeoffLane = trafficSlot % 2 === 0 ? -1.2 : 1.2;
    return [
      ...taxiToRunway,
      [runwayCenter, 0.3, 0],
      [runwayCenter, 0.3, runwayLengthUnits / 2 - 3],
      [runwayCenter + takeoffLane, 3.2, runwayLengthUnits / 2 + 14],
      [runwayCenter + takeoffLane * 1.6, 9 + (trafficSlot % 3) * 2, runwayLengthUnits / 2 + 39],
    ];
  };

  const selectedIndex = selectedAircraft ? aircraftData.findIndex((ac) => ac.flightId === selectedFlightId) : -1;
  const isMoving = (status: string) => ['taxiing', 'airborne', 'approaching', 'en-route', 'departed'].includes(status);
  const selectedTrafficSlot = selectedIndex >= 0 ? aircraftData.slice(0, selectedIndex).filter((ac) => isMoving(ac.status)).length : 0;
  const selectedRoute = selectedAircraft ? routeFor(selectedAircraft, selectedIndex, selectedTrafficSlot) : null;

  const lightPositions = useMemo(() =>
    runwayDefs.flatMap(({ runway, x }) =>
      Array.from({ length: Math.floor(runwayLength(runway) / 13) }, (_, i) =>
        [x, 0.08, -runwayLength(runway) / 2 + i * 13] as [number, number, number]
      )
    ), [runwayDefs]);

  // Sky color – deep dark blue for night/dusk look (NOT light blue)
  const skyColor = nightMode ? '#010812' : '#b9d7eb';
  const fogColor = nightMode ? '#010812' : '#b9d7eb';
  const ambientIntensity = nightMode ? 0.12 : 0.62;
  const sunIntensity = nightMode ? 0.0 : 2.0;

  return <>
    {/* ── Scene atmosphere ── */}
    <color attach="background" args={[skyColor]} />
    <fog attach="fog" args={[fogColor, 130, 290]} />

    {/* ── Lighting ── */}
    <ambientLight intensity={ambientIntensity} color="#c8d8f0" />
    <hemisphereLight args={['#1a3a6e', '#1a2a0e', 0.6]} />
    {!nightMode && (
      <directionalLight
        position={[-65, 90, 45]} intensity={sunIntensity} color="#fff0d0"
        castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-90} shadow-camera-right={90}
        shadow-camera-top={100} shadow-camera-bottom={-100}
        shadow-camera-far={260} shadow-bias={-0.0002}
      />
    )}
    {/* Fill light from opposite side */}
    <directionalLight position={[45, 38, -60]} intensity={nightMode ? 0.05 : 0.3} color="#6090d0" />

    {/* Atmospheric lights for night mode */}
    {nightMode && <>
      <pointLight position={[0, 20, 25]} intensity={1.0} distance={80} color="#2a4080" />
      <pointLight position={[-30, 15, 0]} intensity={0.5} distance={60} color="#1a3060" />
    </>}

    {/* ── Ground plane ── */}
    {/* Grass perimeter */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 0]} receiveShadow>
      <planeGeometry args={[280, 240]} />
      <meshStandardMaterial color={nightMode ? '#0a1208' : '#526d3b'} roughness={1} />
    </mesh>
    {/* Airport boundary fill */}
    <mesh position={[0, -0.22, 0]}>
      <boxGeometry args={[185, 0.42, 155]} />
      <meshStandardMaterial color={nightMode ? '#0e150c' : '#65734a'} roughness={1} />
    </mesh>
    {/* Service road */}
    <mesh position={[0, 0.01, 59]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[170, 4]} />
      <meshStandardMaterial color="#161c1c" roughness={1} />
    </mesh>
    {Array.from({ length: 27 }, (_, i) => <GroundMark key={`rd-${i}`} position={[-81 + i * 6.2, 0.035, 59]} size={[2.6, 0.11]} color="#c0a840" />)}

    {/* ── Runways ── */}
    {layerVisibility.runways && runwayDefs.map(({ runway, x }) => (
      <Runway key={runway.id} runway={runway} x={x} selected={runway.id === selectedRunwayId}
        labels={layerVisibility.labels} onSelect={() => onSelectRunway?.(runway.id)} />
    ))}

    {/* ── Taxiways ── */}
    {layerVisibility.taxiways && <>
      {runwayDefs.map(({ runway, x }) => <React.Fragment key={runway.id}>
        <Taxiway from={[x + 5.3, -runwayLength(runway) / 2 + 2]} to={[x + 5.3, runwayLength(runway) / 2 - 2]} width={2.9} centerline />
        {[-1, 1].map((side) => <Taxiway key={side} from={[x + side * 2.4, side * 4]} to={[x + 5.3, side * 10]} width={2.1} centerline />)}
      </React.Fragment>)}
      <Taxiway from={[-45, 13]} to={[45, 13]} width={3.3} centerline />
      <Taxiway from={[-35, 21]} to={[35, 21]} width={3.1} centerline />
      {[-1, 1].map((side) => <Taxiway key={side} from={[side * 31, 14]} to={[side * 28, 26]} width={2.4} centerline />)}
    </>}

    {/* ── Apron ── */}
    {layerVisibility.taxiways && <>
      <mesh position={[0, -0.015, 25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[100, 22]} />
        <meshStandardMaterial color="#1c2224" roughness={0.95} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const ax = -42 + i * 7.6;
        return <React.Fragment key={`stand-${i}`}>
          <GroundMark position={[ax, 0.045, 23]} size={[0.1, 12]} color="#f0c030" />
          <GroundMark position={[ax, 0.045, 17]} size={[3.8, 0.1]} color="#f0c030" />
          <GroundMark position={[ax - 1.85, 0.045, 20]} size={[0.1, 6]} color="#f0c030" />
          <GroundMark position={[ax + 1.85, 0.045, 20]} size={[0.1, 6]} color="#f0c030" />
          {layerVisibility.labels && <Text position={[ax, 0.05, 16.3]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.55} color="#f5f5e8" anchorX="center" anchorY="middle">{`T${(i % Math.max(1, airport.terminals.length)) + 1}-${i + 1}`}</Text>}
        </React.Fragment>;
      })}
    </>}

    {/* ── Buildings ── */}
    {layerVisibility.terminals && <>
      <Terminal airport={airport} centerX={centerX} />
      <ControlTower position={[29, 0, 39]} />
      <Hangar position={[-43, 0, 39]} size={[12, 5, 9]} />
      <Hangar position={[48, 0, 40]} size={[13, 5.5, 10]} />
      <Hangar position={[-57, 0, -4]} size={[10, 4.5, 8]} />
      {/* Fire/rescue station */}
      <group position={[58, 0, 20]}>
        <mesh position={[0, 2, 0]} castShadow><boxGeometry args={[9, 4, 7]} /><meshStandardMaterial color="#1e2a35" /></mesh>
        <mesh position={[0, 4.2, 0]}><boxGeometry args={[9.4, 0.35, 7.4]} /><meshStandardMaterial color="#8a2a1a" /></mesh>
        <pointLight position={[0, 1, 0]} intensity={0.3} distance={10} color="#ff8030" />
      </group>
      {/* Trees */}
      <Trees position={[-64, 0, -50]} count={9} /><Trees position={[57, 0, -52]} count={9} /><Trees position={[-66, 0, 42]} count={7} />
      {/* Ground vehicles */}
      <GroundVehicle position={[-12, 0.1, 25]} color="#f5b800" />
      <GroundVehicle position={[8, 0.1, 22]} color="#e53030" />
      <GroundVehicle position={[20, 0.1, 27]} color="#1a7a1a" />
      <GroundVehicle position={[-28, 0.1, 24]} color="#1a4aaa" />
      {/* Fuel depot */}
      <group position={[-70, 0, 15]}>
        {[0, 1].map((i) => <mesh key={i} position={[i * 5 - 2.5, 2.5, 0]} castShadow>
          <cylinderGeometry args={[2, 2, 5, 12]} />
          <meshStandardMaterial color="#2a3a4a" metalness={0.4} roughness={0.5} />
        </mesh>)}
      </group>
    </>}

    {/* ── Lighting infrastructure ── */}
    {layerVisibility.lighting && <>
      {/* Runway edge lighting points */}
      {lightPositions.map((position, i) => <mesh key={`rl-${i}`} position={position}>
        <sphereGeometry args={[0.095, 7, 6]} />
        <meshBasicMaterial color="#ffe8cc" />
      </mesh>)}
      {/* Taxiway edge lights (blue) */}
      {Array.from({ length: 25 }, (_, i) => <mesh key={`tl-${i}`} position={[-48 + i * 4, 0.16, 12]}>
        <sphereGeometry args={[0.1, 7, 6]} />
        <meshBasicMaterial color="#4080ff" />
      </mesh>)}
      {/* Apron mast lights */}
      {[-45, -28, -10, 10, 28, 45].map((x) => <group key={`mast-${x}`} position={[x, 0, 32]}>
        <mesh position={[0, 5, 0]}>
          <cylinderGeometry args={[0.07, 0.13, 10, 7]} />
          <meshStandardMaterial color="#6a7a7a" metalness={0.3} />
        </mesh>
        <mesh position={[0, 10, 0]}><boxGeometry args={[1.4, 0.16, 0.55]} /><meshBasicMaterial color="#fff8d0" /></mesh>
        <pointLight position={[0, 9.7, 0]} intensity={nightMode ? 1.2 : 0.3} distance={nightMode ? 30 : 22} color="#ffe090" />
      </group>)}
      {/* Approach lighting (ALS) */}
      {runwayDefs.filter(({ runway }) => runway.ilsAvailable).map(({ runway, x }) => <React.Fragment key={`als-${runway.id}`}>
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[x, 0.06, -runwayLength(runway) / 2 - 2.4 - i * 2.7]}>
          <sphereGeometry args={[0.09, 7, 6]} />
          <meshBasicMaterial color="#ffe8cc" />
        </mesh>)}
      </React.Fragment>)}
      {/* PAPI lights */}
      {runwayDefs.map(({ runway, x }) => <React.Fragment key={`papi-${runway.id}`}>
        {[0, 1, 2, 3].map((i) => <mesh key={i} position={[x + runwayWidth(runway) / 2 + 1.5 + i * 0.4, 0.1, -runwayLength(runway) / 2 + 3]}>
          <boxGeometry args={[0.3, 0.1, 0.2]} />
          <meshBasicMaterial color={i < 2 ? '#ff3030' : '#ffffff'} />
        </mesh>)}
      </React.Fragment>)}
    </>}

    {/* ── Selected flight path ── */}
    {layerVisibility.flightPaths && selectedRoute && selectedAircraft && (
      <FlightPath
        points={selectedRoute}
        color={selectedAircraft.status === 'taxiing' ? '#ffd447' : selectedAircraft.movementType === 'arrival' ? '#35ed91' : '#28d9ff'}
      />
    )}

    {/* ── Aircraft ── */}
    {layerVisibility.aircraft && aircraftData.map((ac, index) => {
      const trafficSlot = aircraftData.slice(0, index).filter((item) => isMoving(item.status)).length;
      const route = routeFor(ac, index, trafficSlot);
      const [gateX, gateZ] = gateStand(ac.gate, index, standAssignments.get(ac.flightId));
      const atGate: [number, number, number] = [gateX, 0.25, gateZ];
      const initial: [number, number, number] = isMoving(ac.status) ? route[0] : atGate;
      return <Aircraft key={ac.flightId} aircraft={{ ...ac, position: initial }} route={route} trafficSlot={trafficSlot}
        selected={ac.flightId === selectedFlightId} onClick={() => onSelectFlight?.(ac.flightId)} />;
    })}
  </>;
};

export default AirportScene;

