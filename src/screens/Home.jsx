import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Area3D from "../components/Area3D";

const NAVY = "#0f3d63";
const TEXT = "#10151c";
const MUTED = "#6b7685";
const LINE = "#edf0f4";
const SURF = "#f7f9fc";

const MEDALLA = [
  { bg: "#f0b429", fg: "#3a2a00" },
  { bg: "#e3e8ee", fg: TEXT },
  { bg: "#f1dcc6", fg: TEXT },
];

// Colores por etapa: mismos que las zonas del area 3D
const ETAPA = {
  pendiente: { bg: "#FEF6D9", fg: "#854D0E" },
  terminada: { bg: "#e1f7e8", fg: "#166534" },
  descarte: { bg: "#fde6e6", fg: "#991b1b" },
};

function inicioDeMes() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function nombreMes() {
  const m = new Date().toLocaleDateString("es-PR", { month: "long" });
  return m.charAt(0).toUpperCase() + m.slice(1);
}

function mismoNombre(a, b) {
  return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
}

export default function Home({ tecnico, onOpenBatch, onNuevoBatch, onVerHistorial, onVerEstadisticas, onVerReparaciones, onVerAsistente, onSalir }) {
  const [batches, setBatches] = useState([]);
  const [progreso, setProgreso] = useState({}); // batch_id -> { hechas, total, mias, modelos }
  const [area, setArea] = useState({ pendientes: 0, terminadas: 0, descartes: 0 });
  const [top3, setTop3] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargarBatches();
  }, []);

  async function cargarArea() {
    const { data } = await supabase.from("v_area_hoy").select("*").maybeSingle();
    setArea({
      pendientes: data?.pendientes ?? 0,
      terminadas: data?.terminadas ?? 0,
      descartes: data?.descartes ?? 0,
    });
  }

  async function cargarTop3() {
    const { data } = await supabase
      .from("unidades")
      .select("tecnico_nombre")
      .gte("created_at", inicioDeMes().toISOString())
      .not("tecnico_nombre", "is", null)
      .limit(5000);
    const conteo = {};
    (data || []).forEach((u) => {
      const n = String(u.tecnico_nombre || "").trim();
      if (!n) return;
      conteo[n] = (conteo[n] || 0) + 1;
    });
    const ranking = Object.entries(conteo)
      .map(([nombre, cantidad]) => ({ nombre, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre))
      .slice(0, 3);
    setTop3(ranking);
  }

  async function cargarBatches() {
    setLoading(true);
    const { data } = await supabase
      .from("batches")
      .select("id, numero_transferencia, estado, tipo, created_at, revisado_at, nota_revision")
      .order("created_at", { ascending: false })
      .limit(50);
    const lista = data || [];
    setBatches(lista);

    const activos = lista.filter((b) => b.estado === "abierto" || b.estado === "recibido");
    const ids = activos.map((b) => b.id);
    if (ids.length > 0) {
      const { data: items } = await supabase
        .from("batch_items")
        .select("batch_id, cantidad_declarada, modelo_codigo")
        .in("batch_id", ids);
      const { data: uni } = await supabase
        .from("unidades")
        .select("batch_id, tecnico_nombre")
        .in("batch_id", ids);
      const mapa = {};
      ids.forEach((id) => (mapa[id] = { hechas: 0, total: 0, mias: 0, modelos: [] }));
      (items || []).forEach((it) => {
        mapa[it.batch_id].total += it.cantidad_declarada || 0;
        if (it.modelo_codigo && !mapa[it.batch_id].modelos.includes(it.modelo_codigo)) mapa[it.batch_id].modelos.push(it.modelo_codigo);
      });
      (uni || []).forEach((u) => {
        if (!mapa[u.batch_id]) return;
        mapa[u.batch_id].hechas += 1;
        if (mismoNombre(u.tecnico_nombre, tecnico)) mapa[u.batch_id].mias += 1;
      });
      setProgreso(mapa);
    } else {
      setProgreso({});
    }

    await cargarArea();
    await cargarTop3();
    setLoading(false);
  }

  const batchesActivos = batches.filter((b) => b.estado === "abierto" || b.estado === "recibido");
  const historialCount = batches.filter((b) => b.estado === "pendiente_revision" || b.estado === "cerrado").length;
  const inicial = (tecnico || "?").trim().charAt(0).toUpperCase();

  const shellStyle = {
    height: "100dvh",
    maxWidth: 480,
    margin: "0 auto",
    padding: "22px 20px calc(18px + env(safe-area-inset-bottom))",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    background: "#fff",
    color: TEXT,
    WebkitFontSmoothing: "antialiased",
  };
  const num = {
    width: 34, height: 34, borderRadius: 17, background: NAVY,
    color: "#fff", fontSize: 15, fontWeight: 700,
    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
  };
  const tarjeta = {
    background: "#fff", border: `1px solid ${LINE}`, borderRadius: 18, padding: 18,
    boxShadow: "0 2px 10px rgba(16,32,53,0.05)", display: "flex", alignItems: "center", gap: 16,
    textAlign: "left", width: "100%", cursor: "pointer",
  };
  const tile = {
    flex: 1, background: SURF, border: "none", borderRadius: 16, padding: 16,
    display: "flex", flexDirection: "column", alignItems: "center", gap: 8, cursor: "pointer",
  };
  const chip = (c) => ({
    borderRadius: 14, padding: "12px 2px", textAlign: "center", background: c.bg, color: c.fg,
  });
  const sectTtl = { margin: "4px 2px -2px" };
  const pill = (ens) => ({
    fontSize: 10, fontWeight: 800, textTransform: "uppercase", padding: "4px 9px", borderRadius: 20,
    background: ens ? "#e1f7e8" : "#e6edfb", color: ens ? "#166534" : "#1e40af", flexShrink: 0,
  });

  return (
    <div style={shellStyle}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: NAVY, color: "#fff", fontSize: 17, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{inicial}</div>
          <div>
            <p style={{ margin: 0, fontSize: 12, color: MUTED }}>Técnico</p>
            <p style={{ margin: "1px 0 0", fontSize: 17, fontWeight: 700 }}>{tecnico}</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={cargarBatches} aria-label="Actualizar" style={{ width: 40, height: 40, borderRadius: 20, background: SURF, border: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: loading ? "rotate(180deg)" : "none", transition: "transform .4s ease" }}><path d="M23 4v6h-6"></path><path d="M1 20v-6h6"></path><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
          </button>
          <button onClick={onSalir} style={{ fontSize: 12, fontWeight: 600, padding: "9px 15px", background: SURF, border: "none", borderRadius: 20, color: MUTED }}>Cambiar</button>
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14, minHeight: 0, overflowY: "auto" }}>
        {/* Area 3D en vivo */}
        <div style={{ ...tarjeta, display: "block", cursor: "default", padding: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>El área en vivo</p>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: MUTED }}>Reparación en naranja · ensamblaje en blanco</p>
            </div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 700, color: "#16a34a", whiteSpace: "nowrap" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e" }}></span>LIVE
            </span>
          </div>
          <div style={{ marginTop: 10 }}>
            <Area3D pendientes={area.pendientes} terminadas={area.terminadas} descartes={area.descartes} />
          </div>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 10, fontSize: 12, fontWeight: 700, color: "#39414c" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: "#FB923C", display: "inline-block" }}></i>Reparación</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: "#F8FAFC", border: "1px solid #cbd5e1", display: "inline-block" }}></i>Ensamblaje</span>
          </div>
        </div>

        {/* Resumen del dia */}
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          <div style={sectTtl}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Resumen del día</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: MUTED }}>Cada color es una etapa del taller</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
            <div style={chip(ETAPA.pendiente)}>
              <b style={{ display: "block", fontSize: 22, fontWeight: 800, lineHeight: 1, marginBottom: 3 }}>{area.pendientes}</b>
              <small style={{ fontSize: 10, fontWeight: 700 }}>Pendientes</small>
            </div>
            <div style={chip(ETAPA.terminada)}>
              <b style={{ display: "block", fontSize: 22, fontWeight: 800, lineHeight: 1, marginBottom: 3 }}>{area.terminadas}</b>
              <small style={{ fontSize: 10, fontWeight: 700 }}>Terminadas</small>
            </div>
            <div style={chip(ETAPA.descarte)}>
              <b style={{ display: "block", fontSize: 22, fontWeight: 800, lineHeight: 1, marginBottom: 3 }}>{area.descartes}</b>
              <small style={{ fontSize: 10, fontWeight: 700 }}>Descartes</small>
            </div>
          </div>
        </div>

        {/* Paso 1 */}
        <button onClick={onNuevoBatch} style={tarjeta}>
          <div style={num}>1</div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Nueva transferencia</p>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: MUTED }}>Recibir mercancía para reparar o ensamblar</p>
          </div>
          <span style={{ color: "#c4cbd4", fontSize: 22 }}>›</span>
        </button>

        {/* Paso 2 - Trabajo en progreso */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "2px 2px -2px" }}>
          <div style={num}>2</div>
          <div>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>Trabajo en progreso</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: MUTED }}>Transferencias abiertas ahora mismo</p>
          </div>
        </div>

        {loading ? (
          <div style={{ ...tarjeta, cursor: "default", color: MUTED, fontSize: 13 }}>Cargando...</div>
        ) : batchesActivos.length === 0 ? (
          <div style={{ background: SURF, borderRadius: 14, padding: "14px 16px", fontSize: 13, color: MUTED }}>No tienes transferencias abiertas.</div>
        ) : (
          batchesActivos.map((b) => {
            const p = progreso[b.id] || { hechas: 0, total: 0, mias: 0, modelos: [] };
            const devuelto = b.revisado_at && (b.estado === "abierto" || b.estado === "recibido");
            const esEns = b.tipo === "ensamblaje";
            const pct = p.total > 0 ? Math.min(100, Math.round((100 * p.hechas) / p.total)) : 0;

            if (devuelto) {
              return (
                <button key={b.id} onClick={() => onOpenBatch(b)} style={{ background: "#fff8ef", border: "1px solid #f0c67a", borderRadius: 14, padding: "12px 13px", textAlign: "left", cursor: "pointer", color: TEXT, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 10, fontWeight: 800, textTransform: "uppercase", padding: "4px 9px", borderRadius: 20, background: "#fbe7c2", color: "#93650f", flexShrink: 0 }}>Devuelto</span>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>#{b.numero_transferencia}</span>
                  <span style={{ marginLeft: "auto", fontSize: 12, fontWeight: 700, color: "#93650f" }}>Corregir ›</span>
                </button>
              );
            }

            return (
              <button key={b.id} onClick={() => onOpenBatch(b)} style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 14, padding: "12px 13px", boxShadow: "0 2px 10px rgba(16,32,53,0.05)", textAlign: "left", cursor: "pointer", color: TEXT, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={pill(esEns)}>{esEns ? "Ensamblaje" : "Reparación"}</span>
                <span style={{ fontWeight: 700, fontSize: 13 }}>#{b.numero_transferencia}</span>
                <span style={{ marginLeft: "auto", fontSize: 13, fontWeight: 800 }}>{p.hechas}/{p.total}</span>
                <div style={{ width: "100%", height: 5, borderRadius: 4, background: "#eef1f5", overflow: "hidden", marginTop: 2 }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: NAVY }}></div>
                </div>
              </button>
            );
          })
        )}

        {/* Paso 3 */}
        <button onClick={onVerHistorial} style={tarjeta}>
          <div style={num}>3</div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Historial de trabajos</p>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: MUTED }}>Completados y en revisión</p>
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: TEXT, background: "#eef4fb", borderRadius: 20, padding: "5px 12px" }}>{historialCount}</span>
        </button>

        {/* Top 3 del mes */}
        <div style={{ background: "#fff", border: `1px solid ${LINE}`, borderRadius: 18, padding: "14px 16px 10px", boxShadow: "0 2px 10px rgba(16,32,53,0.05)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8"></path><path d="M12 17v4"></path><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"></path><path d="M7 6H4a2 2 0 0 0 0 4h3"></path><path d="M17 6h3a2 2 0 0 1 0 4h-3"></path></svg>
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: MUTED }}>Top 3 del mes</span>
            </div>
            <span style={{ fontSize: 11, color: "#98a1ae" }}>{nombreMes()}</span>
          </div>

          {top3.length === 0 ? (
            <p style={{ margin: "4px 0 8px", fontSize: 13, color: MUTED }}>Aún no hay trabajos este mes.</p>
          ) : (
            top3.map((t, i) => {
              const esTu = mismoNombre(t.nombre, tecnico);
              const m = MEDALLA[i] || MEDALLA[2];
              return (
                <div key={t.nombre} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 10px", borderRadius: 12, background: esTu ? "#eef4fb" : "transparent", marginBottom: i < top3.length - 1 ? 6 : 0 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 14, background: m.bg, color: m.fg, fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
                  <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: esTu ? 700 : 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.nombre}</span>
                    {esTu && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: NAVY, background: "#fff", border: "1px solid #cfdbe8", borderRadius: 10, padding: "2px 7px", flexShrink: 0 }}>Tú</span>
                    )}
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 800, color: NAVY }}>{t.cantidad}</span>
                  <span style={{ fontSize: 11, color: MUTED, marginLeft: -6 }}>{t.cantidad === 1 ? "trabajo" : "trabajos"}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Accesos rápidos */}
      <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
        <button onClick={onVerReparaciones} style={tile}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path></svg>
          <span style={{ fontSize: 12, fontWeight: 600, textAlign: "center", color: TEXT, lineHeight: 1.25 }}>Trabajos del equipo</span>
        </button>
        <button onClick={onVerAsistente} style={tile}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M23 7l-7 5 7 5V7z"></path><rect x="1" y="5" width="15" height="14" rx="2"></rect></svg>
          <span style={{ fontSize: 12, fontWeight: 600, textAlign: "center", color: TEXT, lineHeight: 1.25 }}>Videos y guías</span>
        </button>
      </div>
    </div>
  );
}
