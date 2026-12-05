import React, { useState } from 'react';
import { ISLAND_ITEMS, SPECIES_META } from '../shared/constants';
import type { Evaluation, Placement, PlayerProfile, Puzzle } from '../shared/types';

interface GameProps {
  puzzle: Puzzle;
  player: PlayerProfile;
  onHome: () => void;
  onIsland: () => void;
  onSubmitted: (evaluation: Evaluation, record: any) => void;
}

export function GameView({ puzzle, player, onHome, onIsland, onSubmitted }: GameProps) {
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const placedCardIds = new Set(placements.map((p) => p.cardId));
  const placedCells = new Map(placements.map((p) => [p.cell, p.cardId]));

  const handleCellClick = (cellIndex: number) => {
    setError(null);
    if (!selectedCardId) {
      const cardId = placedCells.get(cellIndex);
      if (cardId) setPlacements(placements.filter((p) => p.cell !== cellIndex));
      return;
    }
    const existingAtCell = placedCells.get(cellIndex);
    const filtered = placements.filter((p) => p.cardId !== selectedCardId && p.cell !== cellIndex);
    setPlacements([...filtered, { cardId: selectedCardId, cell: cellIndex }]);
    setSelectedCardId(null);
  };

  const handleSubmit = async () => {
    if (placements.length !== 8) {
      setError('Please place all 8 organism cards on the island before restoring.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ placements }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit solution');
      onSubmitted(data.evaluation, data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 flex flex-col gap-4">
      <div className="flex justify-between items-center bg-emerald-900 text-emerald-100 p-3 rounded-2xl shadow">
        <div>
          <h1 className="font-bold text-lg">🌱 {puzzle.id.toUpperCase()}</h1>
          <p className="text-xs text-emerald-300">Place 8 organisms into suitable habitats</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onHome} className="px-3 py-1 bg-emerald-800 hover:bg-emerald-700 rounded-xl text-sm">Home</button>
          <button onClick={onIsland} className="px-3 py-1 bg-emerald-800 hover:bg-emerald-700 rounded-xl text-sm">My Island</button>
        </div>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-3 rounded-xl text-sm">{error}</div>}

      <div className="grid grid-cols-4 gap-2 bg-emerald-950/10 p-3 rounded-2xl border border-emerald-900/20">
        {puzzle.habitats.map((habitat, cellIndex) => {
          const cardId = placedCells.get(cellIndex);
          const card = puzzle.cards.find((c) => c.id === cardId);
          const meta = card ? SPECIES_META[card.species] : null;
          const bg = habitat === 'Forest' ? 'bg-emerald-800 text-white' : habitat === 'Meadow' ? 'bg-amber-100 text-amber-900' : habitat === 'Water' ? 'bg-blue-300 text-blue-950' : 'bg-stone-300 text-stone-900';
          return (
            <button
              key={cellIndex}
              onClick={() => handleCellClick(cellIndex)}
              className={`h-24 rounded-xl flex flex-col items-center justify-center p-2 font-medium transition shadow-inner relative ${bg} hover:ring-2 hover:ring-emerald-500`}
            >
              <span className="absolute top-1 left-2 text-[10px] opacity-70 uppercase tracking-wider">{habitat}</span>
              {meta ? (
                <>
                  <span className="text-3xl">{meta.emoji}</span>
                  <span className="text-xs font-bold mt-1">{card?.species}</span>
                </>
              ) : (
                <span className="text-xs opacity-40 font-normal">Empty</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-white p-3 rounded-2xl shadow border border-emerald-900/10">
        <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-800 mb-2">Available Organisms ({8 - placements.length} remaining)</h3>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {puzzle.cards.map((card) => {
            const isPlaced = placedCardIds.has(card.id);
            const isSelected = selectedCardId === card.id;
            const meta = SPECIES_META[card.species];
            return (
              <button
                key={card.id}
                disabled={isPlaced}
                onClick={() => setSelectedCardId(isSelected ? null : card.id)}
                className={`p-2 rounded-xl flex flex-col items-center justify-center border transition ${isPlaced ? 'opacity-30 bg-stone-100 cursor-not-allowed' : isSelected ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500' : 'border-emerald-200 bg-white hover:bg-emerald-50'}`}
              >
                <span className="text-2xl">{meta.emoji}</span>
                <span className="text-[10px] font-bold mt-1">{card.species}</span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        disabled={submitting || placements.length !== 8}
        onClick={handleSubmit}
        className="w-full py-3 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow disabled:opacity-50 transition"
      >
        {submitting ? 'Restoring Ecosystem...' : 'RESTORE ECOSYSTEM'}
      </button>
    </div>
  );
}
