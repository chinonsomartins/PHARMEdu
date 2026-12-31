import { useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import {
  CanvasTexture,
  PerspectiveCamera,
  SRGBColorSpace,
  type Group,
  type Mesh,
} from "three";

type Vec = [number, number, number];

function Box({ at, size, color }: { at: Vec; size: Vec; color: string }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

// Keeps the whole counter in view on narrow phone screens
function ResponsiveCamera() {
  const { camera, size } = useThree();
  useFrame(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const fov = size.width < size.height ? 66 : 45;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(0, 1.45, 0);
  });
  return null;
}

const packColors = ["#0755bd", "#d9434e", "#1f9d6b", "#f2a93b", "#59b5f3", "#7b5cc4"];

function Pack({ at, color, w = 0.22, h = 0.34 }: { at: Vec; color: string; w?: number; h?: number }) {
  return (
    <group position={at}>
      <Box at={[0, h / 2, 0]} size={[w, h, 0.16]} color="#ffffff" />
      <Box at={[0, h * 0.72, 0.083]} size={[w, h * 0.26, 0.005]} color={color} />
      <Box at={[0, h * 0.34, 0.083]} size={[w * 0.7, 0.025, 0.005]} color="#071f68" />
    </group>
  );
}

function Bottle({ at, color }: { at: Vec; color: string }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.26, 20]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.088, 0.088, 0.11, 20]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.08, 16]} />
        <meshStandardMaterial color="#071f68" />
      </mesh>
    </group>
  );
}

function Shelves() {
  return (
    <group position={[0, 0, -2.85]}>
      {[-2.5, 2.5].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box at={[0, 1.55, -0.24]} size={[2.6, 2.7, 0.06]} color="#0755bd" />
          {[0.35, 1.05, 1.75, 2.45].map((y, row) => (
            <group key={y}>
              <Box at={[0, y, 0]} size={[2.5, 0.07, 0.45]} color="#ffffff" />
              {Array.from({ length: 8 }, (_, i) => {
                const at: Vec = [-1.05 + i * 0.3, y + 0.035, 0.02];
                const color = packColors[(i + row * 2) % packColors.length];
                return (i + row) % 3 === 0 ? (
                  <Bottle key={i} at={at} color={color} />
                ) : (
                  <Pack key={i} at={at} color={color} h={0.28 + (i % 3) * 0.06} />
                );
              })}
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

function Sign() {
  const [texture] = useState(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 144;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#071f68";
    ctx.fillRect(0, 0, 768, 144);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 84px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PHARMACY", 384, 76);
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  });
  return (
    <mesh position={[0, 3.5, -3.05]}>
      <planeGeometry args={[2.2, 0.41]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

function CounterItems() {
  return (
    <group position={[0, 1.05, 0.25]}>
      {/* Computer */}
      <Box at={[-1.45, 0.3, 0]} size={[0.62, 0.4, 0.05]} color="#071f68" />
      <Box at={[-1.45, 0.3, 0.03]} size={[0.54, 0.32, 0.01]} color="#9fd3fb" />
      <Box at={[-1.45, 0.05, 0]} size={[0.1, 0.12, 0.08]} color="#071f68" />
      {/* Mortar and pestle */}
      <mesh position={[-0.82, 0.1, 0.1]}>
        <cylinderGeometry args={[0.15, 0.09, 0.2, 24]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.76, 0.24, 0.1]} rotation={[0, 0, -0.7]}>
        <capsuleGeometry args={[0.028, 0.22, 4, 10]} />
        <meshStandardMaterial color="#0755bd" />
      </mesh>
      {/* Medicines */}
      <Bottle at={[0.8, 0, 0.1]} color="#f2a93b" />
      <Bottle at={[1.02, 0, -0.05]} color="#1f9d6b" />
      <Pack at={[1.35, 0, 0]} color="#d9434e" w={0.3} h={0.22} />
      <Pack at={[1.7, 0, 0.05]} color="#0755bd" w={0.24} h={0.3} />
    </group>
  );
}

type PatientProps = {
  speech: string;
  talking: boolean;
  onArrive: () => void;
};

function Patient({ speech, talking, onArrive }: PatientProps) {
  const body = useRef<Group>(null);
  const mouth = useRef<Mesh>(null);
  const [arrived, setArrived] = useState(false);

  useFrame(({ clock }, delta) => {
    const group = body.current;
    if (!group) return;
    const t = clock.elapsedTime;

    if (!arrived) {
      group.position.x = Math.max(0, group.position.x - delta * 1.4);
      group.position.y = Math.abs(Math.sin(t * 7)) * 0.07;
      if (group.position.x === 0) {
        setArrived(true);
        onArrive();
      }
    } else {
      group.position.y = Math.sin(t * 1.5) * 0.012;
    }

    if (mouth.current) {
      mouth.current.scale.y = talking ? 1 + Math.abs(Math.sin(t * 12)) * 3 : 1;
    }
  });

  return (
    <group ref={body} position={[4.5, 0, -0.9]}>
      <mesh position={[0, 1.05, 0]}>
        <capsuleGeometry args={[0.36, 0.8, 8, 24]} />
        <meshStandardMaterial color="#1762c8" />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <sphereGeometry args={[0.31, 32, 32]} />
        <meshStandardMaterial color="#8d5a3b" />
      </mesh>
      <mesh position={[0, 2.07, -0.05]}>
        <sphereGeometry args={[0.34, 32, 32, 0, Math.PI * 2, 0, 1.25]} />
        <meshStandardMaterial color="#1b2233" />
      </mesh>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 2.01, 0.295]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshStandardMaterial color="#10131c" />
        </mesh>
      ))}
      <mesh ref={mouth} position={[0, 1.85, 0.29]}>
        <boxGeometry args={[0.12, 0.022, 0.03]} />
        <meshStandardMaterial color="#5a2a24" />
      </mesh>
      {arrived && speech && (
        <Html position={[0, 2.72, 0]} center zIndexRange={[5, 0]}>
          <div className="pharmacy-bubble" role="status">{speech}</div>
        </Html>
      )}
    </group>
  );
}

export default function PharmacyScene(props: PatientProps) {
  return (
    <Canvas flat camera={{ position: [0, 2.3, 4.6], fov: 45 }} dpr={[1, 1.5]}>
      <color attach="background" args={["#59b5f3"]} />
      <ambientLight intensity={2.1} />
      <directionalLight position={[3, 5, 4]} intensity={1} />
      <ResponsiveCamera />

      <Box at={[0, -0.05, 0]} size={[12, 0.1, 8]} color="#e8f4ff" />
      {Array.from({ length: 11 }, (_, i) => (
        <Box key={i} at={[-5 + i, 0.005, 0]} size={[0.02, 0.005, 8]} color="#9fc9ea" />
      ))}
      <Box at={[0, 2, -3.2]} size={[12, 4.2, 0.1]} color="#cfe9fd" />
      <Box at={[0, 0.2, -3.12]} size={[12, 0.4, 0.05]} color="#0755bd" />
      <Sign />

      {/* Green pharmacy cross */}
      <Box at={[0, 2.62, -3.1]} size={[0.62, 0.2, 0.08]} color="#1f9d6b" />
      <Box at={[0, 2.62, -3.1]} size={[0.2, 0.62, 0.08]} color="#1f9d6b" />

      <Shelves />
      <Patient {...props} />

      {/* Counter */}
      <Box at={[0, 0.48, 0.25]} size={[3.8, 0.96, 0.7]} color="#ffffff" />
      <Box at={[0, 1, 0.25]} size={[4, 0.1, 0.82]} color="#0755bd" />
      <Box at={[0, 0.55, 0.61]} size={[3.8, 0.14, 0.02]} color="#59b5f3" />
      <CounterItems />
    </Canvas>
  );
}