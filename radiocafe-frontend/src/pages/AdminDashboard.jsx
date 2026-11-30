import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Pencil,
  Trash2,
  ShoppingBag,
  CheckCircle2,
  Coffee,
  FileBarChart2,
  Code2,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import { api, money } from "../lib/api";
import useAction from "../lib/useAction";
import Layout from "../components/Layout";
import StaffOrdersDashboard from "../components/StaffOrdersDashboard";
import BaristaPanel from "../components/BaristaPanel";
import Contest from "../components/Contest";
import InventoryPanel from "../components/InventoryPanel";
import LogisticsPanel from "../components/LogisticsPanel";
import UsersPanel from "../components/UsersPanel";
import ProductImagesPanel from "../components/ProductImagesPanel";
import ProductVisual from "../components/ProductVisual";
import {
  MarketingPanel,
  SupportPanel,
  CommentsPanel,
  ShopPanel,
} from "../components/CommercePanels";
import "./Operations.css";
const blank = {
  nombre: "",
  descripcion: "",
  categoria: "CAFE",
  precio: "",
  imagenUrl: "",
  personalizable: false,
  stock: 0,
  stockAnterior: null,
};
export default function AdminDashboard() {
  const { user } = useAuth();
  const admin = user.role === "ADMINISTRADOR";
  const [params] = useSearchParams();
  const [tab, setTab] = useState(() =>
    params.get("seccion") === "kappu" && user.role !== "REPARTIDOR"
      ? "kappu"
      : "orders",
  );
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [initialError, setInitialError] = useState("");
  const { busy, message, error, action } = useAction();
  async function refreshOrders() {
    setOrders(await api("/orders"));
  }
  async function refreshProducts() {
    setProducts(await api("/products"));
  }
  async function openJspReport() {
    const target = window.open("", "radiocafe_report");
    if (!target) {
      await action(async () => {
        throw new Error(
          "Permite las ventanas emergentes para abrir el reporte.",
        );
      });
      return;
    }
    await action(async () => {
      try {
        const { accessToken } = await api("/token-demo/token", {
          method: "POST",
        });
        const form = document.createElement("form");
        form.method = "POST";
        form.action = "http://127.0.0.1:8092/reporte/resumen";
        form.target = "radiocafe_report";
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = "token";
        input.value = accessToken;
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
        form.remove();
      } catch (e) {
        target.close();
        throw e;
      }
    });
  }
  useEffect(() => {
    let active = true;
    Promise.all([api("/products"), api("/orders")])
      .then(([p, o]) => {
        if (active) {
          setProducts(p);
          setOrders(o);
        }
      })
      .catch((e) => {
        if (active) setInitialError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => {
      if (document.visibilityState === "hidden") return;
      api("/orders", { signal: controller.signal })
        .then((list) => {
          if (!controller.signal.aborted) setOrders(list);
        })
        .catch(() => {});
    };
    const timer = setInterval(refresh, 10000);
    window.addEventListener("orders-updated", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("orders-updated", refresh);
    };
  }, []);
  useEffect(() => {
    const requested = params.get("seccion");
    const allowed = admin
      ? [
          "orders",
          "catalog",
          "images",
          "inventory",
          "logistics",
          "users",
          "marketing",
          "support",
          "comments",
          "shop",
          "kappu",
        ]
      : user.role === "BARISTA"
        ? ["orders", "kappu", "barista"]
        : ["orders"];
    if (allowed.includes(requested)) setTab(requested);
  }, [params, admin, user.role]);
  async function save(e) {
    e.preventDefault();
    if (busy || uploading) return;
    await action(async () => {
      await api(`/products${editing ? `/${editing}` : ""}`, {
        method: editing ? "PUT" : "POST",
        body: {
          ...form,
          precio: Number(form.precio),
          stock: Number(form.stock),
        },
      });
      setForm(blank);
      setEditing(null);
      await refreshProducts();
    }, "Producto y stock guardados. El movimiento quedó registrado en Inventario.");
  }
  function edit(p) {
    setEditing(p.idProducto);
    setForm({
      nombre: p.nombre,
      descripcion: p.descripcion || "",
      categoria: p.categoria,
      precio: p.precio,
      imagenUrl: p.imagenUrl || "",
      personalizable: Boolean(p.personalizable),
      stock: p.stock || 0,
      stockAnterior: p.stock || 0,
    });
  }
  async function remove(p) {
    if (
      !window.confirm(
        `¿Retirar ${p.nombre} del catálogo? Los pedidos anteriores se conservarán.`,
      )
    )
      return;
    await action(async () => {
      await api(`/products/${p.idProducto}`, { method: "DELETE" });
      await refreshProducts();
    }, "Producto retirado.");
  }
  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm({ ...form, [key]: e.target.value }),
  });
  return (
    <Layout>
      <main className="container page workspace-page">
        <div className="workspace-intro">
          <div>
            <p className="eyebrow">RADIOCAFÉ · {user.role}</p>
            <h1>
              {user.role === "BARISTA"
                ? "Panel de barista"
                : user.role === "REPARTIDOR"
                  ? "Panel de delivery"
                  : "Tu espacio de trabajo"}
            </h1>
            <p>Todo lo que necesitas para cuidar cada momento.</p>
          </div>
          <span className="workspace-intro-mark" aria-hidden="true">
            <Coffee size={27} />
          </span>
        </div>
        <div className="workspace-stats">
          <div className="workspace-stat">
            <span className="workspace-stat-icon">
              <ShoppingBag size={20} />
            </span>
            <div>
              <span>Pedidos activos</span>
              <strong>
                {
                  orders.filter(
                    (o) => !["ENTREGADO", "CANCELLED"].includes(o.estadoPedido),
                  ).length
                }
              </strong>
            </div>
          </div>
          <div className="workspace-stat">
            <span className="workspace-stat-icon">
              <CheckCircle2 size={20} />
            </span>
            <div>
              <span>Entregados</span>
              <strong>
                {orders.filter((o) => o.estadoPedido === "ENTREGADO").length}
              </strong>
            </div>
          </div>
          {admin && (
            <div className="workspace-stat">
              <span className="workspace-stat-icon">
                <Coffee size={20} />
              </span>
              <div>
                <span>Productos disponibles</span>
                <strong>{products.length}</strong>
              </div>
            </div>
          )}
        </div>
        {admin && (
          <div className="workspace-shortcuts">
            <button
              type="button"
              className="workspace-shortcut"
              onClick={openJspReport}
            >
              <span>
                <FileBarChart2 size={19} />
                <span>
                  <strong>Resumen de pedidos</strong>
                  <small>Consulta tus resultados</small>
                </span>
              </span>
              <ArrowUpRight size={17} />
            </button>
            <a
              className="workspace-shortcut"
              href="/api-explorer/index.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>
                <Code2 size={19} />
                <span>
                  <strong>Documentación de la API</strong>
                  <small>Explora las operaciones</small>
                </span>
              </span>
              <ArrowUpRight size={17} />
            </a>
          </div>
        )}
        <div className="workspace-nav-label">TU CAFETERÍA</div>
        <div
          className="tabs workspace-tabs"
          role="tablist"
          aria-label="Panel de trabajo"
        >
          {[
            ["orders", "Pedidos"],
            ...(user.role === "BARISTA"
              ? [["barista", "Mi turno e insumos"]]
              : []),
            ...(admin
              ? [
                  ["catalog", "Catálogo"],
                  ["images", "Imágenes"],
                  ["inventory", "Inventario"],
                  ["logistics", "Logística"],
                  ["users", "Usuarios"],
                  ["marketing", "Promociones y marketing"],
                  ["support", "Atención al cliente"],
                  ["comments", "Comentarios"],
                  ["shop", "Mi comercio"],
                ]
              : []),
            ...(user.role !== "REPARTIDOR"
              ? [["kappu", "Concurso y canje"]]
              : []),
          ].map(([id, label]) => (
            <button
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? "active" : ""}
              key={id}
              disabled={uploading}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {(error || initialError) && (
          <p className="notice error" role="alert">
            {error || initialError}
          </p>
        )}
        {message && (
          <p className="notice success" role="status">
            {message}
          </p>
        )}
        {tab === "barista" ? (
          <BaristaPanel />
        ) : tab === "marketing" ? (
          <MarketingPanel orders={orders} />
        ) : tab === "support" ? (
          <SupportPanel admin />
        ) : tab === "comments" ? (
          <CommentsPanel products={products} />
        ) : tab === "shop" ? (
          <ShopPanel />
        ) : tab === "images" ? (
          <div className="card">
            <ProductImagesPanel
              library
              onSelect={(url) => {
                setForm((previous) => ({ ...previous, imagenUrl: url }));
                setTab("catalog");
              }}
              onBusyChange={setUploading}
            />
          </div>
        ) : tab === "inventory" ? (
          <InventoryPanel action={action} busy={busy} />
        ) : tab === "logistics" && admin ? (
          <LogisticsPanel orders={orders} refreshOrders={refreshOrders} />
        ) : tab === "users" ? (
          <UsersPanel user={user} action={action} busy={busy} />
        ) : tab === "orders" ? (
          <StaffOrdersDashboard
            orders={orders}
            role={user.role}
            refresh={refreshOrders}
            action={action}
            busy={busy}
          />
        ) : tab === "kappu" ? (
          <Contest user={user} action={action} busy={busy} />
        ) : (
          <section className="stack">
            <div className="section-heading">
              <h2>{editing ? "Editar producto" : "Agregar producto"}</h2>
              <button
                className="button secondary"
                disabled={busy || uploading}
                onClick={() => action(refreshProducts)}
              >
                Actualizar
              </button>
            </div>
            <form className="card form-grid" onSubmit={save}>
              <label>
                Nombre
                <input required maxLength={120} {...field("nombre")} />
              </label>
              <label>
                Categoría
                <select {...field("categoria")}>
                  <option>CAFE</option>
                  <option>PASTELERIA</option>
                  <option>COMBO</option>
                </select>
              </label>
              <label>
                Precio en soles (S/)
                <input
                  required
                  type="number"
                  min="0.01"
                  max="99999.99"
                  step="0.01"
                  {...field("precio")}
                />
              </label>
              <label>
                {editing ? "Stock disponible" : "Stock inicial"}
                <input
                  required
                  type="number"
                  min="0"
                  max="999999"
                  step="1"
                  {...field("stock")}
                />
                <small>
                  Unidades disponibles para pedidos. Los cambios se registran en
                  inventario.
                </small>
              </label>
              <label>
                Descripción
                <input maxLength={2000} {...field("descripcion")} />
              </label>
              <div className="product-photo-field">
                <ProductImagesPanel
                  value={form.imagenUrl}
                  onSelect={(url) =>
                    setForm((previous) => ({ ...previous, imagenUrl: url }))
                  }
                  disabled={busy}
                  onBusyChange={setUploading}
                />
                <details>
                  <summary>Usar un enlace HTTPS existente</summary>
                  <label>
                    Dirección de la imagen
                    <input
                      type="text"
                      maxLength={2000}
                      pattern="https://[^\s]+|/api/v1/images/files/[a-f0-9\-]{36}\.(png|jpg)"
                      {...field("imagenUrl")}
                    />
                  </label>
                </details>
              </div>
              <label className="personalizable-toggle">
                <input
                  type="checkbox"
                  checked={form.personalizable}
                  onChange={(e) =>
                    setForm({ ...form, personalizable: e.target.checked })
                  }
                />
                Permitir tamaño, leche y extras
              </label>
              <div className="actions">
                <button className="button" disabled={busy || uploading}>
                  {editing ? "Guardar cambios" : "Agregar producto"}
                </button>
                {editing && (
                  <button
                    type="button"
                    className="button secondary"
                    disabled={busy || uploading}
                    onClick={() => {
                      setForm(blank);
                      setEditing(null);
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.idProducto}>
                      <td>
                        <div className="admin-product-summary">
                          <span className="admin-product-thumb">
                            <ProductVisual product={p} />
                          </span>
                          <div>
                            <strong>{p.nombre}</strong>
                            <p className="muted">{p.descripcion}</p>
                          </div>
                        </div>
                      </td>
                      <td>{p.categoria}</td>
                      <td>{money(p.precio)}</td>
                      <td>{p.stock || 0}</td>
                      <td>
                        <div className="actions">
                          <button
                            className="button secondary"
                            disabled={busy || uploading}
                            onClick={() => edit(p)}
                            aria-label={`Editar ${p.nombre}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="button secondary"
                            disabled={busy || uploading}
                            onClick={() => remove(p)}
                            aria-label={`Retirar ${p.nombre}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </Layout>
  );
}
