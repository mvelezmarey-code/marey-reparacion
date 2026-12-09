import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import Area3D from "../components/Area3D";

const NAVY = "#0f3d63";
const TEXT = "#10151c";
const MUTED = "#6b7685";
const LINE = "#eef1f5";
const SURF = "#f7f9fc";
const BG = "#f6f8fb";

const MEDALLA = [
  { bg: "#f0b429", fg: "#3a2a00" },
  { bg: "#e3e8ee", fg: TEXT },
  { bg: "#f1dcc6", fg: TEXT },
];

// Colores por etapa: tile con degradado, dot y texto. Mismos que las zonas del area 3D.
const ETAPA = {
  pendiente: { bg: "linear-gradient(#fffbe9,#fef6d9)", border: "#f3e6ab", fg: "#8a5a0a", dot: "#f5c518" },
  terminada: { bg: "linear-gradient(#ecfbf1,#e1f7e8)", border: "#bfe8cc", fg: "#146c37", dot: "#34d399" },
  descarte: { bg: "linear-gradient(#fdeced,#fde6e6)", border: "#f3c7c7", fg: "#a01c1c", dot: "#f87171" },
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

function horaInicio(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  const hora = d.toLocaleTimeString("es-PR", { hour: "numeric", minute: "2-digit" });
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  let rel;
  if (min < 1) rel = "recién";
  else if (min < 60) rel = `hace ${min}m`;
  else if (min < 1440) rel = `hace ${Math.floor(min / 60)}h`;
  else rel = `hace ${Math.floor(min / 1440)}d`;
  return { hora, rel };
}

export default function Home({ tecnico, onOpenBatch, onNuevoBatch, onVerHistorial, onVerEstadisticas, onVerReparaciones, onVerAsistente, onSalir }) {
  const [batches, setBatches] = useState([]);
  const [progreso, setProgreso] = useState({});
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
  const activo = batchesActivos[0] || null;
  const ini = activo ? horaInicio(activo.created_at) : null;
  const activoEns = activo?.tipo === "ensamblaje";

  const shellStyle = {
    minHeight: "100dvh",
    maxWidth: 480,
    margin: "0 auto",
    padding: "22px 18px calc(18px + env(safe-area-inset-bottom))",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
    background: BG,
    color: TEXT,
    overflowX: "hidden",
    WebkitFontSmoothing: "antialiased",
  };
  const card = {
    background: "#fff", border: `1px solid ${LINE}`, borderRadius: 20, padding: 17,
    boxShadow: "0 4px 16px rgba(16,32,53,0.06)",
  };
  const stepCard = { ...card, display: "flex", alignItems: "center", gap: 13, textAlign: "left", width: "100%", cursor: "pointer", position: "relative", zIndex: 1 };
  const sq = {
    width: 34, height: 34, borderRadius: 17,
    background: "linear-gradient(145deg,#15548a,#0f3d63)",
    color: "#fff", fontSize: 15, fontWeight: 800,
    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
    boxShadow: "0 0 0 4px #fff, 0 3px 8px rgba(15,61,99,0.3)",
  };
  const tile = {
    flex: 1, background: "#fff", border: `1px solid ${LINE}`, borderRadius: 16, padding: 16,
    display: "flex", flexDirection: "column", alignItems: "center", gap: 8, cursor: "pointer",
    boxShadow: "0 2px 10px rgba(16,32,53,0.05)",
  };
  const numTile = (e) => ({
    borderRadius: 16, padding: "18px 4px 15px", textAlign: "center", background: e.bg, border: `1px solid ${e.border}`, color: e.fg,
  });
  const pill = (ens) => ({
    fontSize: 9.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.3, padding: "4px 9px", borderRadius: 20,
    background: ens ? "#dcf4e4" : "#dbe8fb", color: ens ? "#166534" : "#1e40af", flexShrink: 0,
  });

  return (
    <div style={shellStyle}>
      <style dangerouslySetInnerHTML={{ __html: "@keyframes mareyPulse{0%{box-shadow:0 0 0 0 rgba(34,197,94,.45)}70%{box-shadow:0 0 0 7px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}.marey-pulse{animation:mareyPulse 2s infinite}" }} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: "linear-gradient(145deg,#15548a,#0f3d63)", color: "#fff", fontSize: 17, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(15,61,99,0.35)" }}>{inicial}</div>
          <div>
            <p style={{ margin: 0, fontSize: 11, color: MUTED, fontWeight: 600 }}>Técnico</p>
            <p style={{ margin: "1px 0 0", fontSize: 17, fontWeight: 800, letterSpacing: "-0.2px" }}>{tecnico}</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={cargarBatches} aria-label="Actualizar" style={{ width: 38, height: 38, borderRadius: 19, background: "#fff", border: `1px solid ${LINE}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 4px rgba(16,32,53,0.05)" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: loading ? "rotate(180deg)" : "none", transition: "transform .4s ease" }}><path d="M23 4v6h-6"></path><path d="M1 20v-6h6"></path><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
          </button>
          <button onClick={onSalir} style={{ fontSize: 11, fontWeight: 700, padding: "9px 14px", background: "#fff", border: `1px solid ${LINE}`, borderRadius: 18, color: NAVY }}>Cambiar</button>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        {/* Area 3D en vivo */}
        <div style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800, letterSpacing: "-0.2px" }}>El área en vivo</p>
              <p style={{ margin: "3px 0 0", fontSize: 11, color: MUTED }}>Reparación en naranja · ensamblaje en blanco</p>
            </div>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 9, fontWeight: 800, letterSpacing: 0.5, color: "#15a34a", whiteSpace: "nowrap", background: "#e9f9ef", padding: "5px 9px", borderRadius: 20 }}>
              <span className="marey-pulse" style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e" }}></span>LIVE
            </span>
          </div>
          <div style={{ marginTop: 10, background: "linear-gradient(#fbfcfe,#f1f5f9)", borderRadius: 14, padding: 4 }}>
            <Area3D pendientes={area.pendientes} terminadas={area.terminadas} descartes={area.descartes} />
          </div>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 10, fontSize: 11, fontWeight: 700, color: "#4b5563" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: "#FB923C", display: "inline-block" }}></i>Reparación</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 12, height: 12, borderRadius: 4, background: "#F8FAFC", border: "1px solid #cbd5e1", display: "inline-block" }}></i>Ensamblaje</span>
          </div>
        </div>

        {/* Resumen del dia */}
        <div style={card}>
          <p style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: "-0.3px" }}>Resumen del día</p>
          <p style={{ margin: "3px 0 0", fontSize: 11.5, color: MUTED }}>Cada color es una etapa del taller</p>

          {activo && (
            <div style={{ background: "linear-gradient(135deg,#eef5ff,#f4f8fd)", border: "1px solid #dce8f6", borderRadius: 14, padding: "12px 14px", margin: "14px 0 2px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
                <span className="marey-pulse" style={{ width: 9, height: 9, borderRadius: "50%", background: "#16a34a", flexShrink: 0 }}></span>
                <span style={pill(activoEns)}>{activoEns ? "Ensamblaje" : "Reparación"}</span>
                <b style={{ fontSize: 14, fontWeight: 800 }}>#{activo.numero_transferencia}</b>
              </div>
              {ini && (
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 9, fontSize: 12.5, color: "#44505f", fontWeight: 600 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#5a6675" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>
                  Comenzó {ini.hora} · <b style={{ color: NAVY, fontWeight: 800 }}>{ini.rel}</b>
                </div>
              )}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 11, marginTop: activo ? 15 : 14 }}>
            <div style={numTile(ETAPA.pendiente)}>
              <b style={{ display: "block", fontSize: 28, fontWeight: 800, lineHeight: 1, marginBottom: 9, letterSpacing: "-1px" }}>{area.pendientes}</b>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 800 }}><i style={{ width: 7, height: 7, borderRadius: "50%", background: ETAPA.pendiente.dot }}></i>Pendientes</span>
            </div>
            <div style={numTile(ETAPA.terminada)}>
              <b style={{ display: "block", fontSize: 28, fontWeight: 800, lineHeight: 1, marginBottom: 9, letterSpacing: "-1px" }}>{area.terminadas}</b>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 800 }}><i style={{ width: 7, height: 7, borderRadius: "50%", background: ETAPA.terminada.dot }}></i>Terminadas</span>
            </div>
            <div style={numTile(ETAPA.descarte)}>
              <b style={{ display: "block", fontSize: 28, fontWeight: 800, lineHeight: 1, marginBottom: 9, letterSpacing: "-1px" }}>{area.descartes}</b>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 10, fontWeight: 800 }}><i style={{ width: 7, height: 7, borderRadius: "50%", background: ETAPA.descarte.dot }}></i>Descartes</span>
            </div>
          </div>
        </div>

        {/* Pasos 1-2-3 con linea */}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 13 }}>
          <div style={{ position: "absolute", left: 33, top: 30, bottom: 30, width: 2, background: "linear-gradient(#dbe2ea,#cdd7e2)", zIndex: 0 }}></div>

          {/* Paso 1 */}
          <button onClick={onNuevoBatch} style={stepCard}>
            <div style={sq}>1</div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800, letterSpacing: "-0.2px" }}>Nueva transferencia</p>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: MUTED }}>Recibir mercancía para reparar o ensamblar</p>
            </div>
            <span style={{ color: "#c4cbd4", fontSize: 22 }}>›</span>
          </button>

          {/* Paso 2 */}
          <div style={{ ...stepCard, display: "block", cursor: "default" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
              <div style={sq}>2</div>
              <div>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 800, letterSpacing: "-0.2px" }}>Trabajo en progreso</p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: MUTED }}>Transferencias abiertas ahora mismo</p>
              </div>
            </div>

            {loading ? (
              <div style={{ marginTop: 11, fontSize: 13, color: MUTED }}>Cargando...</div>
            ) : batchesActivos.length === 0 ? (
              <div style={{ marginTop: 11, background: BG, borderRadius: 12, padding: "12px 13px", fontSize: 13, color: MUTED }}>No tienes transferencias abiertas.</div>
            ) : (
              batchesActivos.map((b) => {
                const p = progreso[b.id] || { hechas: 0, total: 0, mias: 0, modelos: [] };
                const devuelto = b.revisado_at && (b.estado === "abierto" || b.estado === "recibido");
                const esEns = b.tipo === "ensamblaje";
                const pct = p.total > 0 ? Math.min(100, Math.round((100 * p.hechas) / p.total)) : 0;

                if (devuelto) {
                  return (
                    <button key={b.id} onClick={() => onOpenBatch(b)} style={{ marginTop: 11, background: "#fff8ef", border: "1px solid #f0c67a", borderRadius: 14, padding: "11px 12px", textAlign: "left", cursor: "pointer", color: TEXT, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", width: "100%" }}>
                      <span style={{ fontSize: 9.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.3, padding: "4px 9px", borderRadius: 20, background: "#fbe7c2", color: "#93650f", flexShrink: 0 }}>Devuelto</span>
                      <span style={{ fontWeight: 800, fontSize: 13 }}>#{b.numero_transferencia}</span>
                      <span style={{ marginLeft: "auto", fontSize: 12, fontWeight: 800, color: "#93650f" }}>Corregir ›</span>
                    </button>
                  );
                }

                return (
                  <button key={b.id} onClick={() => onOpenBatch(b)} style={{ marginTop: 11, background: "#fafbfd", border: `1px solid ${LINE}`, borderRadius: 14, padding: "11px 12px", textAlign: "left", cursor: "pointer", color: TEXT, display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap", width: "100%" }}>
                    <span style={pill(esEns)}>{esEns ? "Ensamblaje" : "Reparación"}</span>
                    <span style={{ fontWeight: 800, fontSize: 13 }}>#{b.numero_transferencia}</span>
                    <span style={{ marginLeft: "auto", fontSize: 13, fontWeight: 800 }}>{p.hechas}/{p.total}</span>
                    <div style={{ width: "100%", height: 6, borderRadius: 5, background: "#e8edf3", overflow: "hidden", marginTop: 2 }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg,#15548a,#0f3d63)", borderRadius: 5 }}></div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Paso 3 */}
          <button onClick={onVerHistorial} style={stepCard}>
            <div style={sq}>3</div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800, letterSpacing: "-0.2px" }}>Historial de trabajos</p>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: MUTED }}>Completados y en revisión</p>
            </div>
            <span style={{ fontSize: 12, fontWeight: 800, color: NAVY, background: "#eef4fb", borderRadius: 18, padding: "6px 12px" }}>{historialCount}</span>
          </button>
        </div>

        {/* Top 3 del mes */}
        <div style={card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8"></path><path d="M12 17v4"></path><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"></path><path d="M7 6H4a2 2 0 0 0 0 4h3"></path><path d="M17 6h3a2 2 0 0 1 0 4h-3"></path></svg>
              <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.5, textTransform: "uppercase", color: MUTED }}>Top 3 del mes</span>
            </div>
            <span style={{ fontSize: 11, color: "#98a1ae" }}>{nombreMes()}</span>
          </div>

          {top3.length === 0 ? (
            <p style={{ margin: "4px 0 2px", fontSize: 13, color: MUTED }}>Aún no hay trabajos este mes.</p>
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
      <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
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
