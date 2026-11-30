import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, money } from "../lib/api";
import useAction from "../lib/useAction";
import "../pages/Commerce.css";
const types = {
  CAFETERIA: "Cafetería",
  PANADERIA: "Panadería",
  PASTELERIA: "Pastelería",
  CAFETERIA_PASTELERIA: "Cafetería y pastelería",
};
const localDate = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const newCampaign = () => ({
  titulo: "",
  mensaje: "",
  codigo: "",
  porcentaje: 10,
  minimo: 0,
  inicio: localDate(new Date()),
  fin: localDate(new Date(Date.now() + 7 * 86400000)),
  activa: true,
});
function Notices({ error, message }) {
  return (
    <>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="notice success" role="status">
          {message}
        </p>
      )}
    </>
  );
}
export function MarketingPanel({ orders = [] }) {
  const [campaigns, setCampaigns] = useState([]),
    [form, setForm] = useState(newCampaign),
    [editing, setEditing] = useState(null);
  const { busy, error, message, action } = useAction();
  const refresh = async () =>
    setCampaigns(await api("/commerce/admin/campaigns"));
  useEffect(() => {
    void action(refresh);
  }, []);
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });
  const body = (c) => ({
    ...c,
    codigo: c.codigo || "",
    porcentaje: Number(c.porcentaje),
    minimo: Number(c.minimo),
  });
  async function save(e) {
    e.preventDefault();
    await action(async () => {
      await api(`/commerce/campaigns${editing ? `/${editing}` : ""}`, {
        method: editing ? "PUT" : "POST",
        body: body(form),
      });
      setEditing(null);
      setForm(newCampaign());
      await refresh();
    }, "Campaña guardada. Las campañas vigentes se muestran en la carta.");
  }
  return (
    <section className="stack">
      <h2>Promociones, cupones y marketing</h2>
      <p>
        Publica campañas en la carta y la página de inicio. Sin código, el
        descuento se aplica automáticamente; con código, el cliente lo introduce
        en su pedido. Se aplica un solo descuento por pedido.
      </p>
      <Notices error={error} message={message} />
      <div className="commerce-metrics">
        <span>
          <strong>{campaigns.length}</strong> campañas creadas
        </span>
        <span>
          <strong>
            {
              orders.filter(
                (o) => o.descuento > 0 && o.estadoPedido !== "CANCELLED",
              ).length
            }
          </strong>{" "}
          pedidos con promoción
        </span>
        <span>
          <strong>
            {money(
              orders
                .filter((o) => o.estadoPedido !== "CANCELLED")
                .reduce((sum, o) => sum + Number(o.descuento || 0), 0),
            )}
          </strong>{" "}
          descuentos otorgados
        </span>
      </div>
      <form className="card form-grid" onSubmit={save}>
        <h3 className="commerce-wide">
          {editing ? "Editar campaña" : "Nueva campaña"}
        </h3>
        <label>
          Título
          <input required maxLength={120} {...field("titulo")} />
        </label>
        <label>
          Código de cupón (opcional)
          <input
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_\-]{3,30}"
            placeholder="Ej. CAFE10"
            {...field("codigo")}
          />
        </label>
        <label>
          Descuento %
          <input
            required
            type="number"
            min="0.01"
            max="100"
            step="0.01"
            {...field("porcentaje")}
          />
        </label>
        <label>
          Compra mínima en soles (S/)
          <input
            required
            type="number"
            min="0"
            max="9999999.99"
            step="0.01"
            {...field("minimo")}
          />
        </label>
        <label>
          Inicio
          <input required type="datetime-local" {...field("inicio")} />
        </label>
        <label>
          Fin
          <input required type="datetime-local" {...field("fin")} />
        </label>
        <label className="commerce-wide">
          Mensaje de campaña
          <textarea required maxLength={1000} {...field("mensaje")} />
        </label>
        <label className="commerce-checkbox">
          <input
            type="checkbox"
            checked={form.activa}
            onChange={(e) => setForm({ ...form, activa: e.target.checked })}
          />
          Campaña activa
        </label>
        <div className="actions commerce-wide">
          <button className="button" disabled={busy}>
            Guardar campaña
          </button>
          {editing && (
            <button
              className="button secondary"
              type="button"
              onClick={() => {
                setEditing(null);
                setForm(newCampaign());
              }}
            >
              Cancelar edición
            </button>
          )}
        </div>
      </form>
      <div className="commerce-grid">
        {campaigns.map((c) => (
          <article className="card stack" key={c.id}>
            <span className="badge">
              {c.activa ? "Habilitada" : "Desactivada"}
            </span>
            <h3>{c.titulo}</h3>
            <p>{c.mensaje}</p>
            <strong>
              {c.porcentaje}% ·{" "}
              {c.codigo ? `Cupón: ${c.codigo}` : "Promoción automática"}
            </strong>
            <p>
              Mínimo {money(c.minimo)} ·{" "}
              {new Date(c.inicio).toLocaleString("es-PE")} hasta{" "}
              {new Date(c.fin).toLocaleString("es-PE")}
            </p>
            <div className="actions">
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => {
                  setEditing(c.id);
                  setForm({
                    ...c,
                    codigo: c.codigo || "",
                    inicio: c.inicio.slice(0, 16),
                    fin: c.fin.slice(0, 16),
                  });
                }}
              >
                Editar campaña
              </button>
              <button
                className="button secondary"
                disabled={busy}
                onClick={() =>
                  action(async () => {
                    await api(`/commerce/campaigns/${c.id}`, {
                      method: "PUT",
                      body: body({ ...c, activa: !c.activa }),
                    });
                    await refresh();
                  })
                }
              >
                {c.activa ? "Desactivar" : "Activar"}
              </button>
            </div>
          </article>
        ))}
      </div>
      {!campaigns.length && (
        <p className="empty">
          Crea tu primera campaña para mostrarla a los clientes.
        </p>
      )}
    </section>
  );
}
export function SupportPanel({ admin = false }) {
  const [tickets, setTickets] = useState([]),
    [form, setForm] = useState({ asunto: "", mensaje: "" }),
    [replies, setReplies] = useState({});
  const { busy, error, message, action } = useAction();
  const refresh = async () => setTickets(await api("/commerce/support"));
  useEffect(() => {
    void action(refresh);
  }, []);
  async function send(e) {
    e.preventDefault();
    await action(async () => {
      await api("/commerce/support", { method: "POST", body: form });
      setForm({ asunto: "", mensaje: "" });
      await refresh();
    }, "Consulta enviada. Puedes ver la respuesta en esta sección.");
  }
  return (
    <section className="stack">
      <div className="section-heading">
        <div>
          <h2>{admin ? "Atención a los clientes" : "Atención al cliente"}</h2>
          <p>
            {admin
              ? "Revisa consultas y responde desde el panel."
              : "Cuéntanos tus dudas sobre productos, pedidos o promociones."}
          </p>
        </div>
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => action(refresh)}
        >
          Actualizar consultas
        </button>
      </div>
      <Notices error={error} message={message} />
      {!admin && (
        <>
          <div className="card support-faq">
            <h3>Preguntas frecuentes</h3>
            <details>
              <summary>¿Cómo recibo mi pedido?</summary>
              <p>
                Elige recojo en local o delivery en el carrito. El envío cuesta
                S/ 5 y es gratis desde S/ 50 de subtotal.
              </p>
            </details>
            <details>
              <summary>¿Cómo uso un cupón?</summary>
              <p>
                Agrega productos, escribe el código en el carrito y pulsa
                Aplicar cupón. Revisa su vigencia y compra mínima.
              </p>
            </details>
            <details>
              <summary>¿Dónde veo el estado de mi pedido?</summary>
              <p>En Mis pedidos puedes consultar su preparación y entrega.</p>
            </details>
          </div>
          <form className="card stack" onSubmit={send}>
            <h3>Nueva consulta</h3>
            <label>
              Asunto
              <input
                required
                minLength={3}
                maxLength={120}
                value={form.asunto}
                onChange={(e) => setForm({ ...form, asunto: e.target.value })}
              />
            </label>
            <label>
              Mensaje
              <textarea
                required
                minLength={5}
                maxLength={2000}
                value={form.mensaje}
                onChange={(e) => setForm({ ...form, mensaje: e.target.value })}
              />
            </label>
            <button className="button" disabled={busy}>
              Enviar consulta
            </button>
          </form>
        </>
      )}
      {tickets.map((t) => (
        <article className="card stack" key={t.id}>
          <div className="section-heading">
            <h3>{t.asunto}</h3>
            <span className="badge">
              {t.estado === "ABIERTA" ? "Pendiente de respuesta" : "Respondida"}
            </span>
          </div>
          <p className="muted">
            Consulta #{t.id} · {admin ? `${t.autor} · ` : ""}
            {new Date(t.fecha).toLocaleString("es-PE")}
          </p>
          <p className="commerce-text">{t.mensaje}</p>
          {t.respuesta && (
            <div className="support-reply">
              <strong>Respuesta de RadioCafé</strong>
              <p className="commerce-text">{t.respuesta}</p>
            </div>
          )}
          {admin && (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                void action(async () => {
                  await api(`/commerce/support/${t.id}`, {
                    method: "PATCH",
                    body: { respuesta: replies[t.id] ?? t.respuesta ?? "" },
                  });
                  await refresh();
                }, "Respuesta guardada y disponible para el cliente.");
              }}
            >
              <label>
                Respuesta
                <textarea
                  required
                  minLength={3}
                  maxLength={2000}
                  value={replies[t.id] ?? t.respuesta ?? ""}
                  onChange={(e) =>
                    setReplies({ ...replies, [t.id]: e.target.value })
                  }
                />
              </label>
              <button className="button" disabled={busy}>
                Guardar respuesta
              </button>
            </form>
          )}
        </article>
      ))}
      {!tickets.length && (
        <p className="empty">No hay consultas registradas.</p>
      )}
    </section>
  );
}
export function CommentsPanel({ products }) {
  const [reviews, setReviews] = useState([]);
  const { busy, error, message, action } = useAction();
  const refresh = async () => setReviews(await api("/commerce/admin/reviews"));
  useEffect(() => {
    void action(refresh);
  }, []);
  return (
    <section className="stack">
      <div className="section-heading">
        <h2>Comentarios y valoraciones</h2>
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => action(refresh)}
        >
          Actualizar comentarios
        </button>
      </div>
      <Notices error={error} message={message} />
      {reviews.map((r) => (
        <article className="card stack" key={r.id}>
          <h3>
            {products.find((p) => p.idProducto === r.producto)?.nombre ||
              `Producto #${r.producto}`}
          </h3>
          <strong>
            {r.estrellas}/5 · {r.autor}
          </strong>
          <p className="commerce-text">{r.comentario}</p>
          <span>{r.visible ? "Visible para los clientes" : "Oculto"}</span>
          <button
            className="button secondary"
            disabled={busy}
            onClick={() =>
              action(async () => {
                await api(`/commerce/reviews/${r.id}`, {
                  method: "PATCH",
                  body: { visible: !r.visible },
                });
                await refresh();
              }, "Visibilidad actualizada.")
            }
          >
            {r.visible ? "Ocultar comentario" : "Mostrar comentario"}
          </button>
        </article>
      ))}
      {!reviews.length && (
        <p className="empty">
          Los comentarios de tus clientes aparecerán aquí.
        </p>
      )}
    </section>
  );
}
export function ShopPanel() {
  const [shop, setShop] = useState(null);
  const { busy, error, message, action } = useAction();
  useEffect(() => {
    void action(async () => setShop(await api("/commerce/shop")));
  }, []);
  const field = (name) => ({
    value: shop?.[name] || "",
    onChange: (e) => setShop({ ...shop, [name]: e.target.value }),
  });
  return (
    <section className="stack">
      <h2>Tipo de comercio y datos de atención</h2>
      <Notices error={error} message={message} />
      {shop && (
        <form
          className="card form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            void action(
              async () =>
                setShop(
                  await api("/commerce/shop", { method: "PUT", body: shop }),
                ),
              "Datos del comercio actualizados.",
            );
          }}
        >
          <label>
            Nombre del comercio
            <input required maxLength={100} {...field("nombre")} />
          </label>
          <label>
            Tipo de comercio
            <select {...field("tipoComercio")}>
              {Object.entries(types).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="commerce-wide">
            Descripción
            <textarea required maxLength={1000} {...field("descripcion")} />
          </label>
          <label>
            Horario de atención
            <input required maxLength={200} {...field("horario")} />
          </label>
          <label>
            Teléfono
            <input maxLength={30} {...field("telefono")} />
          </label>
          <label>
            Correo de atención
            <input type="email" maxLength={150} {...field("correo")} />
          </label>
          <div className="commerce-wide">
            <button className="button" disabled={busy}>
              Guardar datos del comercio
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
export { default as ProductReviews } from "./ProductReviews";
export function CommerceShowcase({ onSelect, products, compact = false }) {
  const [shop, setShop] = useState(null),
    [campaigns, setCampaigns] = useState([]),
    [recommendations, setRecommendations] = useState([]);
  const [loadError, setLoadError] = useState(""),
    [revision, setRevision] = useState(0);
  const personalized = Boolean(onSelect);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      Promise.all([
        api("/commerce/shop", { signal: controller.signal }),
        api("/commerce/campaigns", { signal: controller.signal }),
        personalized
          ? api("/commerce/recommendations", { signal: controller.signal })
          : Promise.resolve([]),
      ])
        .then(([s, c, r]) => {
          if (!controller.signal.aborted) {
            setShop(s);
            setCampaigns(c);
            setRecommendations(r);
            setLoadError("");
          }
        })
        .catch(() => {
          if (!controller.signal.aborted)
            setLoadError("No se pudieron cargar las novedades.");
        });
    };
    refresh();
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [personalized, revision]);
  if (compact)
    return (
      campaigns.length > 0 && (
        <section className="home-promotions" aria-label="Promociones vigentes">
          <div className="home-promotions-heading">
            <span>PARA TU PRÓXIMA VISITA</span>
            <h2>Un detalle para ti.</h2>
          </div>
          <div className="home-promotions-grid">
          {campaigns.map((c) => (
            <article className="home-promotion" key={c.id}>
              <div className="home-promotion-discount" aria-label={`${c.porcentaje}% de descuento`}>
                <strong>{c.porcentaje}%</strong>
                <span>de descuento</span>
              </div>
              <div className="home-promotion-copy">
                <p>
                  {c.codigo ? (
                    <>
                      Tu código <strong>{c.codigo}</strong>
                    </>
                  ) : (
                    "Descuento aplicado a tu pedido."
                  )}
                </p>
                <small>
                  Desde {money(c.minimo)} · Hasta{" "}
                  {new Date(c.fin).toLocaleDateString("es-PE")} · No acumulable
                </small>
                <Link className="home-promotion-link" to="/catalogo">
                  Ver menú <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </article>
          ))}
          </div>
        </section>
      )
    );
  return (
    <div className="commerce-showcase stack">
      {loadError && (
        <p className="notice error" role="alert">
          {loadError}{" "}
          <button
            className="text-button"
            onClick={() => setRevision((v) => v + 1)}
          >
            Reintentar
          </button>
        </p>
      )}
      {shop && (
        <div className="commerce-store">
          <span className="eyebrow">{types[shop.tipoComercio]}</span>
          <h2>{shop.nombre}</h2>
          <p>{shop.descripcion}</p>
          <p className="muted">
            {shop.horario}
            {shop.telefono && ` · Tel. ${shop.telefono}`}
            {shop.correo && ` · ${shop.correo}`}
          </p>
          <span>Venta directa al cliente · Delivery y recojo en local</span>
        </div>
      )}
      {campaigns.length > 0 && (
        <section className="stack">
          <h2>Promociones para tu próxima pausa</h2>
          <div className="commerce-grid">
            {campaigns.map((c) => (
              <article className="campaign-banner" key={c.id}>
                <span className="eyebrow">
                  {c.codigo ? "CUPÓN DE DESCUENTO" : "PROMOCIÓN AUTOMÁTICA"}
                </span>
                <h3>{c.titulo}</h3>
                <strong>{c.porcentaje}% de descuento</strong>
                <p>{c.mensaje}</p>
                {c.codigo && (
                  <p>
                    Usa el código <code>{c.codigo}</code> en tu carrito.
                  </p>
                )}
                <small>
                  Desde {money(c.minimo)} · Hasta{" "}
                  {new Date(c.fin).toLocaleDateString("es-PE")}. No acumulable.
                </small>
              </article>
            ))}
          </div>
        </section>
      )}
      {onSelect && recommendations.length > 0 && (
        <section className="stack">
          <h2>Recomendados para ti</h2>
          <div className="recommendation-grid">
            {recommendations.map((r) => {
              const p = products?.find(
                (p) => p.idProducto === r.producto.idProducto,
              );
              return (
                p &&
                p.stock > 0 && (
                  <button
                    className="recommendation-card"
                    key={p.idProducto}
                    onClick={() => onSelect(p)}
                  >
                    <strong>{p.nombre}</strong>
                    <span>{money(p.precio)}</span>
                    <small>{r.motivo}</small>
                  </button>
                )
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
