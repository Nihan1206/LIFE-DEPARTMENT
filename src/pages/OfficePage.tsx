'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Users, MessageSquare } from 'lucide-react';
import { CHARACTERS, CharacterId, DEPARTMENT_CONFIG } from '../data/characters';
import { DepartmentCard } from '../components/ui/DepartmentCard';
import { CharacterCard } from '../components/ui/CharacterCard';

export const OfficePage: React.FC = () => {
  const [activeCharacter, setActiveCharacter] = useState<CharacterId | null>(null);
  const departments = Object.entries(DEPARTMENT_CONFIG).map(([key, config]) => ({
    id: key as keyof typeof DEPARTMENT_CONFIG,
    ...config,
  }));

  const handleCharacterClick = (id: CharacterId) => {
    setActiveCharacter(activeCharacter === id ? null : id);
  };

  return (
    <div className="min-h-screen relative">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-50 to-purple-100 z-0" />

      {/* Content */}
      <div className="relative z-10 px-4 py-12 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-12"
        >
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
                <span className="text-2xl" role="img">{CHARACTERS['boss-bot'].avatar}</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Welcome to LIFE DEPARTMENT</h1>
                <p className="text-gray-600">Your life is a mess. We have a department for that.</p>
              </div>
            </div>
            <p className="text-gray-500 italic max-w-2xl">
              "Welcome back. Your life management team has reviewed your activities. Unfortunately, the situation requires a meeting."
            </p>
          </div>
          <Link to="/dashboard" className="btn-primary px-8 py-3 text-lg">
            <span>View Dashboard</span>
            <ArrowRight size={20} />
          </Link>
        </motion.div>

        {/* Departments */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-12"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-1 h-12 bg-primary-500 rounded-full" />
            <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {departments.map((dept, index) => (
              <DepartmentCard
                key={dept.id}
                department={dept}
                character={CHARACTERS[dept.characterId]}
                onClick={() => handleCharacterClick(dept.characterId)}
              />
            ))}
          </div>
        </motion.div>

        {/* Characters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-12"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-1 h-12 bg-purple-500 rounded-full" />
            <h2 className="text-2xl font-bold text-gray-900">Meet Your Team</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {(Object.keys(CHARACTERS) as CharacterId[]).map((charId, index) => (
              <CharacterCard
                key={charId}
                character={CHARACTERS[charId]}
                onClick={() => window.location.href = `/chat/${charId}`}
              />
            ))}
          </div>
        </motion.div>

        {/* Active Character Panel */}
        {activeCharacter && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8 text-center border-2" style={{ borderColor: CHARACTERS[activeCharacter].color }}
          >
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-5xl mx-auto mb-4" style={{ backgroundColor: `${CHARACTERS[activeCharacter].color}15` }}>
              <span role="img">{CHARACTERS[activeCharacter].avatar}</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{CHARACTERS[activeCharacter].name}</h2>
            <p className="text-gray-600 mb-4">{CHARACTERS[activeCharacter].role}</p>
            <p className="text-gray-600 italic mb-6">"{CHARACTERS[activeCharacter].catchphrases[0]}"</p>
            <button
              onClick={() => window.location.href = `/chat/${activeCharacter}`}
              className="btn-primary px-8 py-3"
            >
              <MessageSquare size={20} />
              Chat with {CHARACTERS[activeCharacter].name}
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};