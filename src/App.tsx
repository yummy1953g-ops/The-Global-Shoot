/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { BestiaryModal } from './components/BestiaryModal';
import { EliteWaveOverlay } from './components/EliteWaveOverlay';
import { HudOverlay } from './components/HudOverlay';
import { MobileControls } from './components/MobileControls';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { UpgradeModal } from './components/UpgradeModal';
import { FrostboundEngine } from './game/engine';
import { WINTER_LEVELS } from './game/levelCatalog';
import { loadPersistentSave } from './game/rules';
import type { HudSnapshot } from './game/types';

function createInitialHud(autostart: boolean): HudSnapshot {
  const save = loadPersistentSave();
  return {
    phase: autostart ? 'playing' : 'title',
    outcome: 'none',
    levelIndex: 0,
    levelName: WINTER_LEVELS[0].name,
    elapsedTime: 0,
    levelDuration: WINTER_LEVELS[0].durationSeconds,
    hp: 100,
    maxHp: 100,
    xp: 0,
    xpToNext: 57,
    snowmanLevel: 1,
    score: 0,
    bestScore: save.bestScore,
    frostCoins: 20,
    kills: 0,
    uniqueEnemiesSeen: save.discoveredEnemyIds.length,
    comboCount: 0,
    comboMultiplier: 1.0,
    comboTimerRatio: 0,
    dashCooldownRatio: 0,
    weatherKind: 'light_flurries',
    weatherLabel: 'Light Flurries',
    weatherEffectLabel: 'Foes 100%',
    weatherEnemySpeedMult: 1.0,
    equippedProps: [{ propId: 'birch_sling', rank: 1, level: 1, mods: [] }],
    unlockedModInventory: [],
    pendingChoices: [],
    nearbyPrompt: null,
    bossName: null,
    bossHpRatio: null,
    eliteCallout: null,
    eliteWave: null,
    muted: false,
    highestUnlockedLevel: save.highestUnlockedLevel,
    discoveredEnemyIds: save.discoveredEnemyIds,
    maxComboRun: 0,
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FrostboundEngine | null>(null);

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(autostart));
  const [selectedLevel, setSelectedLevel] = useState<number>(0);
  const [showBestiary, setShowBestiary] = useState<boolean>(false);
  const [isMobileControls, setIsMobileControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 900 || Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  });

  useEffect(() => {
    const updateMobileFlag = () => {
      setIsMobileControls(
        window.innerWidth < 900 || Boolean(window.matchMedia?.('(pointer: coarse)').matches),
      );
    };
    window.addEventListener('resize', updateMobileFlag);
    return () => window.removeEventListener('resize', updateMobileFlag);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new FrostboundEngine(
      mount,
      (snapshot) => {
        setHud(snapshot);
      },
      autostart,
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [autostart]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0f1b2d]">
      {/* Isolated WebGL mount container: React state changes never tear down or reset the canvas */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {hud.phase === 'title' && (
        <TitleScreen
          hud={hud}
          selectedLevel={selectedLevel}
          onSelectLevel={(idx) => {
            setSelectedLevel(idx);
            engineRef.current?.selectTitleLevel(idx);
          }}
          onStart={(idx) => engineRef.current?.startRun(idx)}
          onOpenBestiary={() => setShowBestiary(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud.phase !== 'title' && (
        <HudOverlay
          hud={hud}
          compactMobile={isMobileControls}
          onPause={() => engineRef.current?.pauseGame()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenWorkshop={() => engineRef.current?.openWorkshop()}
        />
      )}

      {hud.phase === 'playing' && <EliteWaveOverlay eliteWave={hud.eliteWave} />}

      {hud.phase === 'playing' && isMobileControls && (
        <MobileControls
          dashCooldownRatio={hud.dashCooldownRatio}
          hasNearbyInteract={Boolean(hud.nearbyPrompt)}
          onMove={(x, z) => engineRef.current?.setVirtualInput(x, z)}
          onDash={() => engineRef.current?.triggerDash()}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {(hud.phase === 'levelup' || hud.phase === 'workshop') && (
        <UpgradeModal
          hud={hud}
          onSelectChoice={(id) => engineRef.current?.applyUpgradeChoice(id)}
          onWorkshopUpgrade={(propId) => engineRef.current?.workshopUpgradeProp(propId)}
          onWorkshopRankUp={(propId) => engineRef.current?.workshopRankUpProp(propId)}
          onWorkshopAttachMod={(propId, modId) =>
            engineRef.current?.workshopAttachMod(propId, modId)
          }
          onCloseWorkshop={() => engineRef.current?.resumeGame()}
        />
      )}

      {(hud.phase === 'paused' || hud.phase === 'gameover') && (
        <StatusModal
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={(idx) => engineRef.current?.startRun(idx)}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
          onOpenWorkshop={() => engineRef.current?.openWorkshop()}
          onOpenBestiary={() => setShowBestiary(true)}
        />
      )}

      {showBestiary && (
        <BestiaryModal
          discoveredEnemyIds={hud.discoveredEnemyIds}
          onClose={() => setShowBestiary(false)}
        />
      )}
    </main>
  );
}
