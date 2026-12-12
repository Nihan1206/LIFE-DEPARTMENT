'use client';

import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, ArrowRight } from 'lucide-react';
import { Character } from '../../types';
import { CHARACTERS } from '../../data/characters';

interface CharacterCardProps {
  character: Character;
  onClick?: () => void;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({ character, onClick }) => {
  return (
    <Link
      to={`/chat/${character.id}`}
      onClick={(e) => {
        if (onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      className="card group h-full p-5 flex flex-col relative overflow-hidden text-center"
      style={{ borderColor: `${character.color}30` }}
    >
      {/* Background accent */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `linear-gradient(180deg, ${character.color}10 0%, transparent 100%)` }}
      />

      {/* Avatar */}
      <div className="relative z-10 mx-auto mb-4 group-hover:scale-105 transition-transform duration-300">
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-3" style={{ backgroundColor: `${character.color}15` }}>
          <span role="img" aria-label={character.name}>{character.avatar}</span>
        </div>
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: character.color }}>
          <MessageCircle size={14} />
        </div>
      </div>

      {/* Info */}
      <div className="relative z-10 flex-1 mb-4">
        <h3 className="font-bold text-gray-900 mb-1">{character.name}</h3>
        <p className="text-xs text-gray-500 font-medium mb-2">{character.role}</p>
        <p className="text-sm text-gray-600 line-clamp-2">{character.personality.split('.')[0]}.</p>
      </div>

      {/* Catchphrase */}
      <div className="relative z-10 mb-4 p-3 rounded-xl" style={{ backgroundColor: `${character.color}10` }}>
        <p className="text-xs text-gray-600 italic">"{character.catchphrases[0]}"</p>
      </div>

      {/* Action */}
      <div className="relative z-10 pt-3 border-t border-gray-100">
        <button className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white transition-all" style={{ backgroundColor: character.color }}>
          <MessageCircle size={16} />
          <span>Chat</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </Link>
  );
};