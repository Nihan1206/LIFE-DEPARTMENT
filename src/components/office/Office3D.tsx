'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Html,
  OrbitControls,
  Environment,
  Stage,
  ContactShadows,
  RoundedBox,
  Text,
} from '@react-three/drei';
import * as THREE from 'three';
import { motion } from 'framer-motion';
import { CHARACTERS, CharacterId } from '../../data/characters';

// Office layout positions
const DESK_POSITIONS: Record<CharacterId | 'reception', [number, number, number]> = {
  'boss-bot': [0, 0, -8],
  sloth: [-6, 0, -2],
  penny: [6, 0, -2],
  brocc: [-6, 0, 4],
  'chef-chaos': [6, 0, 4],
  reception: [0, 0, 10],
};

const DESK_ROTATIONS: Record<CharacterId | 'reception', number> = {
  'boss-bot': Math.PI,
  sloth: Math.PI / 2,
  penny: -Math.PI / 2,
  brocc: 0,
  'chef-chaos': 0,
  reception: 0,
};

// Character component
interface CharacterProps {
  characterId: CharacterId;
  position: [number, number, number];
  rotation: number;
  onClick: () => void;
  isActive: boolean;
}

const Character: React.FC<CharacterProps> = ({
  characterId,
  position,
  rotation,
  onClick,
  isActive,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const character = CHARACTERS[characterId];

  useFrame((state, delta) => {
    if (groupRef.current) {
      // Gentle floating animation
      groupRef.current.position.y = Math.sin(state.clock.getElapsedTime() * 1.5 + position[0]) * 0.15;
      // Subtle rotation
      if (hovered || isActive) {
        groupRef.current.rotation.y = rotation + Math.sin(state.clock.getElapsedTime() * 2) * 0.05;
      } else {
        groupRef.current.rotation.y = rotation;
      }
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={[0, rotation, 0]}>
      {/* Character Body */}
      <mesh
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        cursor="pointer"
      >
        {/* Body */}
        <RoundedBox
          args={[1.2, 1.8, 0.8, 0.15, 8]}
          position={[0, 0.9, 0]}
          color={character.color}
        >
          <meshStandardMaterial
            color={character.color}
            roughness={0.3}
            metalness={0.1}
          />
        </RoundedBox>

        {/* Head */}
        <RoundedBox
          args={[1, 1, 1, 0.2, 8]}
          position={[0, 2.1, 0]}
          color={character.color}
        >
          <meshStandardMaterial
            color={character.color}
            roughness={0.3}
            metalness={0.1}
          />
        </RoundedBox>

        {/* Eyes */}
        <group position={[-0.25, 2.25, 0.55]}>
          <mesh>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshStandardMaterial color="#1a1a2e" />
          </mesh>
        </group>
        <group position={[0.25, 2.25, 0.55]}>
          <mesh>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshStandardMaterial color="#1a1a2e" />
          </mesh>
        </group>

        {/* Character identifier badge */}
        <Html
          position={[0, 3.2, 0]}
          transform
          sprite
          distanceFactor={5}
          occlude={false}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-lg ${
              isActive ? 'scale-110' : ''
            }`}
            style={{
              backgroundColor: character.color,
              boxShadow: `0 4px 20px ${character.color}80`,
            }}
          >
            {character.name}
          </motion.div>
        </Html>

        {/* Active indicator */}
        {isActive && (
          <Html position={[0, 3.8, 0]} transform sprite distanceFactor={5} occlude={false}>
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: character.color, boxShadow: `0 0 10px ${character.color}` }}
            />
          </Html>
        )}
      </mesh>

      {/* Speech bubble on hover */}
      {hovered && (
        <Html position={[0, 4.2, 0]} transform sprite distanceFactor={5} occlude={false}>
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: -10 }}
            className="speech-bubble max-w-xs text-center px-3 py-2 text-sm"
            style={{
              background: 'white',
              boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
              border: '1px solid #e5e7eb',
            }}
          >
            {character.catchphrases[0]}
          </motion.div>
        </Html>
      )}

      {/* Department label */}
      <Html position={[0, -1.5, 0]} transform sprite distanceFactor={8} occlude={false}>
        <div className="px-2 py-1 rounded text-xs font-medium text-white/90 backdrop-blur-sm" style={{ backgroundColor: `${character.color}CC` }}>
          {character.role}
        </div>
      </Html>
    </group>
  );
};

// Desk component
const Desk: React.FC<{
  position: [number, number, number];
  rotation: number;
  color: string;
  characterId: CharacterId;
}> = ({ position, rotation, color, characterId }) => {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* Desk surface */}
      <RoundedBox
        args={[3, 0.3, 1.8, 0.05, 4]}
        position={[0, 0.85, 0]}
        color={color}
      >
        <meshStandardMaterial
          color={color}
          roughness={0.4}
          metalness={0.05}
        />
      </RoundedBox>

      {/* Desk legs */}
      <RoundedBox args={[0.15, 1.4, 0.15, 0.02, 4]} position={[-1.3, 0.15, -0.7]} color="#374151" />
      <RoundedBox args={[0.15, 1.4, 0.15, 0.02, 4]} position={[1.3, 0.15, -0.7]} color="#374151" />
      <RoundedBox args={[0.15, 1.4, 0.15, 0.02, 4]} position={[-1.3, 0.15, 0.7]} color="#374151" />
      <RoundedBox args={[0.15, 1.4, 0.15, 0.02, 4]} position={[1.3, 0.15, 0.7]} color="#374151" />

      {/* Computer monitor */}
      <RoundedBox
        args={[1.2, 0.9, 0.1, 0.02, 4]}
        position={[0, 1.65, -0.6]}
        color="#1f2937"
      >
        <meshStandardMaterial color="#1f2937" roughness={0.2} metalness={0.1} />
      </RoundedBox>

      {/* Monitor stand */}
      <RoundedBox args={[0.3, 0.3, 0.3, 0.02, 4]} position={[0, 1.2, -0.6]} color="#374151" />

      {/* Keyboard */}
      <RoundedBox args={[1, 0.05, 0.4, 0.01, 4]} position={[0, 0.9, 0.4]} color="#374151" />

      {/* Coffee mug */}
      <RoundedBox args={[0.25, 0.3, 0.25, 0.03, 4]} position={[1.1, 1.05, 0.3]} color="#ef4444" />
      <mesh position={[1.2, 1.05, 0.3]}>
        <torusGeometry args={[0.04, 0.08, 8, 16]} />
        <meshStandardMaterial color="#ef4444" />
      </mesh>

      {/* Plant */}
      <group position={[-1.1, 1.05, -0.5]}>
        <RoundedBox args={[0.3, 0.3, 0.3, 0.02, 4]} position={[0, -0.15, 0]} color="#78716c" />
        <RoundedBox args={[0.4, 0.5, 0.4, 0.05, 4]} position={[0, 0.2, 0]} color="#22c55e" />
        <RoundedBox args={[0.35, 0.4, 0.35, 0.05, 4]} position={[0, 0.5, 0]} color="#16a34a" />
      </group>

      {/* Notebook */}
      <RoundedBox args={[0.6, 0.05, 0.8, 0.01, 4]} position={[-0.8, 0.9, -0.2]} color="#fef3c7" />
      <RoundedBox args={[0.55, 0.02, 0.75, 0.01, 4]} position={[-0.8, 0.92, -0.2]} color="#fde68a" />
    </group>
  );
};

// Floor
const Floor: React.FC = () => {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry args={[50, 50, 50, 50]} />
      <meshStandardMaterial
        color="#f8fafc"
        roughness={0.9}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

// Walls
const Walls: React.FC = () => {
  return (
    <group>
      {/* Back wall */}
      <mesh position={[0, 3, -15]} receiveShadow>
        <boxGeometry args={[40, 20, 0.5]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.9} />
      </mesh>

      {/* Left wall */}
      <mesh position={[-20, 3, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[30, 20, 0.5]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.9} />
      </mesh>

      {/* Right wall */}
      <mesh position={[20, 3, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[30, 20, 0.5]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.9} />
      </mesh>

      {/* Front wall (glass) */}
      <mesh position={[0, 3, 15]} receiveShadow>
        <boxGeometry args={[40, 20, 0.2]} />
        <meshStandardMaterial
          color="#e0e7ff"
          roughness={0.1}
          metalness={0.3}
          transparent
          opacity={0.15}
          transmission={0.9}
          thickness={0.5}
        />
      </mesh>
    </group>
  );
};

// Ceiling lights
const CeilingLights: React.FC = () => {
  const positions = [
    [-8, 9.5, -8], [0, 9.5, -8], [8, 9.5, -8],
    [-8, 9.5, 0], [0, 9.5, 0], [8, 9.5, 0],
    [-8, 9.5, 8], [0, 9.5, 8], [8, 9.5, 8],
  ];

  return (
    <group>
      {positions.map((pos, i) => (
        <group key={i} position={pos}>
          <mesh>
            <cylinderGeometry args={[0.4, 0.4, 0.1, 16]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fef3c7" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, -0.1, 0]}>
            <circleGeometry args={[0.5, 16]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#fef3c7"
              emissiveIntensity={1}
              side={THREE.DoubleSide}
            />
          </mesh>
          <rectAreaLight
            position={[0, -0.2, 0]}
            color="#fef3c7"
            intensity={5}
            width={3}
            height={3}
          />
        </group>
      ))}
    </group>
  );
};

// Reception desk
const ReceptionDesk: React.FC = () => {
  return (
    <group position={[0, 0, 10]} rotation={[0, 0, 0]}>
      {/* Main desk */}
      <RoundedBox args={[4, 1.2, 1.5, 0.1, 8]} position={[0, 0.6, 0]} color="#8b5cf6">
        <meshStandardMaterial color="#8b5cf6" roughness={0.3} metalness={0.1} />
      </RoundedBox>

      {/* Counter top */}
      <RoundedBox args={[4.2, 0.2, 1.7, 0.05, 4]} position={[0, 1.3, 0]} color="#7c3aed">
        <meshStandardMaterial color="#7c3aed" roughness={0.2} metalness={0.15} />
      </RoundedBox>

      {/* Logo */}
      <Html position={[0, 2, -0.9]} transform sprite distanceFactor={5} occlude={false}>
        <div className="text-center">
          <div className="text-2xl font-bold gradient-text">LIFE DEPARTMENT</div>
          <div className="text-xs text-purple-200 mt-1">Your life is a mess. We have a department for that.</div>
        </div>
      </Html>

      {/* Welcome sign */}
      <Html position={[0, 1.8, 1]} transform sprite distanceFactor={5} occlude={false}>
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="px-4 py-2 rounded-xl text-sm font-medium text-white text-center"
          style={{ backgroundColor: 'rgba(139, 92, 246, 0.9)', boxShadow: '0 4px 20px rgba(139, 92, 246, 0.4)' }}
        >
          Welcome to your Virtual Office
        </motion.div>
      </Html>
    </group>
  );
};

// Meeting room
const MeetingRoom: React.FC = () => {
  return (
    <group position={[0, 0, -12]}>
      {/* Table */}
      <RoundedBox args={[4, 0.15, 3, 0.1, 8]} position={[0, 0.75, 0]} color="#374151">
        <meshStandardMaterial color="#374151" roughness={0.4} metalness={0.05} />
      </RoundedBox>

      {/* Table legs */}
      <RoundedBox args={[0.2, 1.3, 0.2, 0.02, 4]} position={[-1.8, 0.1, -1.3]} color="#374151" />
      <RoundedBox args={[0.2, 1.3, 0.2, 0.02, 4]} position={[1.8, 0.1, -1.3]} color="#374151" />
      <RoundedBox args={[0.2, 1.3, 0.2, 0.02, 4]} position={[-1.8, 0.1, 1.3]} color="#374151" />
      <RoundedBox args={[0.2, 1.3, 0.2, 0.02, 4]} position={[1.8, 0.1, 1.3]} color="#374151" />

      {/* Chairs */}
      {[-1.5, 0, 1.5].map((z, i) => (
        <group key={i} position={[-2.5, 0, z]}>
          <RoundedBox args={[0.6, 0.1, 0.6, 0.02, 4]} position={[0, 0.45, 0]} color="#4b5563" />
          <RoundedBox args={[0.5, 0.8, 0.05, 0.02, 4]} position={[0, 0.85, -0.25]} color="#4b5563" />
          <RoundedBox args={[0.08, 0.4, 0.08, 0.01, 4]} position={[-0.25, 0.2, 0.25]} color="#4b5563" />
          <RoundedBox args={[0.08, 0.4, 0.08, 0.01, 4]} position={[0.25, 0.2, 0.25]} color="#4b5563" />
        </group>
      ))}
      {[ -1.5, 0, 1.5 ].map((z, i) => (
        <group key={i + 3} position={[2.5, 0, z]} rotation={[0, Math.PI, 0]}>
          <RoundedBox args={[0.6, 0.1, 0.6, 0.02, 4]} position={[0, 0.45, 0]} color="#4b5563" />
          <RoundedBox args={[0.5, 0.8, 0.05, 0.02, 4]} position={[0, 0.85, -0.25]} color="#4b5563" />
          <RoundedBox args={[0.08, 0.4, 0.08, 0.01, 4]} position={[-0.25, 0.2, 0.25]} color="#4b5563" />
          <RoundedBox args={[0.08, 0.4, 0.08, 0.01, 4]} position={[0.25, 0.2, 0.25]} color="#4b5563" />
        </group>
      ))}

      {/* Screen */}
      <mesh position={[0, 2.5, -1.6]} rotation={[0, Math.PI, 0]}>
        <boxGeometry args={[3.5, 2, 0.05]} />
        <meshStandardMaterial color="#1e293b" roughness={0.1} metalness={0.2} />
      </mesh>

      {/* Meeting label */}
      <Html position={[0, 3.5, 0]} transform sprite distanceFactor={5} occlude={false}>
        <div className="px-3 py-1 rounded-full text-xs font-bold text-white text-center" style={{ backgroundColor: 'rgba(139, 92, 246, 0.9)' }}>
          DEPARTMENT MEETING ROOM
        </div>
      </Html>
    </group>
  );
};

// Decorative elements
const Decorations: React.FC = () => {
  return (
    <group>
      {/* Potted plants around office */}
      {[
        [-15, 0, -12], [15, 0, -12], [-15, 0, 12], [15, 0, 12],
        [-18, 0, -5], [18, 0, -5], [-18, 0, 5], [18, 0, 5],
      ].map((pos, i) => (
        <group key={i} position={pos}>
          <RoundedBox args={[0.6, 0.6, 0.6, 0.05, 4]} position={[0, 0.3, 0]} color="#78716c" />
          <RoundedBox args={[0.8, 1, 0.8, 0.1, 4]} position={[0, 1, 0]} color="#22c55e" />
          <RoundedBox args={[0.7, 0.8, 0.7, 0.1, 4]} position={[0, 1.6, 0]} color="#16a34a" />
        </group>
      ))}

      {/* Bookshelves */}
      {[-12, 12].map((x, i) => (
        <group key={i} position={[x, 0, -10]}>
          <RoundedBox args={[2, 4, 0.5, 0.05, 4]} position={[0, 2, 0]} color="#374151" />
          {[-1.2, -0.4, 0.4, 1.2].map((y, j) => (
            <RoundedBox key={j} args={[1.8, 0.05, 0.4, 0.01, 4]} position={[0, y, 0.2]} color="#4b5563" />
          ))}
          {/* Books */}
          {[-1.2, -0.4, 0.4, 1.2].map((y, j) => (
            <group key={j + 4} position={[-0.6, y, 0.25]}>
              {[-0.3, 0, 0.3].map((z, k) => (
                <RoundedBox
                  key={k}
                  args={[0.3, 0.4, 0.05, 0.01, 4]}
                  position={[z * 0.8, 0, 0]}
                  color={['#ef4444', '#3b82f6', '#f97316', '#8b5cf6', '#22c55e'][Math.floor(Math.random() * 5)]}
                />
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Wall art */}
      <mesh position={[0, 3, -14.75]} rotation={[0, Math.PI, 0]}>
        <boxGeometry args={[3, 2, 0.1]} />
        <meshStandardMaterial color="#8b5cf6" roughness={0.3} metalness={0.1} />
      </mesh>
      <Html position={[0, 3, -14.7]} transform sprite distanceFactor={5} occlude={false}>
        <div className="text-center px-4 py-2">
          <div className="text-2xl font-bold text-white mb-1">LIFE DEPARTMENT</div>
          <div className="text-sm text-purple-100">Organized Chaos Since Today</div>
        </div>
      </Html>
    </group>
  );
};

// Main Office Scene
const OfficeScene: React.FC<{
  activeCharacter: CharacterId | null;
  onCharacterClick: (id: CharacterId) => void;
}> = ({ activeCharacter, onCharacterClick }) => {
  return (
    <group>
      <Floor />
      <Walls />
      <CeilingLights />
      <ReceptionDesk />
      <MeetingRoom />
      <Decorations />

      {/* Character desks and characters */}
      {Object.entries(DESK_POSITIONS).map(([id, position]) => {
        const characterId = id as CharacterId | 'reception';
        if (characterId === 'reception') return null;

        const rotation = DESK_ROTATIONS[characterId];
        const character = CHARACTERS[characterId];

        return (
          <group key={characterId}>
            <Desk
              position={position}
              rotation={rotation}
              color={character.color}
              characterId={characterId}
            />
            <Character
              characterId={characterId}
              position={[position[0], 0, position[2] - 2.5]}
              rotation={rotation}
              onClick={() => onCharacterClick(characterId)}
              isActive={activeCharacter === characterId}
            />
          </group>
        );
      })}

      {/* Contact shadows for characters */}
      {Object.entries(DESK_POSITIONS).map(([id, position]) => {
        const characterId = id as CharacterId | 'reception';
        if (characterId === 'reception') return null;
        return (
          <ContactShadows
            key={characterId}
            position={[position[0], 0, position[2] - 2.5]}
            opacity={0.15}
            scale={3}
            blur={2}
            far={5}
          />
        );
      })}
    </group>
  );
};

// Camera Controls
const CameraControls: React.FC = () => {
  const { camera } = useThree();
  const [target, setTarget] = useState<THREE.Vector3>(new THREE.Vector3(0, 1.5, 0));

  useFrame(() => {
    camera.position.lerp(new THREE.Vector3(0, 8, 20), 0.05);
    camera.lookAt(target);
  });

  return null;
};

interface Office3DProps {
  activeCharacter: CharacterId | null;
  onCharacterClick: (id: CharacterId) => void;
  className?: string;
}

export const Office3D: React.FC<Office3DProps> = ({
  activeCharacter,
  onCharacterClick,
  className = '',
}) => {
  return (
    <div className={`relative w-full h-full ${className}`}>
      <Canvas
        camera={{ position: [0, 8, 20], fov: 50 }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        shadows
        className="w-full h-full"
      >
        <color attach="background" args={["#f8fafc"]} />
        <fog attach="fog" args={["#f8fafc", 10, 50]} />

        <Environment
          preset="city"
          background={false}
          ground={false}
        />

        <Stage
          contactShadow={false}
          environment="city"
          intensity={1}
          shadows
        >
          <OfficeScene
            activeCharacter={activeCharacter}
            onCharacterClick={onCharacterClick}
          />
        </Stage>

        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minPolarAngle={0.3}
          maxPolarAngle={Math.PI / 2 - 0.1}
          minZoom={0.5}
          maxZoom={3}
          target={[0, 1.5, 0]}
        />

        <CameraControls />
      </Canvas>

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-4 left-4 pointer-events-auto">
          <div className="bg-white/90 backdrop-blur-xl rounded-2xl px-4 py-3 shadow-xl border border-white/20">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: '#8b5cf6' }} />
              <span className="font-bold text-gray-900">LIFE DEPARTMENT</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Click characters to visit departments</p>
          </div>
        </div>

        {/* Department indicators */}
        {Object.entries(DESK_POSITIONS).map(([id, position]) => {
          const characterId = id as CharacterId | 'reception';
          if (characterId === 'reception') return null;
          const character = CHARACTERS[characterId];

          return (
            <div
              key={characterId}
              className="absolute pointer-events-auto"
              style={{
                left: `calc(50% + ${position[0] * 1.5}px)`,
                top: `calc(50% + ${position[2] * -1.5}px)`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <button
                onClick={() => onCharacterClick(characterId)}
                className={`relative group px-3 py-1.5 rounded-full text-xs font-medium text-white shadow-lg transition-all duration-300 ${
                  activeCharacter === characterId ? 'scale-110' : 'opacity-0 invisible group-hover:opacity-100 group-hover:visible'
                }`}
                style={{
                  backgroundColor: character.color,
                  boxShadow: `0 4px 20px ${character.color}60`,
                }}
              >
                {character.name}
                {activeCharacter === characterId && (
                  <span className="absolute -top-2 -right-2 w-2 h-2 rounded-full bg-white" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};