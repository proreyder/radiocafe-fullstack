import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../pages/GuestCheckout.css";
import {
  X,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  ShieldCheck,
  MapPin,
  Wallet,
  CreditCard,
  Smartphone,
} from "lucide-react";
import { money } from "../lib/api";
import ProductVisual from "./ProductVisual";
import SiteHeader from "./SiteHeader";
import "../pages/Experience.css";
export default function Checkout({
  guest = false,
  contact,
  setContact,
  navigation,
  tools,
  dialogRef,
  open,
  onClose,
  onExplore,
  cart,
  delivery,
  setDelivery,
  paymentMethod,
  setPaymentMethod,
  address,
  setAddress,
  couponInput,
  setCouponInput,
  couponCode,
  applyCoupon,
  removeCoupon,
  quoteError,
  quoteReady,
  quote,
  subtotal,
  shipping,
  discount,
  changeQuantity,
  remove,
  onCheckout,
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setError("");
      if (dialogRef.current) dialogRef.current.scrollTop = 0;
    }
  }, [open, dialogRef]);
  const count = cart.reduce((n, p) => n + p.cantidad, 0);
  async function submit(e) {
    e.preventDefault();
    if (busy || !cart.length || !quoteReady || quoteError) return;
    setError("");
    setBusy(true);
    try {
      await onCheckout();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialogRef}
      className="checkout-screen"
      aria-labelledby="checkout-title"
      onCancel={(e) => {
        if (busy) e.preventDefault();
        else onClose();
      }}
      onClose={onClose}
    >
      {open && (
        <SiteHeader
          navigation={navigation}
          tools={tools}
          onNavigate={onClose}
          disabled={busy}
        />
      )}
      <header className="checkout-header">
        <span className="checkout-section-label">Tu pedido</span>
        <button
          type="button"
          disabled={busy}
          aria-label="Cerrar pedido"
          onClick={onClose}
        >
          <X size={23} />
          <span>Seguir comprando</span>
        </button>
      </header>
      <div className="checkout-intro">
        <p className="eyebrow">TU PRÓXIMA PAUSA ESTÁ CASI LISTA</p>
        <h1 id="checkout-title">Tu pedido, con cariño.</h1>
        <p>Revisa tus favoritos y elige cómo recibirlos.</p>
      </div>
      <form className="checkout-layout" onSubmit={submit}>
        <section
          className="checkout-products"
          aria-label="Productos de mi pedido"
        >
          <div className="checkout-section-title">
            <ShoppingBag size={23} />
            <h2>Tu carrito</h2>
            <span>
              {count} {count === 1 ? "producto" : "productos"}
            </span>
          </div>
          <div className="checkout-delivery">
            <h3>
              <MapPin size={18} />
              ¿Cómo quieres recibirlo?
            </h3>
            <div className="delivery-toggle">
              <button
                type="button"
                disabled={busy}
                className={delivery === "PICKUP" ? "selected" : ""}
                onClick={() => setDelivery("PICKUP")}
              >
                Recojo en local
              </button>
              <button
                type="button"
                disabled={busy}
                className={delivery === "DELIVERY" ? "selected" : ""}
                onClick={() => setDelivery("DELIVERY")}
              >
                Delivery
              </button>
            </div>
            {delivery === "DELIVERY" && (
              <label>
                Dirección de entrega
                <input
                  required
                  disabled={busy}
                  maxLength={500}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Calle, número y referencia"
                />
              </label>
            )}
          </div>
          {guest && cart.length > 0 && (
            <section className="guest-contact" aria-label="Datos del invitado">
              <h3>¿A nombre de quién preparamos el pedido?</h3>
              <div className="guest-choice">
                <strong>Continuar como invitado</strong>
                <Link to="/?acceso=login&volver=carrito">
                  Ya tengo cuenta · Iniciar sesión
                </Link>
              </div>
              <p>
                No necesitas registrarte. Usaremos estos datos para atender tu
                pedido.
              </p>
              <label>
                Nombre completo
                <input
                  required
                  autoComplete="name"
                  maxLength={100}
                  disabled={busy}
                  value={contact.nombre}
                  onChange={(e) =>
                    setContact({ ...contact, nombre: e.target.value })
                  }
                />
              </label>
              <label>
                Teléfono de contacto
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  minLength={7}
                  maxLength={30}
                  disabled={busy}
                  value={contact.telefono}
                  onChange={(e) =>
                    setContact({ ...contact, telefono: e.target.value })
                  }
                />
              </label>
              <label>
                Correo electrónico
                <input
                  required
                  type="email"
                  autoComplete="email"
                  maxLength={150}
                  disabled={busy}
                  value={contact.correo}
                  onChange={(e) =>
                    setContact({ ...contact, correo: e.target.value })
                  }
                />
              </label>
              <p>
                Al confirmar recibirás tu enlace privado de seguimiento en
                pantalla. Guárdalo para consultar el estado y el tiempo de
                preparación.
              </p>
            </section>
          )}
          {!cart.length ? (
            <div className="checkout-empty">
              <ShoppingBag size={52} strokeWidth={1.2} />
              <h3>Tu carrito espera algo rico</h3>
              <p>Explora la carta y encuentra tu próxima pausa favorita.</p>
              <button type="button" className="button" onClick={onExplore}>
                Explorar el menú
              </button>
            </div>
          ) : (
            <div className="checkout-items">
              {cart.map((line) => (
                <article className="checkout-item" key={line.key}>
                  <div className="checkout-item-photo">
                    <ProductVisual product={line} />
                  </div>
                  <div className="checkout-item-info">
                    <h3>{line.nombre}</h3>
                    {line.personalizacionDescripcion && (
                      <p>{line.personalizacionDescripcion}</p>
                    )}
                    <small>{money(line.precio)} por unidad</small>
                    <div className="checkout-item-controls">
                      <div className="order-stepper">
                        <button
                          type="button"
                          aria-label={`Reducir ${line.nombre}`}
                          disabled={busy || line.cantidad <= 1}
                          onClick={() => changeQuantity(line.key, -1)}
                        >
                          <Minus size={16} />
                        </button>
                        <span>{line.cantidad}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar ${line.nombre}`}
                          disabled={busy || line.cantidad >= 99}
                          onClick={() => changeQuantity(line.key, 1)}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="checkout-remove"
                        aria-label={`Quitar ${line.nombre}`}
                        disabled={busy}
                        onClick={() => remove(line.key)}
                      >
                        <Trash2 size={17} />
                        Quitar
                      </button>
                    </div>
                  </div>
                  <strong className="checkout-item-total">
                    {money(line.precio * line.cantidad)}
                  </strong>
                </article>
              ))}
            </div>
          )}
          <p className="checkout-care">
            <ShieldCheck size={19} />
            Cada producto se prepara al confirmar tu pedido.
          </p>
        </section>
        <aside className="checkout-payment" aria-label="Resumen y pago">
          <div className="checkout-section-title">
            <Wallet size={22} />
            <h2>Resumen y pago</h2>
          </div>
          <div className="checkout-coupon">
            <label>
              ¿Tienes un cupón?
              <input
                maxLength={30}
                disabled={busy}
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Código de descuento"
                aria-label="Cupón de descuento"
              />
            </label>
            <button
              type="button"
              className="button secondary"
              disabled={busy || !cart.length}
              onClick={applyCoupon}
            >
              Aplicar cupón
            </button>
            {couponCode && (
              <button
                type="button"
                disabled={busy}
                className="text-button"
                onClick={removeCoupon}
              >
                Quitar cupón
              </button>
            )}
            {quoteError && (
              <p className="notice error" role="alert">
                {quoteError}
              </p>
            )}
          </div>
          <div className="checkout-summary">
            <div>
              <span>Subtotal</span>
              <strong>{money(subtotal)}</strong>
            </div>
            {discount > 0 && (
              <div className="checkout-discount">
                <span>{quote?.titulo || "Descuento"}</span>
                <strong>−{money(discount)}</strong>
              </div>
            )}
            <div>
              <span>{delivery === "PICKUP" ? "Recojo en local" : "Envío"}</span>
              <strong>{shipping ? money(shipping) : "Gratis"}</strong>
            </div>
            <div className="checkout-total">
              <span>Total estimado</span>
              <strong>{money(subtotal - discount + shipping)}</strong>
            </div>
          </div>
          <fieldset className="checkout-payment-choices">
            <legend>¿Cómo prefieres pagar?</legend>
            <div>
              {[
                ["EFECTIVO", "Efectivo", Wallet],
                ["TARJETA", "Tarjeta", CreditCard],
                ["YAPE", "Yape", Smartphone],
              ].map(([value, label, Icon]) => (
                <label
                  className={`checkout-payment-option ${paymentMethod === value ? "selected" : ""}`}
                  key={value}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={value}
                    checked={paymentMethod === value}
                    disabled={busy}
                    onChange={() => setPaymentMethod(value)}
                  />
                  <Icon size={20} aria-hidden="true" />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <p>
              Elige tu medio de pago. Pagarás al{" "}
              {delivery === "PICKUP" ? "recoger" : "recibir"}; no se realiza
              ningún cobro en línea.
            </p>
          </fieldset>
          {error && (
            <p role="alert" className="notice error">
              {error}
            </p>
          )}
          <button
            className="button checkout-confirm"
            disabled={
              busy || !cart.length || !quoteReady || Boolean(quoteError)
            }
          >
            {busy ? "Confirmando tu pedido…" : "Confirmar mi pedido"}
          </button>
          <p className="checkout-small-print">
            {guest
              ? "El precio final se valida con el catálogo. Verás el tiempo de preparación en tu enlace privado de seguimiento."
              : "El precio final se valida con el catálogo. El barista te enviará el tiempo de preparación a tus notificaciones."}
          </p>
        </aside>
      </form>
    </dialog>
  );
}
