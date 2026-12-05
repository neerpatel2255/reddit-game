import React from 'react';
import type { Evaluation, PlayerProfile, Puzzle } from '../shared/types';
import { SPECIES_META } from '../shared/constants';

interface ResultsProps {
  evaluation: Evaluation;
  puzzle: Puzzle;
  player: PlayerProfile;
  requiresLogin?: boolean;
  onHome: () => void;
  onIsland: () => void;
  onLoginPrompt?: () => void;
}

export function ResultsView({ evaluation, puzzle, player, requiresLogin, onHome, onIsland, onLoginPrompt }: ResultsProps) {
  return (
    <div className="max-w-xl mx-auto p-4 flex flex-col gap-4">
      <div className="bg-emerald-900 text-emerald-100 p-6 rounded-3xl shadow text-center flex flex-col items-center">
        <span className="text-5xl mb-2">🌿</span>
        <h1 className="text-2xl font-black">ECOSYSTEM RESTORED</h1>
        <p className="text-xs text-emerald-300 mt-1">Daily Challenge • {puzzle.id.toUpperCase()}</p>
        <div className="text-6xl font-black my-4 text-emerald-400">{evaluation.totalScore}<span className="text-2xl text-emerald-300">/100</span></div>
        {requiresLogin && (
          <div className="bg-amber-100 text-amber-900 p-3 rounded-xl text-xs mb-3 w-full">
            You played as a guest! Sign in to save your streak, Dew Drops, and island progression.
            {onLoginPrompt && <button onClick={onLoginPrompt} className="ml-2 font-bold underline">Sign In</button>}
          </div>
        )}
      </div>

      <div className="bg-white p-4 rounded-3xl shadow border border-emerald-900/10 grid grid-cols-2 gap-3">
        <div className="bg-emerald-50 p-3 rounded-2xl flex flex-col">
          <span className="text-xs font-bold text-emerald-800">Habitat Compatibility</span>
          <span className="text-xl font-black text-emerald-900">{evaluation.breakdown.habitat}/30</span>
        </div>
        <div className="bg-emerald-50 p-3 rounded-2xl flex flex-col">
          <span className="text-xs font-bold text-emerald-800">Ecosystem Synergies</span>
          <span className="text-xl font-black text-emerald-900">{evaluation.breakdown.synergies}/30</span>
        </div>
        <div className="bg-emerald-50 p-3 rounded-2xl flex flex-col">
          <span className="text-xs font-bold text-emerald-800">Biodiversity</span>
          <span className="text-xl font-black text-emerald-900">{evaluation.breakdown.biodiversity}/20</span>
        </div>
        <div className="bg-emerald-50 p-3 rounded-2xl flex flex-col">
          <span className="text-xs font-bold text-emerald-800">Population Balance</span>
          <span className="text-xl font-black text-emerald-900">{evaluation.breakdown.population}/20</span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-3xl shadow border border-emerald-900/10">
        <h3 className="font-bold text-sm text-emerald-900 mb-2">Ecosystem Insights</h3>
        <ul className="text-xs text-stone-600 space-y-1">
          {evaluation.suggestions.map((s, idx) => (
            <li key={idx} className="flex items-center gap-2"><span>🌱</span> {s}</li>
          ))}
          {evaluation.suggestions.length === 0 && <li className="text-emerald-700 font-medium">✨ Magnificent balance! Every species thrives in harmony.</li>}
        </ul>
      </div>

      <div className="flex gap-3">
        <button onClick={onIsland} className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow transition">Visit My Island</button>
        <button onClick={onHome} className="flex-1 py-3 bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold rounded-2xl shadow transition">Home</button>
      </div>
    </div>
  );
}
