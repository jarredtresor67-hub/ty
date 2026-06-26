import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Layla from "@/components/Layla";

/**
 * Confetti burst — gold + violet particles for celebration moments.
 */
export function ConfettiBurst({ trigger, duration = 3000 }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (trigger) {
      setActive(true);
      const t = setTimeout(() => setActive(false), duration);
      return () => clearTimeout(t);
    }
  }, [trigger, duration]);

  if (!active) return null;
  const particles = Array.from({ length: 40 });
  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden" data-testid="confetti">
      {particles.map((_, i) => {
        const colors = ["#7C3AED", "#D4AF37", "#A78BFA", "#FBBF24", "#6D28D9"];
        const c = colors[i % colors.length];
        const x = Math.random() * 100;
        const delay = Math.random() * 0.5;
        const dur = 2 + Math.random() * 1.5;
        return (
          <motion.span
            key={i}
            initial={{ x: `${x}vw`, y: -20, opacity: 1, rotate: 0 }}
            animate={{ y: "110vh", rotate: 720 + Math.random() * 720, opacity: [1, 1, 0] }}
            transition={{ duration: dur, delay, ease: "linear" }}
            className="absolute block rounded-sm"
            style={{ width: 8 + Math.random() * 6, height: 12 + Math.random() * 6, background: c }}
          />
        );
      })}
    </div>
  );
}

/**
 * LevelUpModal — premium animated overlay when user gains a level.
 */
export function LevelUpModal({ open, levelInfo, onClose }) {
  useEffect(() => {
    if (open) {
      const t = setTimeout(onClose, 6000);
      return () => clearTimeout(t);
    }
  }, [open, onClose]);
  if (!levelInfo?.current) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] bg-ink-900/80 backdrop-blur-md flex items-center justify-center p-6"
          onClick={onClose}
          data-testid="levelup-modal"
        >
          <motion.div
            initial={{ scale: 0.5, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 250, damping: 18 }}
            className="bg-gradient-to-br from-ink-800 to-brand-900 rounded-3xl p-10 text-center max-w-md w-full border border-gold-500/50 shadow-gold-glow relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-aurora opacity-40 pointer-events-none" />
            <div className="relative">
              <p className="small-caps text-gold-400">Vous changez de palier</p>
              <div className="my-6 inline-block">
                <Layla state="celebration" size={180} float />
              </div>
              <div className="text-6xl mb-2">{levelInfo.current.icon}</div>
              <h2 className="font-heading text-4xl font-semibold text-white">Niveau {levelInfo.current.level}</h2>
              <p className="font-heading text-2xl text-gold-400 italic mt-2">"{levelInfo.current.name}"</p>
              {levelInfo.next && (
                <p className="text-sm text-stone-300 mt-4">
                  Prochain palier dans <span className="font-mono text-gold-400">{levelInfo.xp_to_next} XP</span> · {levelInfo.next.name}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * BadgeUnlockToast — small floating toast for new badge.
 */
export function BadgeUnlockToast({ badge, onDone }) {
  useEffect(() => {
    if (badge) {
      const t = setTimeout(onDone, 4000);
      return () => clearTimeout(t);
    }
  }, [badge, onDone]);
  return (
    <AnimatePresence>
      {badge && (
        <motion.div
          initial={{ x: 400, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 400, opacity: 0 }}
          transition={{ type: "spring", stiffness: 250, damping: 20 }}
          className="fixed top-20 right-6 z-[95] bg-gradient-to-br from-gold-100 to-brand-100 border-2 border-gold-500 rounded-2xl p-4 shadow-gold-glow max-w-xs"
          data-testid="badge-toast"
        >
          <div className="flex items-start gap-3">
            <div className="text-3xl">{badge.icon}</div>
            <div>
              <p className="small-caps text-brand-700">Badge débloqué</p>
              <p className="font-heading text-lg font-semibold text-ink-900">{badge.name}</p>
              <p className="text-xs text-stone-600">{badge.desc}</p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * XPGainFloater — "+25 XP" floating animation.
 */
export function XPGainFloater({ amount, trigger }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (trigger && amount > 0) {
      const id = Math.random();
      setItems((it) => [...it, { id, amount }]);
      const t = setTimeout(() => setItems((it) => it.filter((x) => x.id !== id)), 2000);
      return () => clearTimeout(t);
    }
  }, [trigger, amount]);
  return (
    <div className="fixed inset-0 pointer-events-none z-[95] flex items-center justify-center">
      <AnimatePresence>
        {items.map((it) => (
          <motion.div
            key={it.id}
            initial={{ y: 0, opacity: 0, scale: 0.8 }}
            animate={{ y: -120, opacity: [0, 1, 1, 0], scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2 }}
            className="absolute font-heading font-bold text-5xl text-gold-500"
            style={{ textShadow: "0 0 20px rgba(212,175,55,0.6), 0 2px 4px rgba(0,0,0,0.3)" }}
          >
            +{it.amount} XP
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/**
 * StreakBadge — small fire badge with day counter.
 */
export function StreakBadge({ days = 0 }) {
  if (!days) return null;
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 18 }}
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-bold shadow"
      data-testid="streak-badge"
    >
      <span>🔥</span> {days} {days > 1 ? "jours" : "jour"}
    </motion.div>
  );
}

/**
 * LevelProgressRing — circular progress with the current level badge.
 */
export function LevelProgressRing({ levelInfo, size = 120 }) {
  if (!levelInfo?.current) return null;
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const pct = levelInfo.progress_pct || 0;
  const offset = c - (pct / 100) * c;
  return (
    <div className="relative inline-block" style={{ width: size, height: size }} data-testid="level-ring">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EDE9FE" strokeWidth={8} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
        <defs>
          <linearGradient id="ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#D4AF37" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl">{levelInfo.current.icon}</span>
        <span className="text-xs font-medium text-stone-600 mt-0.5">N{levelInfo.current.level}</span>
      </div>
    </div>
  );
}
