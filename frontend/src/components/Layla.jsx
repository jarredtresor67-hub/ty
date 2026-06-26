import React from "react";
import { motion } from "framer-motion";

/**
 * Layla — the violet feminine panther mascot for ELLIA.
 *
 * Props:
 *  - state: "welcome" | "encouragement" | "success" | "error" | "reflection" | "celebration" | "alert" | "recommendation"
 *  - size: number (px)
 *  - message: optional speech bubble text
 *  - bubblePosition: "right" | "bottom" | "none"
 *  - float: boolean (gentle float animation)
 */
const STATE_ANIMATIONS = {
  welcome:        { y: [0, -4, 0],  rotate: [0, 1, 0],   duration: 3.5 },
  encouragement:  { y: [0, -6, 0],  rotate: [-1, 1, -1], duration: 1.8 },
  success:        { y: [0, -10, 0], scale: [1, 1.05, 1], duration: 0.8 },
  error:          { y: [0, -2, 0],  rotate: [-2, 0, -2], duration: 2.5 },
  reflection:     { y: [0, -3, 0],  rotate: [1, -1, 1],  duration: 4 },
  celebration:    { y: [0, -14, 0], rotate: [-3, 3, -3], scale: [1, 1.08, 1], duration: 0.7 },
  alert:          { y: [0, -1, 0],  rotate: [0, 0, 0],   duration: 1.2 },
  recommendation: { y: [0, -4, 0],  rotate: [-1, 1, -1], duration: 3 },
};

export default function Layla({ state = "welcome", size = 180, message, bubblePosition = "right", float = true, className = "" }) {
  const src = `/mascot/${state}.png`;
  const anim = STATE_ANIMATIONS[state] || STATE_ANIMATIONS.welcome;

  return (
    <div className={`relative inline-flex items-center ${bubblePosition === "bottom" ? "flex-col" : "flex-row"} ${className}`} data-testid={`layla-${state}`}>
      <motion.div
        className="relative"
        style={{ width: size, height: size }}
        animate={float ? { y: anim.y, rotate: anim.rotate, scale: anim.scale || [1, 1, 1] } : { y: 0 }}
        transition={float ? { duration: anim.duration, repeat: Infinity, ease: "easeInOut" } : {}}
      >
        {/* glow ring for celebration / success */}
        {(state === "celebration" || state === "success") && (
          <div className="absolute inset-0 rounded-full pointer-events-none">
            {[0, 0.4, 0.8].map((d, i) => (
              <motion.span
                key={i}
                className="absolute inset-0 rounded-full"
                style={{ background: `radial-gradient(circle, rgba(212,175,55,0.35), transparent 60%)` }}
                animate={{ scale: [0.8, 1.5, 0.8], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 2, repeat: Infinity, delay: d }}
              />
            ))}
          </div>
        )}
        <img
          src={src}
          alt={`Layla ${state}`}
          className="w-full h-full object-contain relative z-10 drop-shadow-2xl"
          loading="lazy"
          onError={(e) => { e.target.style.opacity = "0.3"; }}
        />
      </motion.div>

      {message && bubblePosition !== "none" && (
        <SpeechBubble position={bubblePosition} state={state}>{message}</SpeechBubble>
      )}
    </div>
  );
}

function SpeechBubble({ position, state, children }) {
  const palette = {
    welcome: "bg-white border-brand-200 text-ink-900",
    encouragement: "bg-brand-50 border-brand-300 text-ink-900",
    success: "bg-gold-50 border-gold-400 text-ink-900",
    error: "bg-orange-50 border-orange-300 text-ink-900",
    reflection: "bg-stone-50 border-stone-300 text-ink-900",
    celebration: "bg-gradient-to-br from-gold-100 to-brand-100 border-gold-400 text-ink-900",
    alert: "bg-amber-50 border-amber-400 text-ink-900",
    recommendation: "bg-gradient-to-br from-brand-50 to-gold-50 border-brand-300 text-ink-900",
  }[state] || "bg-white border-stone-200 text-ink-900";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, x: position === "right" ? -10 : 0, y: position === "bottom" ? -10 : 0 }}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      transition={{ delay: 0.3, type: "spring", stiffness: 250, damping: 20 }}
      className={`relative max-w-xs p-4 rounded-2xl border-2 shadow-lg ${palette} ${position === "right" ? "ml-4" : "mt-4"}`}
    >
      {/* tail */}
      <span
        className={`absolute w-3 h-3 rotate-45 border ${palette.split(" ").filter((c) => c.includes("border-")).join(" ")} ${palette.split(" ").filter((c) => c.includes("bg-")).join(" ")}`}
        style={position === "right"
          ? { left: -8, top: "50%", transform: "translateY(-50%) rotate(45deg)", borderRight: 0, borderTop: 0 }
          : { top: -8, left: "50%", transform: "translateX(-50%) rotate(45deg)", borderBottom: 0, borderRight: 0 }}
      />
      <p className="text-sm leading-relaxed relative">{children}</p>
    </motion.div>
  );
}
