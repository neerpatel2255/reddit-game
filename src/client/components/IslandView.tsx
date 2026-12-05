import React from 'react';
import { ISLAND_ITEMS } from '../shared/constants';
import type { PlayerProfile } from '../shared/types';

interface IslandProps {
  player: PlayerProfile;
  onHome: () => void;
  onRefresh: () => void;
}

export function IslandView({ player, onHome, onRefresh }: IslandProps) {
  const handlePurchase = async (itemId: string) => {
    try {
      const res = await fetch('/api/rewards/purchase', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to purchase decoration');
      }
      onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Purchase failed');
    }
  };

  const handleEquip = async (itemId: string) => {
    try {
      const res = await fetch('/api/rewards/equip', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ itemId }),
      });
      if (!res.ok) throw new Error('Failed to equip item');
      onRefresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Equip failed');
    }
  };

  return (
    <div className="max-w-xl mx-auto p-4 flex flex-col gap-4">
      <div className="flex justify-between items-center bg-emerald-900 text-emerald-100 p-4 rounded-3xl shadow">
        <div>
          <h1 className="font-black text-xl">🏝️ MY PERSONAL ISLAND</h1>
          <p className="text-xs text-emerald-300">Level {player.islandLevel} Sanctuary • 🔥 {player.streak} Day Streak</p>
        </div>
        <button onClick={onHome} className="px-3 py-1 bg-emerald-800 hover:bg-emerald-700 rounded-xl text-sm font-bold">Home</button>
      </div>

      <div className="bg-emerald-50 border border-emerald-900/10 p-6 rounded-3xl text-center flex flex-col items-center shadow-inner relative overflow-hidden">
        <div className="text-6xl mb-2">🌱</div>
        <div className="text-4xl my-2 flex gap-3 flex-wrap justify-center">
          {player.equippedItems.map((id) => {
            const item = ISLAND_ITEMS.find((i) => i.id === id);
            return <span key={id} className="text-3xl animate-bounce">{item?.emoji ?? '🌿'}</span>;
          })}
        </div>
        <h2 className="font-bold text-emerald-900 text-lg mt-2">Your Living Sanctuary</h2>
        <p className="text-xs text-emerald-700 max-w-xs mt-1">Complete daily ecosystem puzzles to earn Dew Drops and decorate your island.</p>
        <div className="mt-4 bg-amber-100 text-amber-900 px-4 py-2 rounded-2xl font-bold text-sm shadow">
          💧 {player.dewDrops} Dew Drops
        </div>
      </div>

      <div className="bg-white p-4 rounded-3xl shadow border border-emerald-900/10">
        <h3 className="font-bold text-sm text-emerald-900 mb-3">Sanctuary Shop & Museum</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ISLAND_ITEMS.map((item) => {
            const unlocked = player.unlockedItems.includes(item.id);
            const equipped = player.equippedItems.includes(item.id);
            return (
              <div key={item.id} className="border border-emerald-100 p-3 rounded-2xl flex items-center justify-between bg-emerald-50/30">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{item.emoji}</span>
                  <div>
                    <h4 className="font-bold text-xs text-emerald-900">{item.name}</h4>
                    <span className="text-[10px] text-stone-500">{unlocked ? 'Unlocked' : `💧 ${item.cost}`}</span>
                  </div>
                </div>
                {unlocked ? (
                  <button
                    onClick={() => handleEquip(item.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold ${equipped ? 'bg-amber-600 text-white' : 'bg-emerald-700 text-white'}`}
                  >
                    {equipped ? 'Equipped' : 'Equip'}
                  </button>
                ) : (
                  <button
                    onClick={() => handlePurchase(item.id)}
                    disabled={player.dewDrops < item.cost}
                    className="px-3 py-1 bg-emerald-800 text-white rounded-xl text-xs font-bold disabled:opacity-40"
                  >
                    Unlock
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
