/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { 
  Search, Sparkles, Lock, CheckCircle2, Info, ArrowRight, 
  ArrowLeft, RotateCcw, Timer, BookOpen, Brain, Play, 
  Pause, Square, Trash2, EyeOff, Zap
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { GoogleGenAI, Type } from "@google/genai";

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type AppMode = 'decision' | 'timer' | 'reader';

interface DecisionResult {
  answer: string;
  justification: string;
}

const LOCK_DURATION = 5 * 60 * 1000;

// --- Components ---

function StarField({ isVisible }: { isVisible: boolean }) {
  const [stars, setStars] = useState<{ id: number, left: string, size: string, duration: string, delay: string }[]>([]);

  useEffect(() => {
    const newStars = Array.from({ length: 50 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: `${Math.random() * 2 + 1}px`,
      duration: `${Math.random() * 10 + 10}s`,
      delay: `${Math.random() * 10}s`,
    }));
    setStars(newStars);
  }, []);

  return (
    <div className="stars-container">
      <AnimatePresence>
        {isVisible && stars.map((star) => (
          <motion.div
            key={star.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="star"
            style={{
              left: star.left,
              width: star.size,
              height: star.size,
              animationDuration: star.duration,
              animationDelay: star.delay,
              boxShadow: '0 0 10px rgba(255, 255, 255, 0.5)',
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ModeSwitcher({ activeMode, setMode }: { activeMode: AppMode, setMode: (m: AppMode) => void }) {
  const modes: { id: AppMode, icon: any, label: string }[] = [
    { id: 'decision', icon: Brain, label: 'The Engine' },
    { id: 'timer', icon: Timer, label: 'The Timer' },
    { id: 'reader', icon: BookOpen, label: 'The Reader' },
  ];

  return (
    <nav className="fixed top-4 md:top-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 p-1 glass rounded-full max-w-[90vw] md:max-w-none overflow-x-auto no-scrollbar">
      {modes.map((m) => {
        const Icon = m.icon;
        const isActive = activeMode === m.id;
        return (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`
              relative flex items-center gap-2 px-3 md:px-4 py-2 rounded-full text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all whitespace-nowrap
              ${isActive ? 'text-white' : 'text-white/40 hover:text-white/60'}
            `}
          >
            {isActive && (
              <motion.div
                layoutId="active-mode"
                className="absolute inset-0 bg-white/10 rounded-full"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <Icon className="w-3 h-3 md:w-3.5 md:h-3.5" />
            <span className={isActive ? 'block' : 'hidden md:block'}>{m.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function FocusTimer() {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [task, setTask] = useState('');
  const [isFlowMode, setIsFlowMode] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((t) => t - 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isActive, timeLeft]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(25 * 60);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`w-full max-w-md mx-auto transition-all duration-1000 ${isFlowMode ? 'scale-105 md:scale-110' : ''}`}
    >
      <div className="glass p-6 md:p-8 rounded-[32px] md:rounded-[40px] border-dashed border-white/20 relative overflow-hidden">
        <div className="absolute top-4 right-6 flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-red-500 animate-pulse' : 'bg-white/20'}`} />
          <span className="text-[10px] uppercase tracking-widest font-mono opacity-40">
            {isActive ? 'Live' : 'Standby'}
          </span>
        </div>

        <div className="text-center mb-6 md:mb-8 mt-4">
          <h2 className="text-6xl md:text-7xl font-mono tracking-tighter mb-2 text-glow">
            {formatTime(timeLeft)}
          </h2>
          <p className="text-[10px] uppercase tracking-[0.5em] opacity-30 font-mono">Deep Work Cycle</p>
        </div>

        <div className="space-y-6">
          <div className="relative">
            <input
              type="text"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="What is your one thing?"
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-center focus:outline-none focus:ring-1 focus:ring-white/20 transition-all placeholder:text-white/10 text-sm md:text-base"
            />
          </div>

          <div className="flex justify-center gap-4">
            <button
              onClick={toggleTimer}
              className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-white text-black flex items-center justify-center hover:bg-orange-500 hover:text-white transition-all"
            >
              {isActive ? <Pause className="w-5 h-5 md:w-6 md:h-6" /> : <Play className="w-5 h-5 md:w-6 md:h-6 ml-1" />}
            </button>
            <button
              onClick={resetTimer}
              className="w-12 h-12 md:w-14 md:h-14 rounded-full glass flex items-center justify-center hover:bg-white/10 transition-all"
            >
              <RotateCcw className="w-4 h-4 md:w-5 md:h-5" />
            </button>
          </div>

          <div className="pt-6 border-t border-white/5 flex justify-between items-center">
            <button 
              onClick={() => setIsFlowMode(!isFlowMode)}
              className={`flex items-center gap-2 text-[10px] uppercase tracking-widest transition-all ${isFlowMode ? 'text-orange-500' : 'opacity-40 hover:opacity-100'}`}
            >
              <Zap className="w-3 h-3" /> Flow Mode
            </button>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-1 h-4 bg-white/10 rounded-full overflow-hidden">
                  <div className="w-full h-1/2 bg-white/20" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {isFlowMode && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[-1]"
        />
      )}
    </motion.div>
  );
}

function ReaderDisplay({ text, onReset }: { text: string, onReset: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    container: containerRef
  });
  
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <motion.div 
      key="reader"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative flex-1 flex flex-col h-full overflow-hidden"
    >
      {/* Progress Bar */}
      <div className="absolute top-0 left-0 w-full h-1 bg-white/5 z-20">
        <motion.div 
          style={{ scaleX }}
          className="h-full bg-orange-500 origin-left"
        />
      </div>

      <div 
        ref={containerRef}
        className="flex-1 overflow-y-auto px-4 md:px-8 py-20 md:py-32 scrollbar-hide mask-reader"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 40%, black 60%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 40%, black 60%, transparent 100%)'
        }}
      >
        <div className="max-w-xl mx-auto">
          <p className="text-xl md:text-3xl leading-[2] font-serif opacity-80 whitespace-pre-wrap">
            {text}
          </p>
          <div className="h-[40vh]" /> {/* Spacer for bottom scroll */}
          <div className="flex justify-center py-20">
            <button
              onClick={onReset}
              className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] opacity-40 hover:opacity-100 transition-all"
            >
              <Trash2 className="w-4 h-4" /> Self Destruct
            </button>
          </div>
        </div>
      </div>
      
      <div className="absolute top-0 left-0 w-full h-20 md:h-32 bg-gradient-to-b from-[#050505] to-transparent pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-20 md:h-32 bg-gradient-to-t from-[#050505] to-transparent pointer-events-none" />
    </motion.div>
  );
}

function FocusReader() {
  const [text, setText] = useState('');
  const [isReading, setIsReading] = useState(false);

  const handleStart = () => {
    if (text.trim()) setIsReading(true);
  };

  const handleReset = () => {
    setIsReading(false);
    setText('');
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-3xl mx-auto h-[70vh] md:h-[60vh] flex flex-col"
    >
      <AnimatePresence mode="wait">
        {!isReading ? (
          <motion.div 
            key="input"
            exit={{ opacity: 0, scale: 0.95 }}
            className="glass p-6 md:p-8 rounded-[32px] md:rounded-[40px] flex-1 flex flex-col shadow-2xl relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
            
            <div className="flex items-center gap-3 mb-4 md:mb-6 opacity-40 relative z-10">
              <EyeOff className="w-4 h-4" />
              <span className="text-[10px] uppercase tracking-[0.3em] font-mono">Burn After Reading Mode</span>
            </div>
            
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the text you need to focus on..."
              className="flex-1 bg-transparent border-none resize-none focus:outline-none text-base md:text-lg leading-relaxed placeholder:text-white/10 relative z-10"
            />
            
            <div className="mt-6 flex justify-end relative z-10">
              <button
                onClick={handleStart}
                disabled={!text.trim()}
                className="bg-white text-black px-6 md:px-8 py-2.5 md:py-3 rounded-full font-medium hover:bg-orange-500 hover:text-white transition-all disabled:opacity-20 text-sm md:text-base"
              >
                Focus In
              </button>
            </div>
          </motion.div>
        ) : (
          <ReaderDisplay text={text} onReset={handleReset} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// --- Main App ---

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [mode, setMode] = useState<AppMode>('decision');
  const [query, setQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState('');
  const [result, setResult] = useState<DecisionResult | null>(null);
  const [isCommitted, setIsCommitted] = useState(false);
  const [lockTimeRemaining, setLockTimeRemaining] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Decision Engine Logic (Persisted)
  useEffect(() => {
    const savedCommit = localStorage.getItem('focus_committed');
    const savedLockEnd = localStorage.getItem('focus_lock_end');
    const savedResult = localStorage.getItem('focus_result');

    if (savedCommit === 'true' && savedLockEnd && savedResult) {
      const lockEnd = parseInt(savedLockEnd, 10);
      const now = Date.now();
      if (now < lockEnd) {
        setIsCommitted(true);
        setResult(JSON.parse(savedResult));
        setLockTimeRemaining(Math.ceil((lockEnd - now) / 1000));
      } else {
        localStorage.removeItem('focus_committed');
        localStorage.removeItem('focus_lock_end');
        localStorage.removeItem('focus_result');
      }
    }
  }, []);

  useEffect(() => {
    if (isCommitted && lockTimeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setLockTimeRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsCommitted(false);
            localStorage.removeItem('focus_committed');
            localStorage.removeItem('focus_lock_end');
            localStorage.removeItem('focus_result');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isCommitted, lockTimeRemaining]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleDecide = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalysisStep('Consulting the engine...');
    
    const steps = ['Analyzing variables...', 'Eliminating doubt...', 'Synthesizing path...', 'Finalizing decision...'];
    let stepIdx = 0;
    const stepInterval = setInterval(() => {
      setAnalysisStep(steps[stepIdx % steps.length]);
      stepIdx++;
    }, 2000);

    try {
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Decision timeout')), 25000));
      const apiPromise = ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `User Dilemma: "${query}"`,
        config: { 
          systemInstruction: `You are "Focus: The Decision Engine". Your sole purpose is to eliminate choice paralysis.
          When given a query with multiple options or a dilemma, you MUST choose exactly ONE path.
          NEVER say "it depends", "both are good", or "the choice is yours".
          Provide a definitive, bold "answer" and a deeply specific "justification" (3-4 sentences).
          The justification must use psychological or practical reasoning to explain why this specific choice is superior for the user's growth or efficiency.
          Maintain a wise, decisive, and slightly opinionated mentor tone.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING, description: "The definitive one-word or short phrase decision." },
              justification: { type: Type.STRING, description: "The detailed reasoning for the decision." }
            },
            required: ["answer", "justification"]
          }
        }
      });

      const response = await Promise.race([apiPromise, timeoutPromise]) as any;
      const text = response.text?.trim();
      if (!text) throw new Error('Empty response');
      setResult(JSON.parse(text));
    } catch (error) {
      console.error("Decision Engine Error:", error);
      setResult({
        answer: "Take Action Now.",
        justification: "The decision space is currently clouded, but your intuition already knows the answer. Stop searching for external validation and move forward with the first path that came to your mind."
      });
    } finally {
      clearInterval(stepInterval);
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  const handleCommit = () => {
    setIsCommitted(true);
    const lockEnd = Date.now() + LOCK_DURATION;
    setLockTimeRemaining(LOCK_DURATION / 1000);
    localStorage.setItem('focus_committed', 'true');
    localStorage.setItem('focus_lock_end', lockEnd.toString());
    localStorage.setItem('focus_result', JSON.stringify(result));
    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#ff4e00', '#ffffff', '#0078ff'] });
  };

  useEffect(() => {
    // Background loading sequence
    const timer = setTimeout(() => setIsLoaded(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-6 font-sans selection:bg-orange-500/30 overflow-hidden">
      <div className="atmosphere" />
      <StarField isVisible={isLoaded} />
      
      <ModeSwitcher activeMode={mode} setMode={setMode} />

      <main className="w-full max-w-4xl z-10 pt-24 md:pt-20">
        <AnimatePresence mode="wait">
          {mode === 'decision' && (
            <motion.div
              key="decision-mode"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="w-full max-w-2xl mx-auto"
            >
              {!result ? (
                <motion.div className="glass p-6 md:p-12 rounded-[32px] md:rounded-[40px] shadow-2xl relative overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-tr from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                  <h2 className="text-2xl md:text-4xl font-serif mb-6 md:mb-8 text-center leading-tight tracking-tight">
                    What are you struggling <br /> to decide?
                  </h2>
                  <form onSubmit={handleDecide} className="relative">
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Should I go for a run or read a book?"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 md:py-5 px-5 md:px-6 pl-12 md:pl-14 text-base md:text-lg focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all placeholder:text-white/20"
                      autoFocus
                    />
                    <Search className="absolute left-4 md:left-5 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-white/30" />
                    <button
                      type="submit"
                      disabled={!query.trim() || isAnalyzing}
                      className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 bg-white text-black p-2 md:p-2.5 rounded-xl hover:bg-orange-500 hover:text-white transition-all disabled:opacity-50 group"
                    >
                      {isAnalyzing ? <RotateCcw className="w-4 h-4 md:w-5 md:h-5 animate-spin" /> : <ArrowRight className="w-4 h-4 md:w-5 md:h-5 group-hover:translate-x-0.5 transition-transform" />}
                    </button>
                  </form>
                  {isAnalyzing && (
                    <div className="mt-6 flex flex-col items-center gap-3">
                      <div className="flex gap-1">
                        {[0, 1, 2].map(i => <motion.div key={i} animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} className="w-1.5 h-1.5 rounded-full bg-orange-500" />)}
                      </div>
                      <span className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-mono">{analysisStep}</span>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.section className="flex flex-col items-center text-center">
                  <figure className="glass p-8 md:p-20 rounded-[40px] md:rounded-[60px] w-full relative group overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-tr from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                    <motion.span className="text-[10px] uppercase tracking-[0.3em] mb-4 md:mb-6 block opacity-40 relative z-10">The Engine Has Spoken</motion.span>
                    <h3 className="text-4xl md:text-7xl lg:text-8xl font-serif font-bold mb-6 md:mb-8 text-glow leading-tight relative z-10">{result.answer}</h3>
                    <div className="max-w-md mx-auto relative z-10">
                      <p className="text-base md:text-xl text-white/60 font-serif italic leading-relaxed">"{result.justification}"</p>
                    </div>
                    {!isCommitted ? (
                      <div className="mt-8 md:mt-12 flex flex-col items-center gap-4 relative z-10">
                        <button onClick={handleCommit} className="bg-white text-black px-8 md:px-10 py-3 md:py-4 rounded-full font-medium text-base md:text-lg hover:bg-orange-500 hover:text-white transition-all flex items-center gap-2">I Commit <CheckCircle2 className="w-5 h-5" /></button>
                        <div className="flex items-center gap-6 mt-2">
                          <button onClick={() => setResult(null)} className="text-white/30 hover:text-white/60 transition-colors text-[10px] md:text-sm uppercase tracking-widest flex items-center gap-2 group"><ArrowLeft className="w-3 h-3 md:w-4 md:h-4 group-hover:-translate-x-1 transition-transform" /> Return</button>
                          <button onClick={() => handleDecide()} className="text-white/30 hover:text-white/60 transition-colors text-[10px] md:text-sm uppercase tracking-widest flex items-center gap-2 group"><RotateCcw className="w-3 h-3 md:w-4 md:h-4 group-hover:rotate-[-45deg] transition-transform" /> Re-analyze</button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-8 md:mt-12 p-4 md:p-6 rounded-2xl md:rounded-3xl bg-orange-500/10 border border-orange-500/20 flex flex-col items-center gap-2 md:gap-3 relative z-10">
                        <div className="flex items-center gap-2 text-orange-500 font-medium text-sm md:text-base"><Lock className="w-4 h-4" /><span>Decision Locked</span></div>
                        <div className="text-2xl md:text-3xl font-mono tracking-tighter">{formatTime(lockTimeRemaining)}</div>
                      </div>
                    )}
                  </figure>
                </motion.section>
              )}
            </motion.div>
          )}

          {mode === 'timer' && <FocusTimer key="timer-mode" />}
          {mode === 'reader' && <FocusReader key="reader-mode" />}
        </AnimatePresence>
      </main>

      <footer className="fixed bottom-4 md:bottom-8 left-0 w-full px-6 flex flex-col md:flex-row items-center justify-between gap-4 z-10 pointer-events-none">
        <div className="flex flex-col items-center md:items-start">
          <span className="text-[10px] uppercase tracking-[0.4em] opacity-20 font-mono">Created By</span>
          <span className="text-xs font-serif tracking-widest opacity-40 uppercase">Youssef Benamor</span>
        </div>
        
        <div className="flex flex-col items-center md:items-end text-center md:text-right pointer-events-auto">
          <span className="text-[10px] uppercase tracking-[0.2em] opacity-20 font-mono mb-1">Support & Feedback</span>
          <p className="text-[10px] opacity-30 hover:opacity-100 transition-opacity cursor-default">
            For feedback or questions, contact the owner <span className="text-white/60">Youssef Benamor</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
