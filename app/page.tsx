'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import BootSequence from '@/components/BootSequence';
import UniverseCanvas from '@/components/UniverseCanvas';
import HologramChatbot from '@/components/HologramChatbot';
import StatsNote from '@/components/StatsNote';
import TouchControls from '@/components/TouchControls';
import { planets } from '@/data/portfolio';
import { setPlace, track } from '@/lib/track';
import { Move, Clock, User, ArrowLeft, FileText } from 'lucide-react';
import { transit, type Phase } from '@/lib/transit';
import { getFemaleVoice } from '@/lib/voiceUtils';

function SystemTime() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const updateTime = () => setTime(new Date().toLocaleTimeString('en-US', { hour12: false }));
    updateTime();
    const int = setInterval(updateTime, 1000);
    return () => clearInterval(int);
  }, []);

  return <span>{time || "00:00:00"}</span>;
}

/** Time for the screen to turn black before the scene is swapped behind it */
const BLINK_MS = 30;
const MAX_GATE_BLINK_MS = 500;

export default function Home() {
  const [booting, setBooting] = useState(true);
  const [isIntro, setIsIntro] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(false);
  const [introText, setIntroText] = useState("");
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('space');
  const [blink, setBlink] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  /** Lift the blink once the new scene has actually been drawn */
  const endBlink = useCallback(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => setBlink(false)));
  }, []);

  const openGate = useCallback(() => {
    setGateOpen(true);
    endBlink();
  }, [endBlink]);

  const blinkTo = useCallback((next: Phase, apply?: () => void) => {
    setBlink(true);
    setTimeout(() => {
      apply?.();
      setPhase(next);
      // The gate reports when its model is in place; do not stay dark for long if it is still loading
      if (next === 'gate') setTimeout(() => setBlink(false), MAX_GATE_BLINK_MS);
      else endBlink();
    }, BLINK_MS);
  }, [endBlink]);

  const selectPlanet = useCallback((id: string) => {
    if (phase !== 'space' || blink || !isStarted || isChatOpen) return;
    transit.gateReady = false;
    setGateOpen(false);
    blinkTo('gate', () => setSelectedPlanet(id));
  }, [phase, blink, isStarted, isChatOpen, blinkTo]);

  const enterRoom = useCallback(() => blinkTo('room'), [blinkTo]);
  const leaveRoom = useCallback(() => blinkTo('space', () => setSelectedPlanet(null)), [blinkTo]);

  // Visit statistics: which planets are opened, and the time spent in each place
  useEffect(() => {
    if (phase === 'room') {
      const name = planets.find((planet) => planet.id === selectedPlanet)?.name ?? '';
      track('planet', { planet: name });
      setPlace(name);
    } else if (phase === 'space') {
      setPlace(isStarted || isIntro ? 'Space' : 'Loading screen');
    }
  }, [phase, selectedPlanet, isStarted, isIntro]);

  const { scrollYProgress } = useScroll();
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const greeting = "Hello to Vishwa's space lets explore it!";
  const touchInstructions = "To fly your ship, drag the joystick with your thumb. To explore a planet, fly close to it and tap the Enter button, or tap the planet itself. Its gate will open and take you inside.";
  const keyInstructions = "To fly your ship, use W A S D or the 4 arrow keys. To explore a planet, fly close to it and press the Space bar, or click on it. Its gate will open and take you inside.";

  const skipIntro = () => {
    window.speechSynthesis.cancel();
    setIsIntro(false);
    setIsStarted(true);
    setShowControls(true);
    setIntroText("");
  };

  // Keep references to utterances to prevent garbage collection which breaks onend
  const utterancesRef = useRef<SpeechSynthesisUtterance[]>([]);

  const startIntro = () => {
    const instructions = window.matchMedia('(pointer: coarse)').matches ? touchInstructions : keyInstructions;
    setIsIntro(true);
    track('start-3d');
    window.speechSynthesis.cancel(); // Clear any pending speech

    const utterance1 = new SpeechSynthesisUtterance(greeting);
    const utterance2 = new SpeechSynthesisUtterance(instructions);

    const femaleVoice = getFemaleVoice();
    if (femaleVoice) {
      utterance1.voice = femaleVoice;
      utterance2.voice = femaleVoice;
    }

    // Store references
    utterancesRef.current = [utterance1, utterance2];

    setIntroText(greeting);
    window.speechSynthesis.speak(utterance1);

    let nextCalled = false;
    let finishCalled = false;

    const handleNext = () => {
      if (nextCalled) return;
      nextCalled = true;
      setIntroText(instructions);
      window.speechSynthesis.speak(utterance2);
    };

    const finishIntro = () => {
      if (finishCalled) return;
      finishCalled = true;
      setIsIntro(false);
      setIsStarted(true);
      setShowControls(true);
      setIntroText("");
    };

    utterance1.onend = handleNext;
    utterance2.onend = () => {
      setTimeout(finishIntro, 1000); // 1 second delay as requested
    };

    // Safety fallbacks in case onend doesn't fire
    setTimeout(() => {
      handleNext();
    }, 5000);

    setTimeout(() => {
      finishIntro();
    }, 12000);
  };

  useEffect(() => {
    // Pre-load voices on mount
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isIntro) skipIntro();
      else if (phase === 'room') leaveRoom();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isIntro, phase, leaveRoom]);

  return (
    <main className="relative h-dvh overflow-hidden bg-black">
      <AnimatePresence>
        {booting && (
          <BootSequence onComplete={() => setBooting(false)} />
        )}
      </AnimatePresence>

      <UniverseCanvas
        selectedPlanet={selectedPlanet}
        phase={phase}
        onEnterRoom={enterRoom}
        onGateReady={openGate}
        onSelectPlanet={selectPlanet} 
        isStarted={isStarted}
        isIntro={isIntro}
        isChatOpen={isChatOpen}
      />

      {/* Start Overlay (Ensures user interaction for speech) */}
      <AnimatePresence>
        {!booting && !isIntro && !isStarted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={startIntro}
              className="px-8 py-4 bg-cyan-500 text-black font-mono font-bold rounded-full shadow-[0_0_30px_rgba(6,182,212,0.5)] flex items-center gap-3 group"
            >
              <div className="w-2 h-2 bg-black rounded-full animate-pulse" />
              INITIALIZE NEURAL LINK
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {phase === 'space' && !isIntro && !isStarted && (
        <StatsNote lang="en" className="fixed inset-x-0 bottom-3 z-[55] mx-auto max-w-xl px-4 text-center text-xs leading-relaxed text-slate-400" />
      )}

      {phase === 'gate' && !gateOpen && !blink && (
        <p role="status" className="fixed inset-x-0 bottom-24 z-40 text-center font-mono text-sm text-cyan-200 animate-pulse">
          Opening the gate...
        </p>
      )}

      {phase === 'room' && (
        <button
          onClick={leaveRoom}
          className="fixed top-4 left-4 md:top-6 md:left-6 z-40 flex items-center gap-2 px-4 py-2 border border-cyan-500/50 bg-[#03101a]/85 text-sm text-cyan-100 hover:text-white hover:border-cyan-300 transition-colors"
        >
          <ArrowLeft size={16} className="text-cyan-400" />
          Leave room
          <span className="hidden md:inline font-mono text-[11px] text-cyan-400">Esc</span>
        </button>
      )}

      {/* A plain page for anyone in a hurry. A full page load, so the 3D downloads stop. */}
      {phase === 'space' && !isIntro && !isChatOpen && (
        <a
          href="/quick-view"
          className={`fixed z-[55] inline-flex items-center gap-2 whitespace-nowrap border text-sm text-cyan-50 hover:border-cyan-200 hover:text-white transition-colors ${isStarted
            ? 'top-32 left-4 md:left-6 border-cyan-500/50 bg-[#03101a]/70 px-3 py-2'
            : 'bottom-24 left-1/2 -translate-x-1/2 rounded-full border-cyan-400/60 bg-[#03101a]/85 px-5 py-3'}`}
        >
          <FileText size={16} className="text-cyan-400" />
          {isStarted ? 'Quick view and CV' : 'In a hurry? Quick view and CV'}
        </a>
      )}

      {isStarted && phase === 'space' && !isChatOpen && <TouchControls onSelectPlanet={selectPlanet} />}

      {/* Covers the swap between space and the control room */}
      <div
        aria-hidden
        className={`fixed inset-0 z-[60] bg-black pointer-events-none ${blink ? 'opacity-100' : 'opacity-0 transition-opacity duration-75'}`}
      />

      {isStarted && (
        <HologramChatbot
          onToggle={(isOpen) => {
            setIsChatOpen(isOpen);
            if (isOpen) {
              setSelectedPlanet(null); // Return to robot when chat opens
              setPhase('space');
            }
          }}
        />
      )}

      {/* Robot Speech Bubble */}
      <AnimatePresence>
        {!booting && isIntro && introText && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
          >
            <div className="bg-cyan-950/80 backdrop-blur-xl border border-cyan-500/40 p-6 rounded-2xl shadow-[0_0_50px_rgba(6,182,212,0.3)] relative">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
                  <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">Neural Assistant</span>
                </div>
                <button
                  onClick={() => {
                    window.speechSynthesis.cancel();
                    setIsIntro(false);
                    setIsStarted(true);
                    setShowControls(true);
                    setIntroText("");
                  }}
                  className="text-[10px] font-mono text-cyan-500/60 hover:text-cyan-400 uppercase tracking-widest transition-colors"
                >
                  Skip Intro [ESC]
                </button>
              </div>
              <p className="text-white font-mono text-sm leading-relaxed mb-2">
                {introText}
              </p>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-cyan-950/80 border-r border-b border-cyan-500/40 rotate-45" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HUD Overlays */}
      <AnimatePresence>
        {!booting && phase === 'space' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="fixed top-4 left-4 md:top-6 md:left-6 z-30 pointer-events-none">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="relative px-6 py-4 border border-cyan-500/50 bg-transparent backdrop-blur-sm"
                style={{
                  clipPath: 'polygon(15px 0, 100% 0, 100% calc(100% - 15px), calc(100% - 15px) 100%, 0 100%, 0 15px)'
                } as React.CSSProperties}
              >
                {/* Corner decor */}
                <div className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-cyan-400" />
                <div className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-cyan-400" />

                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 mb-1">
                    <User size={14} className="text-cyan-400" />
                    <span className="text-[10px] font-mono text-cyan-500 uppercase tracking-widest">Pilot Configuration</span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-black tracking-tighter text-white uppercase italic drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]">
                    Vishwa Patel
                  </h1>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-cyan-400 shadow-[0_0_5px_#22d3ee] animate-pulse" />
                    <span className="text-[10px] font-mono text-cyan-300 uppercase tracking-[0.2em] drop-shadow-[0_0_5px_rgba(6,182,212,0.8)]">
                      AI and Robotics Engineer
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="hidden md:block fixed top-6 right-6 z-30 pointer-events-none">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="relative px-6 py-4 border border-cyan-500/50 bg-transparent backdrop-blur-sm"
                style={{
                  clipPath: 'polygon(0 0, calc(100% - 15px) 0, 100% 15px, 100% 100%, 15px 100%, 0 calc(100% - 15px))'
                } as React.CSSProperties}
              >
                {/* Corner decor */}
                <div className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-cyan-400" />
                <div className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-cyan-400" />

                <div className="flex flex-col gap-1 items-end">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono text-cyan-500 uppercase tracking-widest">System Status</span>
                    <Clock size={14} className="text-cyan-400" />
                  </div>
                  <div className="text-2xl md:text-3xl font-mono tracking-wider text-white drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]">
                    <SystemTime />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-cyan-300 uppercase tracking-[0.2em]">
                      Neural Engine Linked
                    </span>
                    <div className="w-1.5 h-1.5 bg-green-400 shadow-[0_0_5px_#4ade80] rounded-full" />
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Hints */}
      <AnimatePresence>
        {!booting && showControls && !selectedPlanet && isStarted && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-30 flex gap-8 pointer-coarse:hidden"
          >
            <div className="flex items-center gap-2 text-[10px] font-mono text-cyan-500/60 uppercase tracking-widest">
              <Move size={14} />
              <span>WASD to Move</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-cyan-500/60 uppercase tracking-widest">
              <span className="border border-cyan-500/40 px-1 rounded">SPACE</span>
              <span>Explore</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
