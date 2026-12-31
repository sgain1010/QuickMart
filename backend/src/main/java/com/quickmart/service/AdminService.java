package com.quickmart.service;

import com.quickmart.model.Order;
import com.quickmart.model.OrderItem;
import com.quickmart.model.Product;
import com.quickmart.repository.OrderRepository;
import com.quickmart.repository.ProductRepository;
import com.quickmart.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class AdminService {
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public AdminService(OrderRepository orderRepository, ProductRepository productRepository, UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    public Map<String, Object> getStats() {
        List<Order> orders = orderRepository.findAll();
        List<Product> products = productRepository.findAll();
        long userCount = userRepository.count();

        double totalRevenue = orders.stream()
                .filter(o -> !"CANCELLED".equals(o.getStatus()))
                .mapToDouble(Order::getTotal)
                .sum();

        long lowStockCount = products.stream().filter(p -> p.getStock() <= 10).count();
        long activeOrders = orders.stream()
                .filter(o -> !"DELIVERED".equals(o.getStatus()) && !"CANCELLED".equals(o.getStatus()))
                .count();

        Map<String, Long> ordersByStatus = new LinkedHashMap<>();
        for (String s : List.of("PLACED", "PACKING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED")) {
            ordersByStatus.put(s, 0L);
        }
        for (Order o : orders) {
            ordersByStatus.merge(o.getStatus(), 1L, Long::sum);
        }

        Map<String, Double> revenueByCategory = new LinkedHashMap<>();
        for (Order o : orders) {
            if ("CANCELLED".equals(o.getStatus())) continue;
            for (OrderItem oi : o.getItems()) {
                String cat = oi.getCategory() == null ? "Other" : oi.getCategory();
                revenueByCategory.merge(cat, oi.getLineTotal(), Double::sum);
            }
        }

        List<Map<String, Object>> categoryBreakdown = new ArrayList<>();
        revenueByCategory.entrySet().stream()
                .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
                .forEach(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("category", e.getKey());
                    row.put("revenue", Math.round(e.getValue() * 100.0) / 100.0);
                    categoryBreakdown.add(row);
                });

        List<Product> lowStockProducts = products.stream()
                .filter(p -> p.getStock() <= 10)
                .sorted(Comparator.comparingInt(Product::getStock))
                .limit(6)
                .toList();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalRevenue", Math.round(totalRevenue * 100.0) / 100.0);
        stats.put("totalOrders", orders.size());
        stats.put("activeOrders", activeOrders);
        stats.put("totalProducts", products.size());
        stats.put("lowStockCount", lowStockCount);
        stats.put("totalUsers", userCount);
        stats.put("ordersByStatus", ordersByStatus);
        stats.put("revenueByCategory", categoryBreakdown);
        stats.put("lowStockProducts", lowStockProducts);
        return stats;
    }
}
