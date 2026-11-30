import { useState } from "react";
import {
  Search,
  RefreshCw,
  ShoppingBag,
  Clock3,
  MapPin,
  Bike,
  Coffee,
  PackageCheck,
} from "lucide-react";
import "../pages/GuestCheckout.css";
import "../pages/OrderCards.css";
import { money, api } from "../lib/api";
import { paymentLabel } from "../lib/paymentMethods";
import YapePayment from "./YapePayment";
const labels = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO: "Listo",
  EN_CAMINO: "En camino",
  ENTREGADO: "Entregado",
  CANCELLED: "Cancelado",
};
function nextStates(order, role) {
  let states =
    {
      PENDIENTE: ["EN_PREPARACION", "CANCELLED"],
      EN_PREPARACION: ["LISTO", "CANCELLED"],
      LISTO: [order.tipoEntrega === "DELIVERY" ? "EN_CAMINO" : "ENTREGADO"],
      EN_CAMINO: ["ENTREGADO"],
    }[order.estadoPedido] || [];
  if (role === "BARISTA")
    states = states.filter(
      (s) =>
        s !== "EN_CAMINO" &&
        !(s === "ENTREGADO" && order.tipoEntrega === "DELIVERY"),
    );
  if (role === "REPARTIDOR")
    states = states.filter((s) => ["EN_CAMINO", "ENTREGADO"].includes(s));
  if (role === "CLIENTE") states = [];
  return states;
}
export default function Orders({ orders, role, refresh, action, busy }) {
  const [minutes, setMinutes] = useState({});
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const groups = {
    all: () => true,
    active: (o) => !["ENTREGADO", "CANCELLED"].includes(o.estadoPedido),
    completed: (o) => o.estadoPedido === "ENTREGADO",
    cancelled: (o) => o.estadoPedido === "CANCELLED",
  };
  const visible = [...orders]
    .filter(
      (o) =>
        groups[filter](o) &&
        `${o.idPedido} ${o.contacto?.nombre || ""} ${o.detalles.map((d) => d.nombreProducto).join(" ")}`
          .toLocaleLowerCase("es")
          .includes(search.trim().toLocaleLowerCase("es")),
    )
    .sort((a, b) => b.idPedido - a.idPedido);
  async function estimate(e, id) {
    e.preventDefault();
    await action(async () => {
      await api(`/orders/${id}/preparation`, {
        method: "PATCH",
        body: { minutos: Number(minutes[id] || 15) },
      });
      await refresh();
    }, "Tiempo enviado al cliente y preparación iniciada.");
  }
  async function change(id, state) {
    await api(`/orders/${id}/status`, {
      method: "PATCH",
      body: { nuevoEstado: state },
    });
    await refresh();
  }
  return (
    <section className="orders-view">
      <div className="orders-heading">
        <div>
          <p className="eyebrow">GESTIÓN DE PEDIDOS</p>
          <h2>
            {role === "CLIENTE" ? "Mis pedidos" : "Pedidos de la cafetería"}
          </h2>
          <p>
            {role === "CLIENTE"
              ? "Encuentra aquí tus momentos favoritos."
              : "Sigue cada pedido desde que llega hasta que se entrega."}
          </p>
        </div>
        <button
          className="orders-refresh"
          disabled={busy}
          onClick={() => action(refresh)}
        >
          <RefreshCw size={16} /> Actualizar
        </button>
      </div>
      <div className="orders-toolbar">
        <div className="orders-filters" aria-label="Filtrar pedidos">
          {[
            ["all", "Todos"],
            ["active", "Activos"],
            ["completed", "Entregados"],
            ["cancelled", "Cancelados"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={filter === value ? "active" : ""}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label} <span>{orders.filter(groups[value]).length}</span>
            </button>
          ))}
        </div>
        <label className="orders-search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Buscar pedido o producto"
            aria-label="Buscar pedido o producto"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      {visible.length === 0 ? (
        <div className="orders-empty">
          <ShoppingBag size={30} />
          <h3>
            {orders.length ? "No encontramos pedidos" : "Aún no hay pedidos"}
          </h3>
          <p>
            {orders.length
              ? "Prueba con otro filtro o búsqueda."
              : "Cuando llegue un pedido, aparecerá aquí."}
          </p>
        </div>
      ) : (
        <div className="orders-grid">
          {visible.map((o) => (
            <article className="order-card" key={o.idPedido}>
              <header className="order-card-header">
                <div className="order-card-id">
                  <span className="order-card-icon">
                    <ShoppingBag size={20} />
                  </span>
                  <div>
                    <small>ORDEN</small>
                    <strong>#{o.idPedido}</strong>
                  </div>
                </div>
                <span className={`order-state order-state-${o.estadoPedido}`}>
                  <i />
                  {labels[o.estadoPedido] || o.estadoPedido}
                </span>
              </header>
              <div className="order-meta">
                <span>
                  <Clock3 size={15} />
                  {o.fechaCreacion
                    ? new Date(o.fechaCreacion).toLocaleString("es-PE")
                    : "Fecha no disponible"}
                </span>
                <span>
                  {o.tipoEntrega === "DELIVERY" ? (
                    <Bike size={15} />
                  ) : (
                    <Coffee size={15} />
                  )}{" "}
                  {o.tipoEntrega === "DELIVERY"
                    ? "Delivery"
                    : "Recojo en local"}
                </span>
                <span>Medio de pago: {paymentLabel(o.metodoPago)}</span>
              </div>
              {role !== "CLIENTE" && o.contacto && (
                <div className="order-contact">
                  <strong>{o.contacto.nombre}</strong>
                  <span>
                    {o.contacto.telefono} · {o.contacto.correo}
                  </span>
                  <small>
                    Pago al{" "}
                    {o.tipoEntrega === "DELIVERY" ? "recibir" : "recoger"}
                  </small>
                </div>
              )}
              {o.tipoEntrega === "DELIVERY" && o.direccionEntrega && (
                <p className="order-address">
                  <MapPin size={16} />
                  {o.direccionEntrega}
                </p>
              )}
              <div className="order-items-heading">
                <span>PRODUCTOS</span>
                <span>
                  {o.detalles.reduce((sum, d) => sum + d.cantidad, 0)} unidades
                </span>
              </div>
              <ul className="order-product-list">
                {o.detalles.map((d, i) => (
                  <li key={d.idDetalle || i}>
                    <span>
                      <b>{d.cantidad}×</b> {d.nombreProducto}
                      {d.personalizacionDescripcion && (
                        <small className="order-line-configuration">
                          {d.personalizacionDescripcion}
                        </small>
                      )}
                    </span>
                    <strong>{money(d.subtotalLinea)}</strong>
                  </li>
                ))}
              </ul>
              <div className="order-card-totals">
                <div>
                  {Number(o.descuento) > 0 && (
                    <span>
                      Descuento {o.codigoCupon || o.promocion}: −
                      {money(o.descuento)}
                    </span>
                  )}
                  <span>Envío: {money(o.costoEnvio)}</span>
                </div>
                <div>
                  <span>Total</span>
                  <strong>{money(o.total)}</strong>
                </div>
              </div>
              {role === "CLIENTE" && <YapePayment order={o} onUpdated={refresh} />}
              {o.preparacionEstimada && (
                <div className="preparation-estimate">
                  <strong>
                    Preparación estimada: {o.minutosPreparacion} minutos
                  </strong>
                  <span>
                    {o.nombreBarista} · Hora estimada:{" "}
                    {new Date(o.preparacionEstimada).toLocaleTimeString(
                      "es-PE",
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "America/Lima",
                      },
                    )}
                  </span>
                  <small>
                    {o.estadoPedido === "ENTREGADO"
                      ? "Pedido entregado"
                      : o.estadoPedido === "LISTO"
                        ? "Tu pedido ya está listo"
                        : o.estadoPedido === "CANCELLED"
                          ? "Pedido cancelado"
                          : "Esta hora es una estimación de preparación."}
                  </small>
                </div>
              )}
              {["BARISTA", "ADMINISTRADOR"].includes(role) &&
                ["PENDIENTE", "EN_PREPARACION"].includes(o.estadoPedido) && (
                  <form
                    className="estimate-form"
                    onSubmit={(e) => void estimate(e, o.idPedido)}
                  >
                    <label>
                      Tiempo estimado de preparación (minutos)
                      <input
                        required
                        type="number"
                        min="1"
                        max="240"
                        step="1"
                        value={minutes[o.idPedido] ?? 15}
                        onChange={(e) =>
                          setMinutes({
                            ...minutes,
                            [o.idPedido]: e.target.value,
                          })
                        }
                      />
                    </label>
                    <button className="button" disabled={busy}>
                      Enviar tiempo al cliente
                    </button>
                  </form>
                )}
              {nextStates(o, role).length > 0 && (
                <div className="order-card-actions">
                  {nextStates(o, role).map((s) => (
                    <button
                      className={`button ${s === "CANCELLED" ? "secondary order-cancel" : ""}`}
                      disabled={busy}
                      key={s}
                      onClick={() => action(() => change(o.idPedido, s))}
                    >
                      {s === "ENTREGADO" && <PackageCheck size={16} />}{" "}
                      {labels[s]}
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
