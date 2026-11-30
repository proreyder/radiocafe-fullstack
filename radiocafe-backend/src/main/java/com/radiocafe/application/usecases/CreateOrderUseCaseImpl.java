package com.radiocafe.application.usecases;

import com.radiocafe.domain.model.*;
import com.radiocafe.domain.ports.in.CreateOrderUseCase;
import com.radiocafe.domain.ports.in.CommerceUseCase;
import com.radiocafe.domain.ports.in.NotificationUseCase;
import com.radiocafe.domain.ports.out.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.TreeMap;

@Service
public class CreateOrderUseCaseImpl implements CreateOrderUseCase {
    private final OrderRepositoryPort orders;
    private final ProductRepositoryPort products;
    private final InventoryRepositoryPort inventory;
    private final NotificationUseCase notifications;
    private final CommerceUseCase commerce;

    public CreateOrderUseCaseImpl(
            OrderRepositoryPort orders,
            ProductRepositoryPort products,
            InventoryRepositoryPort inventory,
            CommerceUseCase commerce,
            NotificationUseCase notifications) {
        this.orders = orders;
        this.products = products;
        this.inventory = inventory;
        this.commerce = commerce;
        this.notifications = notifications;
    }
    @Override
    @Transactional
    public Pedido crearPedido(Pedido pedido) {
        validarPedido(pedido);
        Map<Long, Integer> cantidades = agruparCantidades(pedido);
        Map<Long, Producto> catalogo = bloquearProductos(cantidades);
        completarDetalles(pedido, catalogo);

        for (var entrada : cantidades.entrySet()) {
            Producto producto = catalogo.get(entrada.getKey());
            products.guardar(producto.conStock(producto.stockDisponible() - entrada.getValue()));
        }

        pedido.setIdPedido(null);
        pedido.setEstadoPedido(EstadoPedido.PENDIENTE);
        if ("YAPE".equals(pedido.getMetodoPago())) pedido.setEstadoPago(EstadoPago.PENDIENTE);
        pedido.setStockDescontado(true);
        pedido.recalcularTotales();

        var descuento = commerce.descuento(pedido.getSubtotal(), pedido.getCodigoCupon());
        pedido.aplicarDescuento(descuento.importe(), descuento.codigo(), descuento.titulo());
        Pedido guardado = orders.guardar(pedido);

        for (var entrada : cantidades.entrySet()) {
            Producto producto = catalogo.get(entrada.getKey());
            inventory.registrar(new MovimientoInventario(
                    null, producto.idProducto(), producto.nombre(), -entrada.getValue(),
                    producto.stockDisponible() - entrada.getValue(), "VENTA", "Confirmación de pedido",
                    pedido.getIdUsuario(), guardado.getIdPedido(), LocalDateTime.now()));
        }

        notifications.enviarRol(Rol.BARISTA, pedido.getIdUsuario(), "PEDIDO",
                "Nuevo pedido #" + guardado.getIdPedido(),
                "Hay un nuevo pedido pendiente de preparación.", "/admin?seccion=orders");
        if (pedido.getIdUsuario() == null) {
            notifications.enviarRol(Rol.ADMINISTRADOR, null, "PEDIDO",
                    "Pedido de invitado #" + guardado.getIdPedido(),
                    "Nuevo pedido sin cuenta. Los datos de contacto están en el panel de pedidos.",
                    "/admin?seccion=orders");
        }
        return guardado;
    }

    private void validarPedido(Pedido pedido) {
        if (pedido.getDetalles() == null || pedido.getDetalles().isEmpty()) {
            throw new IllegalArgumentException("Un pedido debe contener productos.");
        }
        if (pedido.getTipoEntrega() == null) {
            throw new IllegalArgumentException("Indica el tipo de entrega.");
        }
        if (pedido.getTipoEntrega() == TipoEntrega.DELIVERY
                && (pedido.getDireccionEntrega() == null || pedido.getDireccionEntrega().isBlank())) {
            throw new IllegalArgumentException("El delivery requiere dirección.");
        }
    }

    private Map<Long, Integer> agruparCantidades(Pedido pedido) {
        // Bloquear los productos en el mismo orden reduce los conflictos entre pedidos.
        Map<Long, Integer> cantidades = new TreeMap<>();
        for (var detalle : pedido.getDetalles()) {
            if (detalle.getIdProducto() == null || detalle.getCantidad() == null
                    || detalle.getCantidad() < 1 || detalle.getCantidad() > 99) {
                throw new IllegalArgumentException("La cantidad debe estar entre 1 y 99.");
            }
            cantidades.merge(detalle.getIdProducto(), detalle.getCantidad(), Integer::sum);
        }
        return cantidades;
    }

    private Map<Long, Producto> bloquearProductos(Map<Long, Integer> cantidades) {
        Map<Long, Producto> catalogo = new TreeMap<>();
        for (var entrada : cantidades.entrySet()) {
            Producto producto = products.bloquearPorId(entrada.getKey())
                    .filter(p -> Boolean.TRUE.equals(p.disponible()))
                    .orElseThrow(() -> BusinessException.noEncontrado("Producto no disponible."));
            if (producto.stockDisponible() < entrada.getValue()) {
                throw BusinessException.conflicto("Stock insuficiente para " + producto.nombre()
                        + ". Disponible: " + producto.stockDisponible() + ".");
            }
            catalogo.put(entrada.getKey(), producto);
        }
        return catalogo;
    }

    private void completarDetalles(Pedido pedido, Map<Long, Producto> catalogo) {
        for (var detalle : pedido.getDetalles()) {
            Producto producto = catalogo.get(detalle.getIdProducto());
            detalle.setNombreProducto(producto.nombre());
            if (detalle.getPersonalizacion() == null) {
                detalle.setPrecioUnitario(producto.precio());
                detalle.setPersonalizacionDescripcion(null);
            } else {
                var configurado = detalle.getPersonalizacion().aplicar(producto);
                detalle.setPrecioUnitario(configurado.precio());
                detalle.setPersonalizacionDescripcion(configurado.descripcion());
            }
        }
    }
}
