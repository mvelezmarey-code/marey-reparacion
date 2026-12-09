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
      if (isMesa) s += m.block(z.x0 + 0.45, z.y0 + 0.45, h, 0.6, 0.5, COL.ens);
      const [lx, ly] = m.P((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, h);
      labels += `<text x="${lx}" y="${ly + 3}" font-size="7.5" font-weight="800" fill="${SH(c, 0.42)}" text-anchor="middle" font-family="Inter, sans-serif">${disp}</text>`;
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
      const [lx, ly] = m.P(z.x1 + 0.2, (z.y0 + z.y1) / 2, 0);
      labels += `<text x="${lx}" y="${ly + 4}" font-size="8.5" font-weight="800" fill="${SH(c, 0.5)}" text-anchor="start" font-family="Inter, sans-serif">${disp}</text>`;
    }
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
