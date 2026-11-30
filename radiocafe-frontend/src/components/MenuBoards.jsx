import "../pages/MenuBoards.css";
import { Link } from "react-router-dom";

const boards = [
  { image: "/images/pizarra-cafes.png", alt: "Pizarra de café con croissant, capuchino y torta" },
  { image: "/images/pizarra-infusiones.png", alt: "Pizarra de infusiones naturales y cafés de especialidad" },
  { image: "/images/pizarra-antojitos.png", alt: "Pizarra de empanadas, waffles y frappés" },
];

export default function MenuBoards() {
  return (
    <section className="menu-boards" aria-labelledby="menu-boards-title">
      <h2 id="menu-boards-title">Nuestras pizarras.</h2>
      <div className="menu-boards-grid">
        {boards.map((board) => (
          <figure className="menu-board" key={board.image}>
            <img src={board.image} alt={board.alt} loading="lazy" />
          </figure>
        ))}
      </div>
      <Link className="ribbon-link menu-boards-button" to="/catalogo">Explora nuestro menú</Link>
      <small className="menu-boards-note">Consulta los precios y la disponibilidad actuales en el menú.</small>
    </section>
  );
}
