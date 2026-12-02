import React from "react";

export function MediCareLogo({ size, className = "", style = {} }) {
  const dimensions = size
    ? { width: size, height: size }
    : { width: "100%", height: "100%" };

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{
        display: "block",
        flexShrink: 0,
        ...dimensions,
        ...style,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="mc-logo-bg"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="52%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>

        <linearGradient
          id="mc-pulse-line"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="0%"
        >
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="50%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>

        <filter
          id="mc-cross-shadow"
          x="-15%"
          y="-15%"
          width="130%"
          height="130%"
        >
          <feDropShadow
            dx="0"
            dy="1.5"
            stdDeviation="1.8"
            floodColor="#0f172a"
            floodOpacity="0.24"
          />
        </filter>
      </defs>

      {/* Rounded Squircle Container */}
      <rect width="64" height="64" rx="16" fill="url(#mc-logo-bg)" />

      {/* Glossy Bevel Border */}
      <rect
        x="0.75"
        y="0.75"
        width="62.5"
        height="62.5"
        rx="15.25"
        fill="none"
        stroke="rgba(255, 255, 255, 0.24)"
        strokeWidth="1.5"
      />

      {/* Healthcare Cross */}
      <g filter="url(#mc-cross-shadow)">
        <rect
          x="25.5"
          y="11"
          width="13"
          height="42"
          rx="6.5"
          fill="#ffffff"
        />
        <rect
          x="11"
          y="25.5"
          width="42"
          height="13"
          rx="6.5"
          fill="#ffffff"
        />
      </g>

      {/* Vital Heartbeat / ECG Pulse Line */}
      <path
        d="M13 32h9.5l3.5-8 5.5 16 4.5-12 3.5 4h11.5"
        stroke="url(#mc-pulse-line)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* AI Sparkle Star (Intelligence Node) */}
      <path
        d="M49 9 Q49 14 44 14 Q49 14 49 19 Q49 14 54 14 Q49 14 49 9Z"
        fill="#38bdf8"
      />
      <circle cx="49" cy="14" r="1.2" fill="#ffffff" />

      {/* Precision Node Accent */}
      <circle cx="16" cy="48" r="2" fill="rgba(255, 255, 255, 0.6)" />
      <circle cx="16" cy="48" r="1" fill="#ffffff" />
    </svg>
  );
}

export default MediCareLogo;
