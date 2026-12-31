package com.quickmart.service;

import com.quickmart.exception.ApiException;
import com.quickmart.model.*;
import com.quickmart.repository.CartRepository;
import com.quickmart.repository.OrderRepository;
import com.quickmart.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Service
public class OrderService {
    private static final Set<String> VALID_STATUSES = Set.of(
            "PLACED", "PACKING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"
    );
    private static final Set<String> VALID_PAYMENT_METHODS = Set.of("CARD", "UPI", "COD");

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final AuthService authService;

    public OrderService(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            ProductRepository productRepository,
            AuthService authService
    ) {
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.authService = authService;
    }

    public Map<String, Object> validatePromo(String code, double subtotal) {
        double discount = calculatePromoDiscount(code, subtotal);
        String normalized = code == null ? "" : code.trim().toUpperCase();
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("code", normalized);
        res.put("valid", discount > 0);
        res.put("discount", discount);
        res.put("message", discount > 0
                ? "Promo applied! You save ₹" + (int) Math.round(discount)
                : promoHint(normalized, subtotal));
        return res;
    }

    public Order placeOrder(String userId, Map<String, Object> body) {
        User user = authService.getUserEntity(userId);
        Cart cart = cartRepository.findByUserId(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Your cart is empty."));

        if (cart.getItems() == null || cart.getItems().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Your cart is empty.");
        }

        String shippingAddress = str(body.get("shippingAddress"));
        if (shippingAddress.length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a complete delivery address.");
        }

        String paymentMethod = str(body.get("paymentMethod")).toUpperCase();
        if (!VALID_PAYMENT_METHODS.contains(paymentMethod)) {
            paymentMethod = "COD";
        }

        String promoCode = str(body.get("promoCode")).toUpperCase();
        String phone = str(body.get("phone"));
        if (phone.isEmpty()) phone = user.getPhone();

        // Validate stock and build authoritative order items from current product docs
        List<OrderItem> orderItems = new ArrayList<>();
        List<Product> productsToUpdate = new ArrayList<>();
        double subtotal = 0;

        for (CartItem ci : cart.getItems()) {
            Product product = productRepository.findById(ci.getProductId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Product no longer available: " + ci.getName()));
            if (product.getStock() < ci.getQuantity()) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Only " + product.getStock() + " left in stock for " + product.getName());
            }
            product.setStock(product.getStock() - ci.getQuantity());
            productsToUpdate.add(product);

            OrderItem oi = new OrderItem(
                    product.getId(),
                    product.getName(),
                    product.getImageUrl(),
                    product.getCategory(),
                    product.getUnit(),
                    product.getPrice(),
                    ci.getQuantity()
            );
            orderItems.add(oi);
            subtotal += oi.getLineTotal();
        }

        subtotal = round2(subtotal);
        double discount = calculatePromoDiscount(promoCode, subtotal);
        double deliveryFee = subtotal >= 499 ? 0 : 40;
        double total = round2(Math.max(0, subtotal - discount + deliveryFee));

        // Persist stock updates
        productRepository.saveAll(productsToUpdate);

        Order order = new Order();
        order.setOrderNumber("QM-" + (100000 + new Random().nextInt(900000)));
        order.setUserId(userId);
        order.setCustomerName(user.getName());
        order.setCustomerEmail(user.getEmail());
        order.setCustomerPhone(phone);
        order.setItems(orderItems);
        order.setSubtotal(subtotal);
        order.setDeliveryFee(deliveryFee);
        order.setDiscount(discount);
        order.setTotal(total);
        order.setPromoCode(discount > 0 ? promoCode : "");
        order.setStatus("PLACED");
        order.setShippingAddress(shippingAddress);
        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus("COD".equals(paymentMethod) ? "PENDING" : "PAID");
        order.setCreatedAt(Instant.now());
        order.setUpdatedAt(Instant.now());

        Order saved = orderRepository.save(order);

        // Clear cart after successful order
        cart.getItems().clear();
        cart.setUpdatedAt(Instant.now());
        cartRepository.save(cart);

        return saved;
    }

    public List<Order> getUserOrders(String userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Order getOrderById(String userId, String orderId, boolean isAdmin) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));
        if (!isAdmin && !order.getUserId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this order.");
        }
        return order;
    }

    public Order cancelOrder(String userId, String orderId, boolean isAdmin) {
        Order order = getOrderById(userId, orderId, isAdmin);
        if (!"PLACED".equals(order.getStatus()) && !"PACKING".equals(order.getStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "This order can no longer be cancelled.");
        }
        // Restore stock
        for (OrderItem oi : order.getItems()) {
            productRepository.findById(oi.getProductId()).ifPresent(p -> {
                p.setStock(p.getStock() + oi.getQuantity());
                productRepository.save(p);
            });
        }
        order.setStatus("CANCELLED");
        if ("PAID".equals(order.getPaymentStatus())) {
            order.setPaymentStatus("REFUNDED");
        }
        order.setUpdatedAt(Instant.now());
        return orderRepository.save(order);
    }

    public List<Order> getAllOrders(String status) {
        List<Order> all = orderRepository.findAllByOrderByCreatedAtDesc();
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) {
            return all;
        }
        return all.stream()
                .filter(o -> status.equalsIgnoreCase(o.getStatus()))
                .toList();
    }

    public Order updateOrderStatus(String orderId, String newStatus) {
        String normalized = newStatus == null ? "" : newStatus.trim().toUpperCase();
        if (!VALID_STATUSES.contains(normalized)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid order status: " + newStatus);
        }
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));
        order.setStatus(normalized);
        if ("DELIVERED".equals(normalized) && "COD".equals(order.getPaymentMethod())) {
            order.setPaymentStatus("PAID");
        }
        order.setUpdatedAt(Instant.now());
        return orderRepository.save(order);
    }

    private double calculatePromoDiscount(String code, double subtotal) {
        if (code == null || code.isBlank() || subtotal <= 0) return 0;
        String c = code.trim().toUpperCase();
        return switch (c) {
            case "WELCOME15" -> round2(Math.min(subtotal * 0.15, 300));
            case "SAVE10" -> subtotal >= 300 ? round2(Math.min(subtotal * 0.10, 250)) : 0;
            case "QUICK50" -> subtotal >= 250 ? 50.0 : 0;
            default -> 0;
        };
    }

    private String promoHint(String code, double subtotal) {
        return switch (code) {
            case "SAVE10" -> "SAVE10 requires a minimum order of ₹300.";
            case "QUICK50" -> "QUICK50 requires a minimum order of ₹250.";
            default -> "Invalid promo code. Try WELCOME15, SAVE10, or QUICK50.";
        };
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
