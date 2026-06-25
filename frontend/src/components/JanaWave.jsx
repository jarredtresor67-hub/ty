import React from "react";
import { motion } from "framer-motion";

/**
 * JanaWave — abstract AI assistant visualizer.
 * NOT a cartoon. A clean, premium, concentric pulsing wave + bars.
 * Props:
 *  - size: px
 *  - active: boolean (animate)
 *  - tone: "light" | "dark"
 */
export default function JanaWave({ size = 160, active = false, tone = "light" }) {
  const isDark = tone === "dark";
  const ring = isDark ? "rgba(255,255,255,0.10)" : "rgba(194,65,12,0.10)";
  const dot = isDark ? "#F59E0B" : "#C2410C";
  const accent = isDark ? "#F59E0B" : "#064E3B";
  return (
    <div
      className="relative"
      style={{ width: size, height: size }}
      aria-hidden="true"
      data-testid="jana-wave"
    >
      {/* concentric rings */}
      {active && [0, 0.5, 1].map((d, i) => (
        <span
          key={i}
          className="absolute inset-0 rounded-full animate-pulse-ring"
          style={{ background: ring, animationDelay: `${d}s` }}
        />
      ))}
      <div
        className="absolute inset-0 rounded-full flex items-center justify-center"
        style={{
          background: isDark
            ? "radial-gradient(circle at 30% 30%, #1F2937 0%, #0C0A09 70%)"
            : "radial-gradient(circle at 30% 30%, #FFFFFF 0%, #FFF7ED 100%)",
          boxShadow: isDark
            ? "0 0 0 1px rgba(255,255,255,0.06), 0 30px 60px -20px rgba(0,0,0,0.6)"
            : "0 0 0 1px #E7E5E4, 0 30px 60px -25px rgba(194,65,12,0.25)",
        }}
      >
        {/* bars */}
        <div className="flex items-end gap-1.5" style={{ height: size * 0.4 }}>
          {[0.55, 0.85, 1, 0.7, 0.4, 0.8, 1, 0.6, 0.5].map((h, i) => (
            <motion.span
              key={i}
              className="rounded-full"
              style={{
                width: size * 0.035,
                height: `${h * 100}%`,
                background: i % 2 === 0 ? dot : accent,
              }}
              animate={active ? {
                scaleY: [h, h * 0.4 + Math.random() * 0.8, h],
              } : { scaleY: h }}
              transition={{ duration: 0.6 + i * 0.05, repeat: active ? Infinity : 0, ease: "easeInOut" }}
            />
          ))}
        </div>
      </div>
      {/* dot indicator */}
      <span
        className="absolute top-2 right-2 inline-block w-2 h-2 rounded-full"
        style={{ background: active ? "#10B981" : "#A8A29E", boxShadow: active ? "0 0 0 4px rgba(16,185,129,0.18)" : "none" }}
      />
    </div>
  );
}
