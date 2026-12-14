import { useMemo } from "react";

// Zonas del area (layout aprobado). "mat" = zona de piso con cajas; "mesa" = bloque solido.
const Z = [
  { name: "Pendiente Reparacion", color: "#FCD34D", x0: 9, y0: 0, x1: 12, y1: 3, tipo: "mat" },
  { name: "Mesa 2", color: "#60A5FA", x0: 0.5, y0: 5, x1: 2, y1: 7.5, tipo: "mesa" },
  { name: "Descarte", color: "#F87171", x0: 2.5, y0: 5, x1: 5.5, y1: 7.5, tipo: "mat" },
  { name: "Finalizado", color: "#34D399", x0: 6, y0: 5, x1: 9, y1: 7.5, tipo: "mat" },
  { name: "Bin 1", color: "#94A3B8", x0: 0.5, y0: 0, x1: 2, y1: 1.5, tipo: "mesa" },
  { name: "Bin 2", color: "#94A3B8", x0: 0.5, y0: 1.5, x1: 2, y1: 3, tipo: "mesa" },
  { name: "Bin 3", color: "#94A3B8", x0: 0.5, y0: 3, x1: 2, y1: 4.5, tipo: "mesa" },
  { name: "Mesa 1", color: "#60A5FA", x0: 3, y0: 0, x1: 8, y1: 1.5, tipo: "mesa" },
];

// Colores de las cajas (naranja = reparacion, blanco = ensamblaje; azul = terminada/empacada)
const COL = { rep: "#FB923C", ens: "#F8FAFC", repBox: "#3B82F6", ensBox: "#FFFFFF" };

// Etiquetas colocadas por el usuario (posicion, rotacion y tamano).
const LABELS = [
  { name: "Pendiente", x: 10.35, y: -0.5, rot: 30, size: 11 },
  { name: "Mesa 1", x: 4.84, y: 0.02, rot: 30, size: 11 },
  { name: "Mesa 2", x: 0.35, y: 5.39, rot: -30, size: 9 },
  { name: "Bin 1", x: 0.52, y: -0.24, rot: 30, size: 7 },
  { name: "Bin 2", x: 0.56, y: 1.5, rot: 30, size: 8 },
  { name: "Bin 3", x: 0.64, y: 3.12, rot: 30, size: 9 },
  { name: "Descarte", x: 4.08, y: 8.02, rot: 30, size: 9 },
  { name: "Finalizado", x: 7.52, y: 8.07, rot: 30, size: 9 },
];
const LABEL_COLOR = {
  "Pendiente": "#7a5410", "Mesa 1": "#1e4e8c", "Mesa 2": "#1e4e8c",
  "Bin 1": "#475569", "Bin 2": "#475569", "Bin 3": "#475569",
  "Descarte": "#9a3030", "Finalizado": "#146c3f",
};

// Rutas de flujo pintadas en el piso (colocadas por el usuario).
const RUTAS = [
  [{ x: 10.58, y: 8.14 }, { x: 10.36, y: 2.9 }],
  [{ x: 8.9, y: 1.03 }, { x: 5.11, y: 1.22 }],
  [{ x: 5.05, y: 1.16 }, { x: 5.43, y: 3.02 }],
  [{ x: 5.28, y: 2.9 }, { x: 7.34, y: 4.77 }],
  [{ x: 5.29, y: 2.95 }, { x: 3.86, y: 4.82 }],
];
const RUTA_COL = "#1e5aa8";

const SH = (hex, k) => {
  const n = parseInt(hex.slice(1), 16),
    f = (c) => Math.max(0, Math.min(255, Math.round(c * k)));
  return "#" + [16, 8, 0].map((s) => f((n >> s) & 255).toString(16).padStart(2, "0")).join("");
};

function maker(u) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const P = (x, y, z = 0) => {
    const sx = (x - y) * u * 0.866, sy = (x + y) * u * 0.5 - z * u;
    minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
    minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
    return [sx, sy];
  };
  const poly = (p, f, e = "") => `<polygon points="${p.map((q) => q.join(",")).join(" ")}" fill="${f}" ${e}/>`;
  const quad = (a, b, c, d, z, f, e = "") => poly([P(a, b, z), P(c, b, z), P(c, d, z), P(a, d, z)], f, e);
  const block = (x, y, z, s, h, c, sy = s, stud = true) => {
    const t = poly([P(x, y, z + h), P(x + s, y, z + h), P(x + s, y + sy, z + h), P(x, y + sy, z + h)], c, 'stroke="rgba(255,255,255,.4)" stroke-width=".7"');
    const r = poly([P(x + s, y, z), P(x + s, y + sy, z), P(x + s, y + sy, z + h), P(x + s, y, z + h)], SH(c, 0.78));
    const l = poly([P(x, y + sy, z), P(x + s, y + sy, z), P(x + s, y + sy, z + h), P(x, y + sy, z + h)], SH(c, 0.6));
    let st = "";
    if (stud) { const [sx, syy] = P(x + s / 2, y + sy / 2, z + h); st = `<ellipse cx="${sx}" cy="${syy - 1}" rx="${s * u * 0.2}" ry="${s * u * 0.11}" fill="${SH(c, 1.08)}"/>`; }
    return r + l + t + st;
  };
  const wrap = (b) => {
    const pad = 15, w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
    return `<svg viewBox="${minX - pad} ${minY - pad} ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
  };
  return { P, poly, quad, block, wrap };
}

function fill(m, x0, y0, x1, y1, list, s, h, pad = 0.4) {
  let r = "";
  const cols = Math.max(1, Math.floor((x1 - x0 - pad) / (s + 0.12)));
  const per = cols * Math.max(1, Math.floor((y1 - y0 - pad) / (s + 0.12)));
  list.forEach((c, i) => {
    const L = Math.floor(i / per), j = i % per, rr = Math.floor(j / cols), cc = j % cols;
    r += m.block(x0 + pad + cc * (s + 0.12), y0 + pad + rr * (s + 0.12), L * h, s, h, c);
  });
  return r;
}

function buildScene(counts) {
  const cap = (n) => Math.max(0, Math.min(Math.floor(n || 0), 36));
  const m = maker(24);
  let s =
    m.poly([m.P(-0.3, 8.3, -0.3), m.P(12.3, 8.3, -0.3), m.P(12.3, 8.3, 0), m.P(-0.3, 8.3, 0)], "#D8CEBB") +
    m.poly([m.P(12.3, -0.3, -0.3), m.P(12.3, 8.3, -0.3), m.P(12.3, 8.3, 0), m.P(12.3, -0.3, 0)], "#C7BBA3") +
    m.quad(-0.3, -0.3, 12.3, 8.3, 0, "#F3EEE2");
  const ordered = [...Z].sort((a, b) => a.x0 + a.y0 - (b.x0 + b.y0));
  let labels = "";
  ordered.forEach((z) => {
    const c = z.color, isMesa = z.name.startsWith("Mesa");
    const disp = z.name.replace("Pendiente Reparacion", "Pendiente");
    if (z.tipo === "mesa") {
      const h = isMesa ? 0.95 : 0.75;
      s += m.quad(z.x0 - 0.1, z.y0 - 0.1, z.x1 + 0.1, z.y1 + 0.1, 0.02, SH(isMesa ? "#60A5FA" : c, 0.9));
      s += m.block(z.x0, z.y0, 0, z.x1 - z.x0, h, c, z.y1 - z.y0, false);
    } else {
      s += m.quad(z.x0, z.y0, z.x1, z.y1, 0.02, SH(c, 0.85)) + m.quad(z.x0 + 0.12, z.y0 + 0.12, z.x1 - 0.12, z.y1 - 0.12, 0.04, c);
      let list = [];
      if (/Pendiente/i.test(z.name)) list = Array(cap(counts.pendientes)).fill(COL.rep);
      else if (/Finaliz/i.test(z.name)) list = Array(cap(counts.terminadas)).fill(COL.repBox);
      else if (/Descarte/i.test(z.name)) list = Array(cap(counts.descartes)).fill(COL.rep);
      if (/Finaliz/i.test(z.name)) {
        s += m.quad(z.x0 + 0.25, z.y0 + 0.25, z.x1 - 0.25, z.y1 - 0.25, 0.05, "#D4A373");
        s += fill(m, z.x0, z.y0, z.x1, z.y1, list, 0.56, 0.56);
      } else {
        s += fill(m, z.x0, z.y0, z.x1, z.y1, list, 0.54, 0.46);
      }
    }
  });
  RUTAS.forEach((pts) => {
    if (pts.length < 2) return;
    const P = pts.map((p) => m.P(p.x, p.y, 0.06));
    const d = "M" + P.map((q) => q[0] + " " + q[1]).join(" L ");
    s += `<path d="${d}" fill="none" stroke="${RUTA_COL}" stroke-opacity="0.16" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="${d}" fill="none" stroke="${RUTA_COL}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 11"><animate attributeName="stroke-dashoffset" values="13;0" dur="0.7s" repeatCount="indefinite"/></path>`;
    const a = P[P.length - 2], b = P[P.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hl = 10;
    s += `<polygon points="${b[0]},${b[1]} ${b[0] - hl * Math.cos(ang - 0.42)},${b[1] - hl * Math.sin(ang - 0.42)} ${b[0] - hl * Math.cos(ang + 0.42)},${b[1] - hl * Math.sin(ang + 0.42)}" fill="${RUTA_COL}"/>`;
  });
  LABELS.forEach((l) => {
    const [lx, ly] = m.P(l.x, l.y, 0.1);
    const col = LABEL_COLOR[l.name] || "#334155";
    labels += `<text x="${lx}" y="${ly + l.size * 0.34}" font-size="${l.size}" font-weight="800" fill="${col}" text-anchor="middle" transform="rotate(${l.rot} ${lx} ${ly})" paint-order="stroke" stroke="#ffffff" stroke-width="3" stroke-linejoin="round" font-family="Inter, sans-serif">${l.name}</text>`;
  });
  s += labels;
  return m.wrap(s);
}

export default function Area3D({ pendientes = 0, terminadas = 0, descartes = 0 }) {
  const svg = useMemo(
    () => buildScene({ pendientes, terminadas, descartes }),
    [pendientes, terminadas, descartes]
  );
  return (
    <div
      style={{ width: "100%", aspectRatio: "12 / 6.6", borderRadius: 10, background: "linear-gradient(#fff,#f3f6f9)" }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
