'use client';

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckSquare, Wallet, Heart, Utensils } from 'lucide-react';
import { Character, Department } from '../../types';
import { CHARACTERS } from '../../data/characters';

interface DepartmentCardProps {
  department: {
    id: Department;
    name: string;
    icon: string;
    color: string;
    description: string;
    characterId: string;
  };
  character: Character;
  onClick?: () => void;
}

const DEPT_ICONS: Record<Department, React.ComponentType<{ size?: number; className?: string }>> = {
  productivity: CheckSquare,
  finance: Wallet,
  health: Heart,
  food: Utensils,
};

export const DepartmentCard: React.FC<DepartmentCardProps> = ({
  department,
  character,
  onClick,
}) => {
  const Icon = DEPT_ICONS[department.id as Department] || CheckSquare;

  return (
    <Link
      to={`/${department.id}`}
      onClick={(e) => {
        if (onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      className="card group h-full p-6 flex flex-col relative overflow-hidden"
      style={{ borderColor: `${character.color}30` }}
    >
      {/* Background accent */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `linear-gradient(135deg, ${character.color}10 0%, transparent 100%)` }}
      />

      {/* Top: Icon and character avatar */}
      <div className="flex items-start justify-between relative z-10 mb-4">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: `${character.color}15` }}>
          <Icon size={24} style={{ color: character.color }} />
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ backgroundColor: `${character.color}20` }}>
          <span role="img" aria-label={character.name}>{character.avatar}</span>
        </div>
      </div>

      {/* Middle: Info */}
      <div className="relative z-10 flex-1 mb-4">
        <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-primary-600 transition-colors">{department.name}</h3>
        <p className="text-sm text-gray-500 line-clamp-2">{department.description}</p>
      </div>

      {/* Bottom: Character info and action */}
      <div className="relative z-10 pt-4 border-t border-gray-100">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm flex-shrink-0" style={{ backgroundColor: `${character.color}20` }}>
            <span role="img">{character.avatar}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{character.name}</p>
            <p className="text-xs text-gray-500 truncate">{character.role}</p>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm text-gray-500 group-hover:text-primary-600 transition-colors">
          <span>Visit department</span>
          <ArrowRight size={16} style={{ color: character.color }} />
        </div>
      </div>
    </Link>
  );
};