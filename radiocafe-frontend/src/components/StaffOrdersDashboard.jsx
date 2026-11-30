import { useState } from "react";
import {
  Bike,
  Check,
  Clock3,
  Coffee,
  MapPin,
  Navigation,
  Phone,
} from "lucide-react";
import { api, money } from "../lib/api";
import { paymentLabel } from "../lib/paymentMethods";
import "../pages/StaffOrders.css";

const labels = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO: "Listo para recoger",
  EN_CAMINO: "En camino",
  ENTREGADO: "Entregado",
  CANCELLED: "Cancelado",
};
export default function StaffOrdersDashboard({
  orders,
  role,
  refresh,
  action,
  busy,
}) {
  const delivery = role === "REPARTIDOR";
  const admin = role === "ADMINISTRADOR";
  const [minutes, setMinutes] = useState({});
  const [view, setView] = useState("active");
  const relevant = orders.filter((o) =>
    admin
      ? true
      : delivery
        ? o.tipoEntrega === "DELIVERY" &&
          ["LISTO", "EN_CAMINO", "ENTREGADO"].includes(o.estadoPedido)
        : ["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"].includes(
            o.estadoPedido,
          ),
  );
  const visible = relevant
    .filter((o) =>
      view === "completed"
        ? o.estadoPedido === "ENTREGADO"
        : view === "cancelled"
          ? o.estadoPedido === "CANCELLED"
          : !["ENTREGADO", "CANCELLED"].includes(o.estadoPedido),
    )
    .sort((a, b) => b.idPedido - a.idPedido);
  const change = (order, status) =>
    action(
      async () => {
        await api(`/orders/${order.idPedido}/status`, {
          method: "PATCH",
          body: { nuevoEstado: status },
        });
        await refresh();
      },
      status === "ENTREGADO"
        ? "Entrega registrada."
        : "Estado del pedido actualizado.",
    );
  const start = (e, order) => {
    e.preventDefault();
    void action(async () => {
      await api(`/orders/${order.idPedido}/preparation`, {
        method: "PATCH",
        body: { minutos: Number(minutes[order.idPedido] || 15) },
      });
      await refresh();
    }, "Tiempo estimado enviado y preparación iniciada.");
  };
  const reviewPayment = (order, confirmed) => action(async () => {
    await api(`/orders/${order.idPedido}/payment`, { method: "PATCH", body: { confirmado: confirmed } });
    await refresh();
  }, confirmed ? "Pago confirmado después de la revisión." : "Pago marcado como no verificado.");
  return (
    <section className="staff-dashboard">
      <header className="staff-title">
        <div>
          <p className="eyebrow">
            {admin
              ? "GESTIÓN DE PEDIDOS"
              : delivery
                ? "ENTREGAS RADIOCAFÉ"
                : "ESTACIÓN DE PREPARACIÓN"}
          </p>
          <h2>
            {admin
              ? "Pedidos de la cafetería"
              : delivery
                ? "Tus entregas"
                : "Comandas en barra"}
          </h2>
          <p>
            {admin
              ? "Sigue cada pedido desde su preparación hasta la entrega."
              : delivery
                ? "Revisa los pedidos listos y acompáñalos hasta su destino."
                : "Revisa los productos y sus indicaciones para preparar cada pedido."}
          </p>
        </div>
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => action(refresh)}
        >
          Actualizar
        </button>
      </header>
      <div className="staff-summary">
        <div>
          <span>{delivery ? "Listos para recoger" : "Por preparar"}</span>
          <strong>
            {
              relevant.filter(
                (o) => o.estadoPedido === (delivery ? "LISTO" : "PENDIENTE"),
              ).length
            }
          </strong>
        </div>
        <div>
          <span>{delivery ? "En camino" : "En preparación"}</span>
          <strong>
            {
              relevant.filter(
                (o) =>
                  o.estadoPedido ===
                  (delivery ? "EN_CAMINO" : "EN_PREPARACION"),
              ).length
            }
          </strong>
        </div>
        <div>
          <span>Entregados</span>
          <strong>
            {relevant.filter((o) => o.estadoPedido === "ENTREGADO").length}
          </strong>
        </div>
      </div>
      <div className="staff-tabs">
        <button
          type="button"
          className={view === "active" ? "active" : ""}
          aria-pressed={view === "active"}
          onClick={() => setView("active")}
        >
          Activos
        </button>
        <button
          type="button"
          className={view === "completed" ? "active" : ""}
          aria-pressed={view === "completed"}
          onClick={() => setView("completed")}
        >
          Entregados
        </button>
        {admin && (
          <button
            type="button"
            className={view === "cancelled" ? "active" : ""}
            aria-pressed={view === "cancelled"}
            onClick={() => setView("cancelled")}
          >
            Cancelados
          </button>
        )}
      </div>
      {!visible.length ? (
        <div className="staff-empty">
          <Coffee size={32} />
          <h3>
            No hay pedidos{" "}
            {view === "completed"
              ? "entregados"
              : view === "cancelled"
                ? "cancelados"
                : "activos"}
          </h3>
          <p>Los pedidos aparecerán aquí cuando estén disponibles.</p>
        </div>
      ) : (
        <div className="staff-cards">
          {visible.map((o) => (
            <article className="staff-order" key={o.idPedido}>
              <header>
                <div>
                  <small>PEDIDO</small>
                  <h3>#{o.idPedido}</h3>
                </div>
                <span className={`staff-status status-${o.estadoPedido}`}>
                  {labels[o.estadoPedido] || o.estadoPedido}
                </span>
              </header>
              <p className="staff-order-meta">
                <Clock3 size={15} />
                {o.fechaCreacion
                  ? new Date(o.fechaCreacion).toLocaleString("es-PE")
                  : "Hora no disponible"}{" "}
                ·{" "}
                {o.tipoEntrega === "DELIVERY" ? "Delivery" : "Recojo en local"}
              </p>
              {(delivery || admin) && o.tipoEntrega === "DELIVERY" && (
                <div className="staff-address">
                  <MapPin size={19} />
                  <div>
                    <strong>Destino</strong>
                    <p>{o.direccionEntrega || "Dirección no disponible"}</p>
                  </div>
                </div>
              )}
              {o.contacto?.nombre && (
                <div className="staff-contact">
                  <span>
                    Cliente: <strong>{o.contacto.nombre}</strong>
                  </span>
                  {admin && (
                    <span>
                      {o.contacto.telefono} · {o.contacto.correo}
                    </span>
                  )}
                </div>
              )}
              <ul className="staff-items">
                {o.detalles.map((d, i) => (
                  <li key={d.idDetalle || i}>
                    <span className="staff-item-line">
                      <strong>
                        {d.cantidad} × {d.nombreProducto}
                      </strong>
                      {admin && <span>{money(d.subtotalLinea)}</span>}
                    </span>
                    {d.personalizacionDescripcion && (
                      <small>{d.personalizacionDescripcion}</small>
                    )}
                  </li>
                ))}
              </ul>
              {delivery && (
                <>
                  <div className="staff-total">
                    <span>Medio de pago: {paymentLabel(o.metodoPago)}</span>
                    <strong>{money(o.total)}</strong>
                  </div>
                  <div className="staff-links">
                    {o.direccionEntrega && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.direccionEntrega)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Navigation size={16} /> Ver ruta
                      </a>
                    )}
                    {o.contacto?.telefono && (
                      <a
                        href={`tel:${o.contacto.telefono.replace(/[^+\d]/g, "")}`}
                      >
                        <Phone size={16} /> Llamar
                      </a>
                    )}
                  </div>
                </>
              )}
              {admin && (
                <div className="staff-payment-details">
                  <span>Medio de pago: {paymentLabel(o.metodoPago)}</span>
                  <span>Envío: {money(o.costoEnvio)}</span>
                  {Number(o.descuento) > 0 && (
                    <span>
                      Descuento {o.codigoCupon || o.promocion}: −
                      {money(o.descuento)}
                    </span>
                  )}
                  <div className="staff-total">
                    <span>Total</span>
                    <strong>{money(o.total)}</strong>
                  </div>
                </div>
              )}
              {o.metodoPago === "YAPE" && o.estadoPago && (
                <div className="staff-payment-details">
                  <strong>Pago Yape: {{ PENDIENTE: "pendiente", POR_VERIFICAR: "por verificar", CONFIRMADO: "confirmado", RECHAZADO: "no verificado" }[o.estadoPago]}</strong>
                  {admin && o.estadoPago === "POR_VERIFICAR" && o.estadoPedido !== "CANCELLED" && <>
                    <small>Comprueba el abono en Yape antes de confirmar.</small>
                    <button className="button" disabled={busy} onClick={() => reviewPayment(o, true)}>Confirmar pago</button>
                    <button className="button secondary" disabled={busy} onClick={() => reviewPayment(o, false)}>No se pudo verificar</button>
                  </>}
                </div>
              )}
              {o.preparacionEstimada && (
                <div className="staff-estimate-note">
                  <Clock3 size={16} />
                  <span>
                    {o.nombreBarista} · {o.minutosPreparacion} min ·{" "}
                    {new Date(o.preparacionEstimada).toLocaleTimeString(
                      "es-PE",
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "America/Lima",
                      },
                    )}
                  </span>
                </div>
              )}
              {!delivery &&
                (o.estadoPedido === "PENDIENTE" ||
                  (admin && o.estadoPedido === "EN_PREPARACION")) && (
                  <form
                    className="staff-estimate"
                    onSubmit={(e) => start(e, o)}
                  >
                    <label>
                      Tiempo estimado (min)
                      <input
                        type="number"
                        min="1"
                        max="240"
                        required
                        value={
                          minutes[o.idPedido] ?? o.minutosPreparacion ?? 15
                        }
                        onChange={(e) =>
                          setMinutes({
                            ...minutes,
                            [o.idPedido]: e.target.value,
                          })
                        }
                      />
                    </label>
                    <button className="button" disabled={busy || (o.metodoPago === "YAPE" && o.estadoPago && o.estadoPago !== "CONFIRMADO")}>
                      {o.estadoPedido === "PENDIENTE"
                        ? "Iniciar preparación"
                        : "Actualizar tiempo"}
                    </button>
                  </form>
                )}
              {admin && o.estadoPedido === "PENDIENTE" && (
                <button
                  className="button secondary staff-primary"
                  disabled={busy || (o.metodoPago === "YAPE" && o.estadoPago && o.estadoPago !== "CONFIRMADO")}
                  onClick={() => change(o, "EN_PREPARACION")}
                >
                  Iniciar sin estimación
                </button>
              )}
              {!delivery && o.estadoPedido === "EN_PREPARACION" && (
                <button
                  className="button staff-primary"
                  disabled={busy}
                  onClick={() => change(o, "LISTO")}
                >
                  <Check size={17} /> Marcar como listo
                </button>
              )}
              {!delivery &&
                o.estadoPedido === "LISTO" &&
                o.tipoEntrega === "PICKUP" && (
                  <button
                    className="button staff-primary"
                    disabled={busy}
                    onClick={() => change(o, "ENTREGADO")}
                  >
                    <Check size={17} /> Entregar al cliente
                  </button>
                )}
              {admin &&
                o.estadoPedido === "LISTO" &&
                o.tipoEntrega === "DELIVERY" && (
                  <button
                    className="button staff-primary"
                    disabled={busy}
                    onClick={() => change(o, "EN_CAMINO")}
                  >
                    <Bike size={18} /> Marcar en camino
                  </button>
                )}
              {admin && o.estadoPedido === "EN_CAMINO" && (
                <button
                  className="button staff-primary"
                  disabled={busy}
                  onClick={() => change(o, "ENTREGADO")}
                >
                  <Check size={17} /> Confirmar entrega
                </button>
              )}
              {admin &&
                ["PENDIENTE", "EN_PREPARACION"].includes(o.estadoPedido) && (
                  <button
                    className="button secondary staff-primary"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          `¿Cancelar el pedido #${o.idPedido}? Se devolverán sus unidades al inventario.`,
                        )
                      )
                        void change(o, "CANCELLED");
                    }}
                  >
                    Cancelar pedido
                  </button>
                )}
              {delivery && o.estadoPedido === "LISTO" && (
                <button
                  className="button staff-primary"
                  disabled={busy}
                  onClick={() => change(o, "EN_CAMINO")}
                >
                  <Bike size={18} /> Recoger y salir
                </button>
              )}
              {delivery && o.estadoPedido === "EN_CAMINO" && (
                <button
                  className="button staff-primary"
                  disabled={busy}
                  onClick={() => change(o, "ENTREGADO")}
                >
                  <Check size={17} /> Confirmar entrega
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
