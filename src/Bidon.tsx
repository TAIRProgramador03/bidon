import { useState, useEffect } from "react";

type Person = { id: number; name: string; emoji: string; color: string };
type HistoryItem = {
  id: string; person: string; emoji: string; color: string;
  date: string; isSwap: boolean; coveredFor?: string;
};

declare global {
  interface Window {
    storage: {
      get: (key: string) => Promise<{ value: string } | null>;
      set: (key: string, value: string) => Promise<void>;
    };
  }
}

const INITIAL_QUEUE: Person[] = [
  { id: 1, name: "Fabian Capi-talista", emoji: "💼", color: "#818cf8" },
  { id: 2, name: "Miguel Musculito", emoji: "💪", color: "#22d3ee" },
  { id: 3, name: "Danny Pro", emoji: "⚡", color: "#fb923c" },
  { id: 4, name: "Walinn Pro", emoji: "🎯", color: "#4ade80" },
  { id: 5, name: "Erix Tomatito / Po", emoji: "🍅", color: "#f87171" },
];

const fmt = () => new Date().toLocaleString("es-PE", {
  day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
});

/* storage: usa window.storage del host si existe, si no localStorage */
const store = {
  async get(key: string): Promise<string | null> {
    if (window.storage) {
      const r = await window.storage.get(key);
      return r ? r.value : null;
    }
    return localStorage.getItem(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (window.storage) return window.storage.set(key, value);
    localStorage.setItem(key, value);
  },
};

export default function BidonApp() {
  const [queue, setQueue] = useState<Person[]>(INITIAL_QUEUE);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [swapMode, setSwapMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  /* ── load ── */
  useEffect(() => {
    (async () => {
      try {
        const q = await store.get("bidon_queue");
        const h = await store.get("bidon_history");
        if (q) setQueue(JSON.parse(q));
        if (h) setHistory(JSON.parse(h));
      } catch (err) {
        console.error("Failed loading storage:", err);
      }
      setLoading(false);
    })();
  }, []);

  const save = async (q: Person[], h: HistoryItem[]) => {
    try {
      await store.set("bidon_queue", JSON.stringify(q));
      await store.set("bidon_history", JSON.stringify(h));
    } catch (err) {
      console.error("Failed loading storage:", err);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  /* ── complete ── */
  const handleComplete = () => {
    const [done, ...rest] = queue;
    const nq = [...rest, done];
    const nh = [{
      id: crypto.randomUUID(), person: done.name, emoji: done.emoji,
      color: done.color, date: fmt(), isSwap: false
    }, ...history].slice(0, 15);
    setQueue(nq); setHistory(nh); save(nq, nh);
    showToast(`💧 ¡${done.name.split(" ")[0]} puso el bidón!`);
  };

  /* ── swap ── */
  const handleSwap = (coverId: number) => {
    const orig = queue[0];
    const cover = queue.find(p => p.id === coverId);
    if (!cover) return;
    const rest = queue.filter(p => p.id !== coverId && p.id !== orig.id);
    const nq = [orig, ...rest, cover];
    const nh = [{
      id: crypto.randomUUID(), person: cover.name, emoji: cover.emoji,
      color: cover.color, date: fmt(), isSwap: true,
      coveredFor: orig.name
    }, ...history].slice(0, 15);
    setQueue(nq); setHistory(nh); save(nq, nh);
    setSwapMode(false);
    showToast(`🔄 ${cover.name.split(" ")[0]} suplió a ${orig.name.split(" ")[0]}`);
  };

  if (loading) return (
    <div style={{
      background: "#0f172a", minHeight: "100vh",
      display: "flex", alignItems: "center", justifyContent: "center"
    }}>
      <span style={{ fontSize: "2.5rem", animation: "pulse 1s infinite" }}>💧</span>
    </div>
  );

  const cur = queue[0];
  const upcoming = queue.slice(1);

  return (
    <div style={{
      background: "linear-gradient(160deg,#0f172a 0%,#0c1a35 100%)",
      minHeight: "100vh", fontFamily: "'Segoe UI',sans-serif",
      color: "#f1f5f9", overflowX: "hidden"
    }}>

      {/* ── Toast ── */}
      {toast && (
        <div style={{
          position: "fixed", top: "20px", left: "50%", transform: "translateX(-50%)",
          background: "#1e293b", border: "1px solid #334155", borderRadius: "14px",
          padding: "12px 22px", fontWeight: 700, fontSize: "0.95rem",
          boxShadow: "0 8px 32px rgba(0,0,0,0.5)", zIndex: 2000,
          animation: "slideDown .3s ease", whiteSpace: "nowrap"
        }}>
          {toast}
        </div>
      )}

      {/* ── Swap modal ── */}
      {swapMode && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,.8)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 500, padding: "16px"
        }}>
          <div style={{
            background: "#1e293b", border: "1px solid #334155",
            borderRadius: "22px", padding: "26px", width: "100%", maxWidth: "360px",
            animation: "scaleIn .25s ease"
          }}>
            <div style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: "4px" }}>🔄 Suplencia</div>
            <div style={{ color: "#94a3b8", fontSize: "0.875rem", marginBottom: "18px" }}>
              Le toca a <strong style={{ color: cur.color }}>{cur.name}</strong>.
              <br />¿Quién lo suple hoy?
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
              {upcoming.map((p, i) => (
                <button key={p.id} onClick={() => handleSwap(p.id)}
                  style={{
                    background: `${p.color}18`, border: `2px solid ${p.color}99`,
                    borderRadius: "12px", padding: "13px 16px", color: "#f1f5f9",
                    cursor: "pointer", display: "flex", alignItems: "center",
                    gap: "12px", fontSize: "0.95rem", fontWeight: 600,
                    transition: "background .15s"
                  }}>
                  <span style={{ fontSize: "1.5rem" }}>{p.emoji}</span>
                  <span style={{ flex: 1, textAlign: "left" }}>{p.name}</span>
                  <span style={{ color: "#c1c9d1", fontSize: "0.75rem" }}>#{i + 2}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setSwapMode(false)}
              style={{
                marginTop: "14px", width: "100%", background: "transparent",
                border: "1px solid #334155", borderRadius: "10px", padding: "11px",
                color: "#cad0da", cursor: "pointer", fontSize: "0.875rem"
              }}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* ── Main content ── */}
      <div style={{ maxWidth: "420px", margin: "0 auto", padding: "28px 16px 40px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "26px" }}>
          <div style={{ fontSize: "2.4rem", lineHeight: 1 }}>💧</div>
          <h1 style={{
            fontSize: "1.65rem", fontWeight: 900, margin: "6px 0 2px",
            letterSpacing: "-0.5px"
          }}>Turno del Bidón</h1>
          <div style={{
            color: "#d5dae2", fontSize: "0.8rem", letterSpacing: "1px",
            textTransform: "uppercase", fontWeight: 600
          }}>Área de Sistemas</div>
        </div>

        {/* Current card */}
        <div style={{
          background: `linear-gradient(135deg,${cur.color}22,${cur.color}09)`,
          border: `2px solid ${cur.color}55`, borderRadius: "26px",
          padding: "32px 24px 28px", textAlign: "center", marginBottom: "14px",
          position: "relative", overflow: "hidden"
        }}>
          {/* Glow */}
          <div style={{
            position: "absolute", top: "-40px", left: "50%", transform: "translateX(-50%)",
            width: "160px", height: "160px", borderRadius: "50%",
            background: `${cur.color}18`, filter: "blur(40px)", pointerEvents: "none"
          }} />
          {/* Badge */}
          <div style={{
            position: "absolute", top: "14px", left: "16px",
            background: cur.color, color: "#0f172a", fontSize: "0.65rem",
            fontWeight: 900, padding: "4px 10px", borderRadius: "20px",
            letterSpacing: "1px", textTransform: "uppercase"
          }}>
            LE TOCA
          </div>
          <div style={{
            fontSize: "5rem", lineHeight: 1, marginBottom: "14px",
            filter: "drop-shadow(0 4px 12px rgba(0,0,0,.4))"
          }}>{cur.emoji}</div>
          <div style={{
            fontSize: "1.75rem", fontWeight: 900, color: cur.color,
            lineHeight: 1.1, marginBottom: "8px"
          }}>{cur.name}</div>
          <div style={{ color: "#b9c5d6", fontSize: "0.8rem" }}>🏆 Primero en la cola</div>
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "28px" }}>
          <button onClick={handleComplete}
            style={{
              background: "linear-gradient(135deg,#15803d,#22c55e)",
              border: "none", borderRadius: "15px", padding: "17px",
              color: "white", fontSize: "1.05rem", fontWeight: 800,
              cursor: "pointer", display: "flex", alignItems: "center",
              justifyContent: "center", gap: "8px",
              boxShadow: "0 6px 24px rgba(34,197,94,.3)",
              transition: "transform .1s, box-shadow .1s"
            }}
            onMouseDown={e => e.currentTarget.style.transform = "scale(.97)"}
            onMouseUp={e => e.currentTarget.style.transform = "scale(1)"}>
            ✅ ¡Bidón puesto!
          </button>
          <button onClick={() => setSwapMode(true)}
            style={{
              background: "#1e293b", border: "2px solid #334155",
              borderRadius: "15px", padding: "14px", color: "#94a3b8",
              fontSize: "0.9rem", fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              gap: "8px", transition: "border-color .2s, color .2s"
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#475569"; e.currentTarget.style.color = "#cbd5e1"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#334155"; e.currentTarget.style.color = "#94a3b8"; }}>
            🔄 Suplencia (alguien más lo pone)
          </button>
        </div>

        {/* Queue */}
        <div style={{ marginBottom: "28px" }}>
          <div style={{
            fontSize: "0.7rem", fontWeight: 800, color: "#adb9c9d2",
            letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "10px"
          }}>
            Cola de espera
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
            {upcoming.map((p, i) => (
              <div key={p.id} style={{
                background: "#1e293b", border: "1px solid #1e3a5f",
                borderRadius: "13px", padding: "11px 16px",
                display: "flex", alignItems: "center", gap: "12px"
              }}>
                <div style={{
                  width: "28px", height: "28px", borderRadius: "50%",
                  background: "#0f172a", border: `2px solid ${p.color}44`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "0.8rem", fontWeight: 800, color: p.color, flexShrink: 0
                }}>
                  {i + 2}
                </div>
                <span style={{ fontSize: "1.3rem" }}>{p.emoji}</span>
                <span style={{ fontWeight: 600, flex: 1 }}>{p.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div>
            <div style={{
              fontSize: "0.7rem", fontWeight: 800, color: "#bfc7d1",
              letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "10px"
            }}>
              Historial
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {history.map(h => (
                <div key={h.id} style={{
                  background: "#1e293b",
                  borderLeft: `3px solid ${h.color || "#38bdf8"}`,
                  borderRadius: "10px", padding: "10px 14px",
                  display: "flex", alignItems: "center", gap: "10px"
                }}>
                  <span style={{ fontSize: "1.1rem" }}>{h.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "0.875rem", fontWeight: 700 }}>
                      {h.person}
                      {h.isSwap && (
                        <span style={{
                          color: "#f59e0b", fontSize: "0.72rem",
                          marginLeft: "7px", fontWeight: 600
                        }}>
                          suplió a {h.coveredFor?.split(" ")[0]}
                        </span>
                      )}
                    </div>
                    <div style={{ color: "#99a3b1", fontSize: "0.72rem" }}>{h.date}</div>
                  </div>
                  <span style={{ fontSize: "0.9rem" }}>{h.isSwap ? "🔄" : "💧"}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{
          textAlign: "center", marginTop: "36px", color: "#ccd8e7",
          fontSize: "0.72rem", fontWeight: 600, letterSpacing: "1px",
          textTransform: "uppercase"
        }}>
          Tair360 · Área de Sistemas
        </div>
      </div>

      <style>{`
        @keyframes slideDown { from { opacity:0; transform:translateX(-50%) translateY(-12px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        @keyframes scaleIn  { from { opacity:0; transform:scale(.85); } to { opacity:1; transform:scale(1); } }
        @keyframes pulse    { 0%,100% { opacity:1; } 50% { opacity:.4; } }
      `}</style>
    </div>
  );
}