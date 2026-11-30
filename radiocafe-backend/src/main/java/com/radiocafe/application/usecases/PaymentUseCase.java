package com.radiocafe.application.usecases;

import com.radiocafe.domain.model.*;
import com.radiocafe.domain.ports.in.NotificationUseCase;
import com.radiocafe.domain.ports.out.OrderRepositoryPort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentUseCase {
    private final OrderRepositoryPort orders;
    private final NotificationUseCase notifications;
    public PaymentUseCase(OrderRepositoryPort orders, NotificationUseCase notifications) {
        this.orders = orders;
        this.notifications = notifications;
    }
    @Transactional
    public Pedido declarar(Long id, Long owner) {
        var order = orders.bloquearPorId(id).orElseThrow(() -> BusinessException.noEncontrado("Pedido no encontrado."));
        if (!java.util.Objects.equals(owner, order.getIdUsuario())) throw new AccessDeniedException("Este pedido pertenece a otro cliente.");
        order.declararPago();
        var saved = orders.guardar(order);
        notifications.enviarRol(Rol.ADMINISTRADOR, owner, "PAGO", "Pago por revisar #" + id,
                "El cliente declaró un pago por Yape. Comprueba el abono antes de confirmarlo.", "/admin?seccion=orders");
        return saved;
    }
    @Transactional
    public Pedido revisar(Long id, boolean confirmed, Long actor) {
        var order = orders.bloquearPorId(id).orElseThrow(() -> BusinessException.noEncontrado("Pedido no encontrado."));
        order.revisarPago(confirmed);
        var saved = orders.guardar(order);
        if (order.getIdUsuario() != null) notifications.enviar(order.getIdUsuario(), actor, "PAGO", "Pago del pedido #" + id,
                confirmed ? "El administrador confirmó tu pago." : "El administrador no pudo verificar tu pago. Comunícate con la cafetería.", "/catalogo?seccion=orders");
        return saved;
    }
}
