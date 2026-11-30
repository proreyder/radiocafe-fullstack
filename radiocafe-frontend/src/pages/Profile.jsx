import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  UserRound,
  ShieldCheck,
  ReceiptText,
  LogOut,
  Download,
  Camera,
  Wallet,
} from "lucide-react";
import Layout from "../components/Layout";
import { ProfileAvatar } from "../components/ProfileMenu";
import { useAuth } from "../context/useAuth";
import { api, money } from "../lib/api";
import useAction from "../lib/useAction";
import "./Account.css";
const labels = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO: "Listo",
  EN_CAMINO: "En camino",
  ENTREGADO: "Entregado",
  CANCELLED: "Cancelado",
  CANCELADO: "Cancelado",
};
export default function Profile() {
  const { user, updateUser, logout } = useAuth(),
    navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const section = ["security", "activity"].includes(params.get("seccion"))
    ? params.get("seccion")
    : "profile";
  const [form, setForm] = useState({
    nombre: user.nombre,
    telefono: user.telefono || "",
    direccion: user.direccion || "",
  });
  const [password, setPassword] = useState({
    actual: "",
    nueva: "",
    confirm: "",
  });
  const [activity, setActivity] = useState(null),
    [loading, setLoading] = useState(false),
    [activityError, setActivityError] = useState(""),
    [filter, setFilter] = useState("all");
  const { busy, error, message, action } = useAction();
  useEffect(() => {
    if (section !== "activity") return;
    const controller = new AbortController();
    const load = () => {
      setLoading(true);
      api("/account/activity", { signal: controller.signal })
        .then((data) => {
          if (!controller.signal.aborted) {
            setActivity(data);
            setActivityError("");
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) setActivityError(e.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    };
    load();
    window.addEventListener("orders-updated", load);
    return () => {
      controller.abort();
      window.removeEventListener("orders-updated", load);
    };
  }, [section]);
  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    await action(async () => {
      const saved = await api("/account/profile", {
        method: "PATCH",
        body: form,
      });
      updateUser(saved);
      setForm({
        nombre: saved.nombre,
        telefono: saved.telefono || "",
        direccion: saved.direccion || "",
      });
    }, "Tu información se guardó correctamente.");
  }
  async function changePassword(e) {
    e.preventDefault();
    if (busy) return;
    await action(async () => {
      if (password.nueva !== password.confirm)
        throw new Error("Las contraseñas nuevas no coinciden.");
      const saved = await api("/account/password", {
        method: "PUT",
        body: { actual: password.actual, nueva: password.nueva },
      });
      updateUser(saved);
      setPassword({ actual: "", nueva: "", confirm: "" });
    }, "Contraseña actualizada. Esta ventana sigue conectada; las otras sesiones de tu cuenta deberán volver a iniciar sesión.");
  }
  async function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await action(async () => {
      if (
        !["image/jpeg", "image/png"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
      )
        throw new Error("Elige una foto JPG o PNG de hasta 5 MB.");
      const body = new FormData();
      body.append("file", file);
      updateUser(await api("/account/avatar", { method: "POST", body }));
    }, "Foto de perfil actualizada.");
  }
  const movements = (activity?.movimientos || []).filter(
    (m) =>
      filter === "all" ||
      (filter === "delivered" && m.estado === "ENTREGADO") ||
      (filter === "cancelled" &&
        ["CANCELLED", "CANCELADO"].includes(m.estado)) ||
      (filter === "pending" &&
        !["ENTREGADO", "CANCELLED", "CANCELADO"].includes(m.estado)),
  );
  function download() {
    const rows = [
      [
        "Pedido",
        "Fecha",
        "Estado",
        "Subtotal PEN",
        "Descuento PEN",
        "Envio PEN",
        "Total PEN",
      ],
      ...movements.map((m) => [
        m.pedido,
        m.fecha,
        labels[m.estado] || m.estado,
        m.subtotal,
        m.descuento,
        m.envio,
        m.total,
      ]),
    ];
    const text =
      "\uFEFF" +
      rows
        .map((row) =>
          row
            .map(
              (value) => '"' + String(value ?? "").replaceAll('"', '""') + '"',
            )
            .join(","),
        )
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "radiocafe-mis-pedidos.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <Layout variant={user.role === "CLIENTE" ? "ordering" : "default"}>
      <main className="container page account-page">
        <p className="eyebrow">TU ESPACIO EN RADIOCAFÉ</p>
        <h1>Mi cuenta</h1>
        <p>Tu información, seguridad y pedidos en un solo lugar.</p>
        <div className="account-layout">
          <aside className="account-sidebar card">
            <ProfileAvatar user={user} large />
            <h2>{user.nombre}</h2>
            <p>{user.correo}</p>
            <label className="account-photo-label">
              <Camera size={18} />
              Cambiar foto de perfil
              <input
                type="file"
                accept="image/png,image/jpeg,.jpg,.jpeg,.png"
                aria-label="Subir foto de perfil"
                disabled={busy}
                onChange={(e) => void upload(e)}
              />
            </label>
            <small>
              JPG o PNG · Hasta 5 MB. Solo tu cuenta puede acceder a esta foto.
            </small>
            {user.fotoUrl && (
              <button
                className="text-button"
                disabled={busy}
                onClick={() =>
                  action(
                    async () =>
                      updateUser(
                        await api("/account/avatar", { method: "DELETE" }),
                      ),
                    "Foto retirada de tu perfil.",
                  )
                }
              >
                Quitar foto
              </button>
            )}
            <nav aria-label="Secciones de mi cuenta">
              {[
                ["profile", "Datos personales", UserRound],
                ["security", "Seguridad y contraseña", ShieldCheck],
                ["activity", "Pedidos y movimientos", ReceiptText],
              ].map(([key, label, Icon]) => (
                <button
                  key={key}
                  disabled={busy}
                  className={section === key ? "active" : ""}
                  onClick={() =>
                    setParams(key === "profile" ? {} : { seccion: key })
                  }
                >
                  <Icon size={19} />
                  {label}
                </button>
              ))}
              <button
                className="account-exit"
                disabled={busy}
                onClick={() =>
                  action(async () => {
                    await logout();
                    navigate("/");
                  })
                }
              >
                <LogOut size={19} />
                Cerrar sesión
              </button>
            </nav>
          </aside>
          <section className="account-content">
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
            {section === "profile" ? (
              <form className="card stack" onSubmit={save}>
                <div>
                  <p className="eyebrow">SOBRE TI</p>
                  <h2>Información personal</h2>
                </div>
                <label>
                  Nombre de usuario
                  <input
                    required
                    maxLength={100}
                    autoComplete="name"
                    {...field("nombre")}
                  />
                </label>
                <label>
                  Correo de acceso
                  <input
                    type="email"
                    readOnly
                    value={user.correo}
                    autoComplete="email"
                  />
                  <small>
                    Este correo identifica tu cuenta y se mantiene como dato de
                    acceso.
                  </small>
                </label>
                <label>
                  Teléfono
                  <input
                    type="tel"
                    maxLength={20}
                    autoComplete="tel"
                    {...field("telefono")}
                  />
                </label>
                <label>
                  Dirección habitual
                  <textarea
                    maxLength={500}
                    autoComplete="street-address"
                    {...field("direccion")}
                  />
                  <small>
                    Se usará como dirección inicial al elegir delivery.
                  </small>
                </label>
                <button className="button" disabled={busy}>
                  Guardar mi información
                </button>
              </form>
            ) : section === "security" ? (
              <form className="card stack" onSubmit={changePassword}>
                <div>
                  <p className="eyebrow">ACCESO PROTEGIDO</p>
                  <h2>Cambiar contraseña</h2>
                  <p>Elige una contraseña de 8 a 72 caracteres.</p>
                </div>
                <label>
                  Contraseña actual
                  <input
                    required
                    type="password"
                    maxLength={72}
                    autoComplete="current-password"
                    value={password.actual}
                    onChange={(e) =>
                      setPassword({ ...password, actual: e.target.value })
                    }
                  />
                </label>
                <label>
                  Nueva contraseña
                  <input
                    required
                    type="password"
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    value={password.nueva}
                    onChange={(e) =>
                      setPassword({ ...password, nueva: e.target.value })
                    }
                  />
                </label>
                <label>
                  Repetir nueva contraseña
                  <input
                    required
                    type="password"
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    value={password.confirm}
                    onChange={(e) =>
                      setPassword({ ...password, confirm: e.target.value })
                    }
                  />
                </label>
                <p className="account-security-note">
                  Al guardar, se cerrarán las otras sesiones de esta misma
                  cuenta. Las cuentas de otros usuarios mantendrán su sesión.
                </p>
                <button className="button" disabled={busy}>
                  Actualizar contraseña
                </button>
              </form>
            ) : (
              <div className="stack">
                <div>
                  <p className="eyebrow">HISTORIAL DE TU ACTIVIDAD</p>
                  <h2>Pedidos y movimientos</h2>
                  <p>
                    Consulta los importes, descuentos y estados de tus pedidos.
                  </p>
                </div>
                {activityError && (
                  <p className="notice error" role="alert">
                    {activityError}
                  </p>
                )}
                {loading && <p role="status">Cargando tus movimientos…</p>}
                {activity && (
                  <>
                    <div className="account-totals">
                      <article>
                        <Wallet size={22} />
                        <span>Pedidos no cancelados</span>
                        <strong>{money(activity.pedidosVigentes)}</strong>
                      </article>
                      <article>
                        <span>Pedidos entregados</span>
                        <strong>{money(activity.entregados)}</strong>
                      </article>
                      <article>
                        <span>Importe cancelado</span>
                        <strong>{money(activity.cancelados)}</strong>
                      </article>
                      <article>
                        <span>Descuentos en pedidos vigentes</span>
                        <strong>{money(activity.descuentos)}</strong>
                      </article>
                    </div>
                    <p className="account-money-note">
                      Los importes corresponden a pedidos registrados. El pago
                      se realiza al recoger o recibir; este historial no
                      acredita cobros, reembolsos ni saldo de una billetera.
                    </p>
                    <div className="account-movement-tools">
                      <label>
                        Filtrar movimientos
                        <select
                          value={filter}
                          onChange={(e) => setFilter(e.target.value)}
                        >
                          <option value="all">Todos</option>
                          <option value="pending">Pendientes de entrega</option>
                          <option value="delivered">Entregados</option>
                          <option value="cancelled">Cancelados</option>
                        </select>
                      </label>
                      <button
                        className="button secondary"
                        disabled={!movements.length}
                        onClick={download}
                      >
                        <Download size={17} />
                        Descargar CSV
                      </button>
                    </div>
                    {movements.length ? (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Pedido</th>
                              <th>Fecha</th>
                              <th>Estado</th>
                              <th>Descuento</th>
                              <th>Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {movements.map((m) => (
                              <tr key={m.pedido}>
                                <td>
                                  #{m.pedido}
                                  <small>{m.unidades} productos</small>
                                </td>
                                <td>
                                  {new Date(m.fecha).toLocaleString("es-PE")}
                                </td>
                                <td>{labels[m.estado] || m.estado}</td>
                                <td>{money(m.descuento)}</td>
                                <td>
                                  <strong>{money(m.total)}</strong>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="empty">
                        No hay movimientos con este filtro.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </Layout>
  );
}
