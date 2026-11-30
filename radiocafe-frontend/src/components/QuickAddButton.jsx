import { Plus } from "lucide-react";

export default function QuickAddButton({ product, cart, onAdd }) {
  const quantityInCart = cart
    .filter((item) => item.idProducto === product.idProducto)
    .reduce((total, item) => total + item.cantidad, 0);
  const unavailable =
    !product.stock || quantityInCart >= Math.min(product.stock, 99);
  const label = product.personalizable ? "Personalizar" : "Agregar";

  return (
    <button
      type="button"
      className="catalog-quick-add"
      aria-label={`${label} ${product.nombre}`}
      title={
        product.personalizable ? "Personalizar producto" : "Agregar al carrito"
      }
      disabled={unavailable}
      onClick={() => onAdd(product)}
    >
      <Plus size={20} aria-hidden="true" />
    </button>
  );
}
