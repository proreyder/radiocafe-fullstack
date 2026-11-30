import ProductVisual from "./ProductVisual";
import { money } from "../lib/api";
import { productCategories as categories } from "../lib/productCategories";
import QuickAddButton from "./QuickAddButton";
import "../pages/FullCatalog.css";
export default function FullCatalog({
  products,
  onSelect,
  onQuickAdd,
  cart = [],
  readOnly = false,
  showIndex = true,
}) {
  const Card = readOnly ? "article" : "button";
  return (
    <section className="full-catalog">
      <h1 className="catalog-accessible-title">Catálogo de productos</h1>
      {showIndex && (
        <nav
          className="full-catalog-index"
          aria-label="Categorías del catálogo"
        >
          {Object.entries(categories)
            .filter(([id]) => products.some((p) => p.categoria === id))
            .map(([id, label]) => (
              <a key={id} href={`#variedades-${id.toLowerCase()}`}>
                {label}
              </a>
            ))}
        </nav>
      )}
      {Object.entries(categories).map(([id, label]) => {
        const list = products.filter((p) => p.categoria === id);
        return (
          list.length > 0 && (
            <section
              className="full-catalog-category"
              id={`variedades-${id.toLowerCase()}`}
              key={id}
            >
              <div className="section-heading">
                <h2>{label}</h2>
                <span>
                  {list.length} {list.length === 1 ? "variedad" : "variedades"}
                </span>
              </div>
              <div className="catalog-results-grid">
                {list.map((p) => (
                  <div className="catalog-card-wrap" key={p.idProducto}>
                    <Card
                      className="catalog-result-card"
                      {...(readOnly
                        ? {}
                        : { type: "button", onClick: () => onSelect(p) })}
                    >
                      <span className="catalog-result-image">
                        <ProductVisual product={p} />
                      </span>
                      <strong>{p.nombre}</strong>
                      {!readOnly && (
                        <span className="catalog-result-description">
                          {p.descripcion}
                        </span>
                      )}
                      <span className="catalog-result-price">
                        {!readOnly && "Desde "}
                        {money(p.precio)}
                      </span>
                      {!readOnly && (
                        <span
                          className={`catalog-availability ${p.stock ? "available" : "sold-out"}`}
                        >
                          {p.stock ? "Disponible" : "Agotado"}
                        </span>
                      )}
                    </Card>
                    {!readOnly && onQuickAdd && (
                      <QuickAddButton
                        product={p}
                        cart={cart}
                        onAdd={onQuickAdd}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )
        );
      })}
      {!products.length && (
        <p className="empty">
          Pronto encontrarás nuevas variedades en nuestro catálogo.
        </p>
      )}
    </section>
  );
}
