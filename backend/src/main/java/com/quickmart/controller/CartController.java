package com.quickmart.controller;

import com.quickmart.model.Cart;
import com.quickmart.service.CartService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cart")
public class CartController {
    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getCart(Authentication auth) {
        Cart cart = cartService.getOrCreateCart(auth.getName());
        return ResponseEntity.ok(cartService.toCartSummary(cart));
    }

    @PostMapping("/items")
    public ResponseEntity<Map<String, Object>> addItem(Authentication auth, @RequestBody Map<String, Object> body) {
        String productId = body.get("productId") == null ? "" : String.valueOf(body.get("productId"));
        int qty = body.get("quantity") instanceof Number n ? n.intValue() : 1;
        Cart cart = cartService.addItem(auth.getName(), productId, qty);
        return ResponseEntity.ok(cartService.toCartSummary(cart));
    }

    @PutMapping("/items/{productId}")
    public ResponseEntity<Map<String, Object>> updateItem(
            Authentication auth,
            @PathVariable String productId,
            @RequestBody Map<String, Object> body
    ) {
        int qty = body.get("quantity") instanceof Number n ? n.intValue() : 1;
        Cart cart = cartService.updateQuantity(auth.getName(), productId, qty);
        return ResponseEntity.ok(cartService.toCartSummary(cart));
    }

    @DeleteMapping("/items/{productId}")
    public ResponseEntity<Map<String, Object>> removeItem(Authentication auth, @PathVariable String productId) {
        Cart cart = cartService.removeItem(auth.getName(), productId);
        return ResponseEntity.ok(cartService.toCartSummary(cart));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, Object>> clearCart(Authentication auth) {
        Cart cart = cartService.clearCart(auth.getName());
        return ResponseEntity.ok(cartService.toCartSummary(cart));
    }

    @SuppressWarnings("unchecked")
    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncGuestCart(Authentication auth, @RequestBody Map<String, Object> body) {
        List<Map<String, Object>> items = body.get("items") instanceof List<?> list
                ? (List<Map<String, Object>>) list
                : List.of();
        Cart cart = cartService.syncGuestCart(auth.getName(), items);
        return ResponseEntity.ok(cartService.toCartSummary(cart));
    }
}
