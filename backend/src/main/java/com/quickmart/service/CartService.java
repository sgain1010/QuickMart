package com.quickmart.service;

import com.quickmart.exception.ApiException;
import com.quickmart.model.Cart;
import com.quickmart.model.CartItem;
import com.quickmart.model.Product;
import com.quickmart.repository.CartRepository;
import com.quickmart.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Service
public class CartService {
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;

    public CartService(CartRepository cartRepository, ProductRepository productRepository) {
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
    }

    public Cart getOrCreateCart(String userId) {
        return cartRepository.findByUserId(userId).orElseGet(() -> cartRepository.save(new Cart(userId)));
    }

    public Cart addItem(String userId, String productId, int quantity) {
        if (productId == null || productId.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
        }
        int qty = Math.max(1, quantity);
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));

        if (product.getStock() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This product is currently out of stock.");
        }

        Cart cart = getOrCreateCart(userId);
        Optional<CartItem> existing = cart.getItems().stream()
                .filter(i -> i.getProductId().equals(productId))
                .findFirst();

        if (existing.isPresent()) {
            CartItem item = existing.get();
            int nextQty = Math.min(item.getQuantity() + qty, product.getStock());
            item.setQuantity(nextQty);
            item.setPrice(product.getPrice());
            item.setOriginalPrice(product.getOriginalPrice());
            item.setName(product.getName());
            item.setImageUrl(product.getImageUrl());
            item.setUnit(product.getUnit());
        } else {
            int cappedQty = Math.min(qty, product.getStock());
            cart.getItems().add(new CartItem(
                    product.getId(),
                    product.getName(),
                    product.getImageUrl(),
                    product.getCategory(),
                    product.getUnit(),
                    product.getPrice(),
                    product.getOriginalPrice(),
                    cappedQty
            ));
        }
        cart.setUpdatedAt(Instant.now());
        return cartRepository.save(cart);
    }

    public Cart updateQuantity(String userId, String productId, int quantity) {
        Cart cart = getOrCreateCart(userId);
        if (quantity <= 0) {
            cart.getItems().removeIf(i -> i.getProductId().equals(productId));
        } else {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));
            CartItem item = cart.getItems().stream()
                    .filter(i -> i.getProductId().equals(productId))
                    .findFirst()
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Item not in cart."));
            int cappedQty = Math.min(quantity, Math.max(1, product.getStock()));
            item.setQuantity(cappedQty);
            item.setPrice(product.getPrice());
            item.setOriginalPrice(product.getOriginalPrice());
        }
        cart.setUpdatedAt(Instant.now());
        return cartRepository.save(cart);
    }

    public Cart removeItem(String userId, String productId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().removeIf(i -> i.getProductId().equals(productId));
        cart.setUpdatedAt(Instant.now());
        return cartRepository.save(cart);
    }

    public Cart clearCart(String userId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().clear();
        cart.setUpdatedAt(Instant.now());
        return cartRepository.save(cart);
    }

    public Cart syncGuestCart(String userId, List<Map<String, Object>> guestItems) {
        Cart cart = getOrCreateCart(userId);
        if (guestItems != null) {
            for (Map<String, Object> raw : guestItems) {
                Object pidObj = raw.get("productId");
                Object qtyObj = raw.get("quantity");
                if (pidObj == null) continue;
                String pid = String.valueOf(pidObj);
                int qty = qtyObj instanceof Number n ? n.intValue() : 1;
                if (qty <= 0) continue;

                productRepository.findById(pid).ifPresent(product -> {
                    if (product.getStock() <= 0) return;
                    Optional<CartItem> existing = cart.getItems().stream()
                            .filter(i -> i.getProductId().equals(pid))
                            .findFirst();
                    if (existing.isPresent()) {
                        int merged = Math.min(existing.get().getQuantity() + qty, product.getStock());
                        existing.get().setQuantity(merged);
                        existing.get().setPrice(product.getPrice());
                        existing.get().setOriginalPrice(product.getOriginalPrice());
                    } else {
                        cart.getItems().add(new CartItem(
                                product.getId(),
                                product.getName(),
                                product.getImageUrl(),
                                product.getCategory(),
                                product.getUnit(),
                                product.getPrice(),
                                product.getOriginalPrice(),
                                Math.min(qty, product.getStock())
                        ));
                    }
                });
            }
        }
        cart.setUpdatedAt(Instant.now());
        return cartRepository.save(cart);
    }

    public Map<String, Object> toCartSummary(Cart cart) {
        double subtotal = 0;
        double originalTotal = 0;
        int itemCount = 0;

        for (CartItem item : cart.getItems()) {
            subtotal += item.getPrice() * item.getQuantity();
            double orig = item.getOriginalPrice() > item.getPrice() ? item.getOriginalPrice() : item.getPrice();
            originalTotal += orig * item.getQuantity();
            itemCount += item.getQuantity();
        }
        subtotal = round2(subtotal);
        originalTotal = round2(originalTotal);
        double productSavings = round2(Math.max(0, originalTotal - subtotal));
        double deliveryFee = subtotal == 0 ? 0 : (subtotal >= 499 ? 0 : 40);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", cart.getId());
        res.put("items", cart.getItems());
        res.put("itemCount", itemCount);
        res.put("subtotal", subtotal);
        res.put("productSavings", productSavings);
        res.put("deliveryFee", deliveryFee);
        res.put("total", round2(subtotal + deliveryFee));
        res.put("freeDeliveryThreshold", 499);
        res.put("updatedAt", cart.getUpdatedAt());
        return res;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
