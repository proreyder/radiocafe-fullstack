import { useState } from "react";
import { api, money } from "../lib/api";
import "../pages/YapePayment.css";

const states = {
  PENDIENTE: "Pendiente de pago",
  POR_VERIFICAR: "Pago declarado · pendiente de verificación",
  CONFIRMADO: "Pago confirmado por el administrador",
  RECHAZADO: "Pago no verificado",
};

export default function YapePayment({ order, token, onUpdated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (order.metodoPago !== "YAPE" || !order.estadoPago) return null;

  const report = async () => {
    setBusy(true);
    setError("");
    try {
      const guest = Boolean(token);
      const updated = await api(guest ? `/guest/orders/${order.idPedido}/payment` : `/orders/${order.idPedido}/payment`, {
        method: "POST",
        headers: guest ? { "X-Order-Token": token } : {},
      });
      await onUpdated(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const canReport = ["PENDIENTE", "RECHAZADO"].includes(order.estadoPago) && order.estadoPedido !== "CANCELLED";
  return (
    <section className="yape-payment" aria-label="Pago por Yape">
      <div>
        <span className="yape-label">PAGO CON YAPE</span>
        <h3>Tu pedido, a un paso</h3>
        <p>Escanea el QR y verifica el destinatario antes de enviar {money(order.total)}.</p>
      </div>
      <div className="yape-qr" role="img" aria-label="QR de Yape de Reyder Alvarado Mamani" />
      <p className="yape-recipient">Destinatario: <strong>Reyder Alvarado Mamani</strong></p>
      <strong className="yape-status">{states[order.estadoPago]}</strong>
      {order.estadoPago === "RECHAZADO" && <p>No pudimos verificar el abono. Comunícate con la cafetería antes de volver a declararlo.</p>}
      {error && <p role="alert">{error}</p>}
      {canReport && <button className="button" type="button" disabled={busy} onClick={report}>{busy ? "Enviando…" : "Ya realicé el pago"}</button>}
    </section>
  );
}
