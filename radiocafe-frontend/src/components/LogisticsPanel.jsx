import { useEffect, useState } from "react";
import { api } from "../lib/api";
import "../pages/Logistics.css";

const periods = { day: "Hoy", week: "Esta semana", month: "Este mes" };
function limaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type) => Number(parts.find((p) => p.type === type).value);
  return new Date(Date.UTC(value("year"), value("month") - 1, value("day")));
}
function bounds(period) {
  const today = limaToday();
  const start = new Date(today);
  if (period === "week")
    start.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7));
  if (period === "month") start.setUTCDate(1);
  const key = (d) => d.toISOString().slice(0, 10);
  return [key(start), key(today)];
}
export default function LogisticsPanel({ orders, refreshOrders }) {
  const [period, setPeriod] = useState("day");
  const [inventory, setInventory] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [advice, setAdvice] = useState(null);
  const [adviceError, setAdviceError] = useState("");
  const [adviceLoading, setAdviceLoading] = useState(false);
  async function analyzeStock() {
    setAdviceLoading(true);
    setAdviceError("");
    try {
      const data = await api("/logistics/recommendations");
      setAdvice(data.recomendaciones);
    } catch (e) {
      setAdviceError(e.message);
    } finally {
      setAdviceLoading(false);
    }
  }
  async function refresh() {
    setError("");
    setLoading(true);
    try {
      const [items] = await Promise.all([api("/inventory"), refreshOrders()]);
      setInventory(items);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    api("/inventory")
      .then((items) => {
        if (active) setInventory(items);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const [from, to] = bounds(period);
  const eligible = orders.filter(
    (o) =>
      o.estadoPedido !== "CANCELLED" &&
      o.fechaCreacion?.slice(0, 10) >= from &&
      o.fechaCreacion?.slice(0, 10) <= to,
  );
  const totals = new Map();
  eligible.forEach((o) =>
    (o.detalles || []).forEach((d) => {
      const previous = totals.get(d.idProducto) || {
        id: d.idProducto,
        name: d.nombreProducto,
        units: 0,
      };
      previous.units += Number(d.cantidad) || 0;
      totals.set(d.idProducto, previous);
    }),
  );
  const ranking = [...totals.values()].sort(
    (a, b) => b.units - a.units || a.name.localeCompare(b.name, "es"),
  );
  const low = inventory
    .filter((p) => p.disponible && p.stock <= 5)
    .sort(
      (a, b) => a.stock - b.stock || a.nombre.localeCompare(b.nombre, "es"),
    );
  const totalUnits = ranking.reduce((sum, item) => sum + item.units, 0);
  return (
    <section className="logistics-panel stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">OPERACIÓN Y ABASTECIMIENTO</p>
          <h2>Logística</h2>
          <p>Consulta la demanda y anticipa la reposición de productos.</p>
        </div>
        <button
          className="button secondary"
          disabled={loading}
          onClick={refresh}
        >
          Actualizar datos
        </button>
      </div>
      {error && (
        <p className="notice error" role="alert">
          No se pudo actualizar logística: {error}
        </p>
      )}
      <div className="logistics-period" aria-label="Período de análisis">
        {Object.entries(periods).map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={period === value ? "active" : ""}
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="logistics-caption">
        Del {from} al {to} · hora de Lima · pedidos registrados no cancelados
      </p>
      <div className="logistics-metrics">
        <div className="card">
          <span>Unidades pedidas</span>
          <strong>{totalUnits}</strong>
        </div>
        <div className="card">
          <span>Pedidos incluidos</span>
          <strong>{eligible.length}</strong>
        </div>
        <div className="card">
          <span>Productos con stock bajo</span>
          <strong>{low.length}</strong>
        </div>
      </div>
      <div className="logistics-columns">
        <section className="card logistics-section">
          <h3>Productos más pedidos</h3>
          <p>Cantidad de unidades por producto en el período seleccionado.</p>
          {ranking.length ? (
            <ol className="logistics-ranking">
              {ranking.map((item, index) => (
                <li key={item.id}>
                  <span className="logistics-rank">{index + 1}</span>
                  <span className="logistics-product">
                    <strong>{item.name}</strong>
                    <span className="logistics-bar">
                      <span
                        style={{
                          width: `${(item.units / ranking[0].units) * 100}%`,
                        }}
                      />
                    </span>
                  </span>
                  <strong>{item.units} u.</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty">Todavía no hay pedidos para este período.</p>
          )}
        </section>
        <section className="card logistics-section">
          <h3>Necesitan revisión de stock</h3>
          <p>
            Productos disponibles con cinco unidades o menos. Revisa el
            inventario para registrar una reposición.
          </p>
          {loading ? (
            <p role="status">Cargando inventario…</p>
          ) : low.length ? (
            <ul className="logistics-low">
              {low.map((p) => (
                <li key={p.idProducto}>
                  <strong>{p.nombre}</strong>
                  <span>
                    {p.stock === 0 ? "Agotado" : `${p.stock} unidades`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            !error && <p className="empty">No hay productos con stock bajo.</p>
          )}
        </section>
      </div>
      <section className="card logistics-section">
        <div className="section-heading">
          <div>
            <h3>Recomendaciones de reposición</h3>
            <p>
              El servicio de logística analiza el stock y la demanda de los
              últimos siete días.
            </p>
          </div>
          <button
            className="button secondary"
            disabled={adviceLoading}
            onClick={analyzeStock}
          >
            {adviceLoading ? "Analizando…" : "Analizar reposición"}
          </button>
        </div>
        {adviceError && (
          <p className="notice error" role="alert">
            {adviceError} Comprueba que el servicio de logística esté iniciado.
          </p>
        )}
        {advice &&
          (advice.length ? (
            <ul className="logistics-low">
              {advice.map((a) => (
                <li key={a.idProducto}>
                  <span>
                    <strong>{a.nombre}</strong> · Stock {a.stock} · Pedidos en 7
                    días: {a.demanda7Dias}
                  </span>
                  <strong>Reponer {a.cantidadSugerida} u.</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>No se necesita reposición según la regla actual.</p>
          ))}
        <p className="logistics-caption">
          Sugerencia orientativa para cubrir siete días de demanda, con un
          mínimo de cinco unidades. No genera compras ni modifica el inventario.
        </p>
      </section>
      <p className="logistics-caption">
        Las cifras reflejan productos pedidos, incluidos los pendientes y
        entregados; excluyen cancelados. No representan ingredientes consumidos
        ni pagos recibidos.
      </p>
    </section>
  );
}
