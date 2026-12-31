package com.quickmart.controller;

import com.quickmart.model.Order;
import com.quickmart.service.OrderService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/promo")
    public ResponseEntity<Map<String, Object>> validatePromo(@RequestBody Map<String, Object> body) {
        String code = body.get("code") == null ? "" : String.valueOf(body.get("code"));
        double subtotal = body.get("subtotal") instanceof Number n ? n.doubleValue() : 0;
        return ResponseEntity.ok(orderService.validatePromo(code, subtotal));
    }

    @PostMapping
    public ResponseEntity<Order> placeOrder(Authentication auth, @RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.placeOrder(auth.getName(), body));
    }

    @GetMapping
    public ResponseEntity<List<Order>> getMyOrders(Authentication auth) {
        return ResponseEntity.ok(orderService.getUserOrders(auth.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrder(Authentication auth, @PathVariable String id) {
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(orderService.getOrderById(auth.getName(), id, isAdmin));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<Order> cancelOrder(Authentication auth, @PathVariable String id) {
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(orderService.cancelOrder(auth.getName(), id, isAdmin));
    }
}
