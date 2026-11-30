import { useEffect, useRef } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { money } from "../lib/api";
import ProductVisual from "./ProductVisual";
import "../pages/CartPreview.css";

export default function CartPreview({
  open,
  onClose,
  onCheckout,
  onExplore,
  cart,
  products,
  subtotal,
  changeQuantity,
  remove,
}) {
  const dialog = useRef(null);
  const count = cart.reduce((sum, item) => sum + item.cantidad, 0);
  useEffect(() => {
    const element = dialog.current;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);
  function continueToCheckout() {
    if (dialog.current?.open) dialog.current.close();
    onCheckout();
  }
  function explore() {
    if (dialog.current?.open) dialog.current.close();
    onExplore();
  }
  return (
    <dialog
      ref={dialog}
      className="cart-preview"
      aria-labelledby="cart-preview-title"
      onCancel={onClose}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header className="cart-preview-header">
        <div>
          <p>RADIOCAFÉ</p>
          <h2 id="cart-preview-title">
            Tu carrito <span>({count})</span>
          </h2>
        </div>
        <button
          type="button"
          className="cart-preview-close"
          onClick={onClose}
          aria-label="Cerrar carrito"
        >
          <X size={22} />
        </button>
      </header>
      <div className="cart-preview-body">
        {cart.length ? (
          <div className="cart-preview-items">
            {cart.map((item) => {
              const product = products.find(
                (p) => p.idProducto === item.idProducto,
              );
              const totalProduct = cart
                .filter((line) => line.idProducto === item.idProducto)
                .reduce((sum, line) => sum + line.cantidad, 0);
              return (
                <article className="cart-preview-item" key={item.key}>
                  <div className="cart-preview-image">
                    <ProductVisual product={item} />
                  </div>
                  <div className="cart-preview-info">
                    <h3>{item.nombre}</h3>
                    {item.personalizacionDescripcion && (
                      <p>{item.personalizacionDescripcion}</p>
                    )}
                    <strong>{money(item.precio * item.cantidad)}</strong>
                    <div className="cart-preview-controls">
                      <div className="cart-preview-stepper">
                        <button
                          type="button"
                          aria-label={`Reducir ${item.nombre}`}
                          disabled={item.cantidad <= 1}
                          onClick={() => changeQuantity(item.key, -1)}
                        >
                          <Minus size={14} />
                        </button>
                        <span>{item.cantidad}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar ${item.nombre}`}
                          disabled={
                            !product ||
                            totalProduct >= product.stock ||
                            item.cantidad >= 99
                          }
                          onClick={() => changeQuantity(item.key, 1)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="cart-preview-remove"
                        onClick={() => remove(item.key)}
                        aria-label={`Quitar ${item.nombre}`}
                      >
                        <Trash2 size={15} /> Quitar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cart-preview-empty">
            <span>
              <ShoppingBag size={28} />
            </span>
            <h3>Tu carrito está esperando</h3>
            <p>
              Elige algo delicioso de nuestra carta y vuelve aquí para completar
              tu pedido.
            </p>
            <button
              type="button"
              className="cart-preview-explore"
              onClick={explore}
            >
              Explorar el menú <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
      {cart.length > 0 && (
        <footer className="cart-preview-footer">
          <div>
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>
          <p>El envío y los descuentos se calculan en el siguiente paso.</p>
          <button
            type="button"
            className="cart-preview-continue"
            onClick={continueToCheckout}
          >
            Continuar con mi pedido <ArrowRight size={18} />
          </button>
          <button type="button" className="cart-preview-keep" onClick={onClose}>
            Seguir explorando
          </button>
        </footer>
      )}
    </dialog>
  );
}
