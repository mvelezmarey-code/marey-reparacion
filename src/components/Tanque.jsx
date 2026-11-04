// Tanque de calentador que se llena según el progreso del batch.
// Uso: <Tanque hechas={14} total={40} />  o  <Tanque lleno />  (verde, 100%)
// No toca datos: solo dibuja. El agua ondea suave en loop.

const ESTILOS_ID = "marey-tanque-estilos";

function asegurarEstilos() {
  if (typeof document === "undefined") return;
  if (document.getElementById(ESTILOS_ID)) return;
  const s = document.createElement("style");
  s.id = ESTILOS_ID;
  s.textContent = `
    @keyframes mareyOla { from { transform: translateX(0); } to { transform: translateX(-48px); } }
    @keyframes mareyBurbuja { 0% { transform: translateY(0); opacity: .55; } 100% { transform: translateY(-70px); opacity: 0; } }
    @keyframes mareyNivel { from { transform: translateY(var(--desde, 0px)); } to { transform: translateY(0); } }
    .marey-ola { animation: mareyOla 3.2s linear infinite; }
    .marey-ola2 { animation: mareyOla 4.6s linear infinite reverse; opacity: .55; }
    .marey-burbuja { animation: mareyBurbuja 4s ease-in infinite; }
    .marey-burbuja.b2 { animation-delay: 1.3s; }
    .marey-burbuja.b3 { animation-delay: 2.4s; }
    .marey-agua { animation: mareyNivel .7s ease-out; }
  `;
  document.head.appendChild(s);
}

export default function Tanque({ hechas = 0, total = 0, lleno = false, width = 92, height = 140, mostrarPct = true }) {
  asegurarEstilos();

  const pct = lleno ? 100 : total > 0 ? Math.min(100, Math.max(0, Math.round((hechas / total) * 100))) : 0;

  // Geometría del tanque dentro del viewBox 120 x 190
  const TOP = 14, ALTO = 150, X = 18, ANCHO = 84;
  const nivelY = TOP + ALTO - (ALTO * pct) / 100; // y donde empieza el agua

  const aguaA = lleno ? "#5fd38d" : "#8cc4ff";
  const aguaB = lleno ? "#1e9e5a" : "#3b8be0";
  const borde = lleno ? "#5fd38d" : "rgba(255,255,255,0.7)";
  const gradId = lleno ? "mareyAguaVerde" : "mareyAguaAzul";
  const clipId = `mareyClip-${Math.round(width)}-${Math.round(height)}-${lleno ? 1 : 0}`;

  return (
    <svg viewBox="0 0 120 190" width={width} height={height} style={{ display: "block", flexShrink: 0 }} aria-label={`Tanque ${pct}%`}>
      <defs>
        <clipPath id={clipId}><rect x={X} y={TOP} width={ANCHO} height={ALTO} rx="22" /></clipPath>
        <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={aguaA} />
          <stop offset="1" stopColor={aguaB} />
        </linearGradient>
      </defs>

      {/* salida superior */}
      <rect x="46" y="4" width="28" height="12" rx="3" fill="rgba(255,255,255,0.35)" />
      {/* cuerpo */}
      <rect x={X} y={TOP} width={ANCHO} height={ALTO} rx="22" fill="rgba(255,255,255,0.08)" stroke={borde} strokeWidth="3" />

      {/* agua */}
      <g clipPath={`url(#${clipId})`}>
        <g className="marey-agua">
          <rect x={X} y={nivelY} width={ANCHO} height={TOP + ALTO - nivelY + 10} fill={`url(#${gradId})`} />
          {pct > 0 && pct < 100 && (
            <>
              <g className="marey-ola">
                <path d={`M${X - 48} ${nivelY + 2} q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 V${nivelY + 14} H${X - 48} Z`} fill={lleno ? "#7fe0a6" : "#a9d4ff"} opacity=".9" />
              </g>
              <g className="marey-ola2">
                <path d={`M${X - 48} ${nivelY + 5} q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 V${nivelY + 16} H${X - 48} Z`} fill="#ffffff" />
              </g>
            </>
          )}
          {pct > 15 && (
            <>
              <circle className="marey-burbuja" cx="42" cy={TOP + ALTO - 8} r="2.6" fill="#fff" />
              <circle className="marey-burbuja b2" cx="70" cy={TOP + ALTO - 4} r="2" fill="#fff" />
              <circle className="marey-burbuja b3" cx="56" cy={TOP + ALTO - 12} r="1.8" fill="#fff" />
            </>
          )}
        </g>
      </g>

      {/* marcas laterales */}
      <line x1="104" y1="52" x2="112" y2="52" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
      <line x1="104" y1="89" x2="112" y2="89" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
      <line x1="104" y1="126" x2="112" y2="126" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
      {/* patas */}
      <rect x="30" y="164" width="12" height="14" fill="rgba(255,255,255,0.35)" />
      <rect x="78" y="164" width="12" height="14" fill="rgba(255,255,255,0.35)" />

      {/* etiqueta */}
      <text x="60" y="56" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="2">MAREY</text>
      <rect x="38" y="62" width="44" height="2" fill="rgba(255,255,255,0.6)" />
      {lleno ? (
        <path d="M44 100 L56 112 L80 86" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        mostrarPct && (
          <text x="60" y="92" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff" fontFamily="Arial, Helvetica, sans-serif">{pct}%</text>
        )
      )}
    </svg>
  );
}
