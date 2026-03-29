import { createContext, useContext, useState, useRef, useCallback, useEffect, type ReactNode } from "react";

export type UserProfile = "learning" | "social" | "entertainment" | null;

interface BehaviorData {
  scrollSpeed: number;
  clickCount: number;
  hoverHesitations: number;
  totalTimeMs: number;
  scrollDepth: number;
  fastUser: boolean;
  lastHoverPos: { x: number; y: number };
  sectionTimes: Record<string, number>;
}

interface ExperienceState {
  profile: UserProfile;
  setProfile: (p: UserProfile) => void;
  behavior: BehaviorData;
  started: boolean;
  setStarted: (s: boolean) => void;
  futurePath: string | null;
  setFuturePath: (p: string | null) => void;
  trackClick: () => void;
  trackHover: (x: number, y: number) => void;
  soundEnabled: boolean;
  setSoundEnabled: (s: boolean) => void;
  easterEggTriggered: boolean;
  setEasterEggTriggered: (e: boolean) => void;
  showEnding: boolean;
  setShowEnding: (s: boolean) => void;
  resetExperience: () => void;
  resetKey: number;
}

const defaultBehavior: BehaviorData = {
  scrollSpeed: 0,
  clickCount: 0,
  hoverHesitations: 0,
  totalTimeMs: 0,
  scrollDepth: 0,
  fastUser: false,
  lastHoverPos: { x: 0, y: 0 },
  sectionTimes: {},
};

const ExperienceContext = createContext<ExperienceState | null>(null);

export const useExperience = () => {
  const ctx = useContext(ExperienceContext);
  if (!ctx) throw new Error("useExperience must be inside ExperienceProvider");
  return ctx;
};

export const ExperienceProvider = ({ children }: { children: ReactNode }) => {
  const [profile, setProfile] = useState<UserProfile>(null);
  const [started, setStarted] = useState(false);
  const [futurePath, setFuturePath] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [easterEggTriggered, setEasterEggTriggered] = useState(false);
  const [showEnding, setShowEnding] = useState(false);
  const [behavior, setBehavior] = useState<BehaviorData>(defaultBehavior);
  const [resetKey, setResetKey] = useState(0);

  const startTimeRef = useRef(Date.now());
  const scrollSamples = useRef<number[]>([]);
  const lastScrollY = useRef(0);
  const lastScrollTime = useRef(Date.now());
  const rapidClickRef = useRef<number[]>([]);

  const resetExperience = useCallback(() => {
    setProfile(null);
    setStarted(false);
    setFuturePath(null);
    setEasterEggTriggered(false);
    setShowEnding(false);
    setBehavior(defaultBehavior);
    startTimeRef.current = Date.now();
    scrollSamples.current = [];
    lastScrollY.current = 0;
    lastScrollTime.current = Date.now();
    rapidClickRef.current = [];
    setResetKey(k => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Track scroll speed & depth
  useEffect(() => {
    const handleScroll = () => {
      const now = Date.now();
      const dt = now - lastScrollTime.current;
      if (dt > 0) {
        const speed = Math.abs(window.scrollY - lastScrollY.current) / (dt / 1000);
        scrollSamples.current.push(speed);
        if (scrollSamples.current.length > 50) scrollSamples.current.shift();
      }
      lastScrollY.current = window.scrollY;
      lastScrollTime.current = now;

      const depth = window.scrollY / (document.body.scrollHeight - window.innerHeight || 1);
      const avgSpeed = scrollSamples.current.length > 0
        ? scrollSamples.current.reduce((a, b) => a + b, 0) / scrollSamples.current.length
        : 0;

      setBehavior(prev => ({
        ...prev,
        scrollSpeed: avgSpeed,
        scrollDepth: Math.max(prev.scrollDepth, depth),
        fastUser: avgSpeed > 800,
        totalTimeMs: Date.now() - startTimeRef.current,
      }));
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Track time
  useEffect(() => {
    const interval = setInterval(() => {
      setBehavior(prev => ({ ...prev, totalTimeMs: Date.now() - startTimeRef.current }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const trackClick = useCallback(() => {
    const now = Date.now();
    rapidClickRef.current.push(now);
    rapidClickRef.current = rapidClickRef.current.filter(t => now - t < 3000);
    setBehavior(prev => ({ ...prev, clickCount: prev.clickCount + 1 }));
  }, []);

  const trackHover = useCallback((x: number, y: number) => {
    setBehavior(prev => ({
      ...prev,
      lastHoverPos: { x, y },
      hoverHesitations: prev.hoverHesitations + 1,
    }));
  }, []);

  // Easter egg: rapid clicks (10 in 3 seconds)
  useEffect(() => {
    if (rapidClickRef.current.length >= 10 && !easterEggTriggered) {
      setEasterEggTriggered(true);
    }
  }, [behavior.clickCount, easterEggTriggered]);

  return (
    <ExperienceContext.Provider value={{
      profile, setProfile,
      behavior,
      started, setStarted,
      futurePath, setFuturePath,
      trackClick, trackHover,
      soundEnabled, setSoundEnabled,
      easterEggTriggered, setEasterEggTriggered,
      showEnding, setShowEnding,
      resetExperience,
      resetKey,
    }}>
      {children}
    </ExperienceContext.Provider>
  );
};
