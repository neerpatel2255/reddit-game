import React, { useEffect, useState } from 'react';
import { GameView } from './components/GameBoard';
import { ResultsView } from './components/ScoreCard';
import { IslandView } from './components/IslandView';
import { EMPTY_PROFILE } from '../shared/constants';
import type { Evaluation, PlayerProfile, Puzzle } from '../shared/types';

export function App() {
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [player, setPlayer] = useState<PlayerProfile>(EMPTY_PROFILE());
  const [view, setView] = useState<'home' | 'game' | 'results' | 'island'>('home');
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [puzzleRes, playerRes] = await Promise.all([
        fetch('/api/puzzle').then((r) => r.json()),
        fetch('/api/player').then((r) => r.json()),
      ]);
      setPuzzle(puzzleRes);
      setPlayer(playerRes);
      if (puzzleRes.alreadySubmitted && puzzleRes.previousResult) {
        setEvaluation(puzzleRes.previousResult);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading || !puzzle) {
    return <div className="min-h-screen bg-emerald-950 flex items-center justify-center text-emerald-100 font-bold">Awakening Tiny Wild...</div>;
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 font-sans pb-12">
      {view === 'home' && (
        <div className="max-w-md mx-auto p-6 flex flex-col items-center justify-center min-h-screen text-center">
          <span className="text-6xl mb-3">🌱</span>
          <h1 className="text-3xl font-black text-emerald-950">TINY WILD</h1>
          <p className="text-sm font-medium text-emerald-800 mt-1">The Daily Ecosystem Challenge</p>
          <div className="bg-white p-4 rounded-3xl shadow border border-emerald-900/10 my-6 w-full text-left flex flex-col gap-2">
            <div className="flex justify-between text-xs font-bold text-stone-600">
              <span>Today's Challenge</span>
              <span className="text-emerald-800">{puzzle.id.toUpperCase()}</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-stone-600">
              <span>Streak</span>
              <span className="text-amber-600">🔥 {player.streak} Days</span>
            </div>
            <div className="flex justify-between text-xs font-bold text-stone-600">
              <span>Sanctuary Level</span>
              <span className="text-emerald-800">Level {player.islandLevel}</span>
            </div>
          </div>
          <button onClick={() => setView('game')} className="w-full py-4 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-lg transition text-base">
            {puzzle.alreadySubmitted ? 'VIEW TODAY\'S RESULT' : 'ENTER THE ISLAND'}
          </button>
          <button onClick={() => setView('island')} className="w-full mt-3 py-3 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold rounded-2xl transition text-sm">
            VISIT MY ISLAND 🏝️
          </button>
        </div>
      )}

      {view === 'game' && (
        <GameView
          puzzle={puzzle}
          player={player}
          onHome={() => setView('home')}
          onIsland={() => setView('island')}
          onSubmitted={(evalResult) => {
            setEvaluation(evalResult);
            setView('results');
            loadData();
          }}
        />
      )}

      {view === 'results' && evaluation && (
        <ResultsView
          evaluation={evaluation}
          puzzle={puzzle}
          player={player}
          onHome={() => setView('home')}
          onIsland={() => setView('island')}
        />
      )}

      {view === 'island' && (
        <IslandView
          player={player}
          onHome={() => setView('home')}
          onRefresh={loadData}
        />
      )}
    </div>
  );
}
