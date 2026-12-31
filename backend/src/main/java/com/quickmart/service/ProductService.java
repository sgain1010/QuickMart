package com.quickmart.service;

import com.quickmart.exception.ApiException;
import com.quickmart.model.Product;
import com.quickmart.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProductService {
    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public Map<String, Object> listProducts(
            String search,
            String category,
            Double minPrice,
            Double maxPrice,
            Double minRating,
            Boolean featured,
            Boolean inStock,
            String sort,
            int page,
            int size
    ) {
        List<Product> all = productRepository.findAll();

        String q = search == null ? "" : search.trim().toLowerCase();
        String cat = category == null ? "" : category.trim().toLowerCase();

        List<Product> filtered = all.stream()
                .filter(p -> {
                    if (!cat.isEmpty() && !"all".equals(cat)) {
                        if (p.getCategory() == null || !p.getCategory().equalsIgnoreCase(cat)) {
                            return false;
                        }
                    }
                    if (!q.isEmpty()) {
                        String haystack = (
                                safe(p.getName()) + " " +
                                safe(p.getBrand()) + " " +
                                safe(p.getCategory()) + " " +
                                safe(p.getDescription()) + " " +
                                String.join(" ", p.getTags() == null ? List.of() : p.getTags())
                        ).toLowerCase();
                        if (!haystack.contains(q)) {
                            return false;
                        }
                    }
                    if (minPrice != null && p.getPrice() < minPrice) return false;
                    if (maxPrice != null && p.getPrice() > maxPrice) return false;
                    if (minRating != null && p.getRating() < minRating) return false;
                    if (Boolean.TRUE.equals(featured) && !p.isFeatured()) return false;
                    if (Boolean.TRUE.equals(inStock) && p.getStock() <= 0) return false;
                    return true;
                })
                .collect(Collectors.toCollection(ArrayList::new));

        String sortKey = sort == null ? "featured" : sort.trim().toLowerCase();
        switch (sortKey) {
            case "price_asc" -> filtered.sort(Comparator.comparingDouble(Product::getPrice));
            case "price_desc" -> filtered.sort(Comparator.comparingDouble(Product::getPrice).reversed());
            case "rating" -> filtered.sort(Comparator.comparingDouble(Product::getRating).reversed()
                    .thenComparing(Comparator.comparingInt(Product::getReviewCount).reversed()));
            case "discount" -> filtered.sort(Comparator.comparingInt(Product::getDiscountPercent).reversed());
            case "newest" -> filtered.sort(Comparator.comparing(
                    p -> p.getCreatedAt() == null ? Instant.EPOCH : p.getCreatedAt(),
                    Comparator.reverseOrder()
            ));
            default -> filtered.sort(Comparator.comparing(Product::isFeatured).reversed()
                    .thenComparing(Comparator.comparingDouble(Product::getRating).reversed()));
        }

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        int total = filtered.size();
        int from = Math.min(safePage * safeSize, total);
        int to = Math.min(from + safeSize, total);
        List<Product> pageItems = filtered.subList(from, to);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("items", pageItems);
        result.put("total", total);
        result.put("page", safePage);
        result.put("size", safeSize);
        result.put("totalPages", (int) Math.ceil(total / (double) safeSize));
        return result;
    }

    public Product getById(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));
    }

    public List<Map<String, Object>> getCategories() {
        List<Product> products = productRepository.findAll();
        Map<String, Long> counts = products.stream()
                .filter(p -> p.getCategory() != null)
                .collect(Collectors.groupingBy(Product::getCategory, LinkedHashMap::new, Collectors.counting()));

        List<Map<String, Object>> list = new ArrayList<>();
        counts.forEach((cat, count) -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", cat);
            item.put("count", count);
            list.add(item);
        });
        return list;
    }

    public Product createProduct(Map<String, Object> body) {
        Product p = new Product();
        applyProductFields(p, body, true);
        p.setCreatedAt(Instant.now());
        if (p.getRating() == 0) {
            p.setRating(4.5);
        }
        return productRepository.save(p);
    }

    public Product updateProduct(String id, Map<String, Object> body) {
        Product existing = getById(id);
        applyProductFields(existing, body, false);
        return productRepository.save(existing);
    }

    public void deleteProduct(String id) {
        if (!productRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Product not found.");
        }
        productRepository.deleteById(id);
    }

    @SuppressWarnings("unchecked")
    private void applyProductFields(Product p, Map<String, Object> body, boolean isCreate) {
        if (body.containsKey("name")) {
            String name = safe(body.get("name"));
            if (name.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "Product name is required.");
            p.setName(name);
            if (isCreate || p.getSlug() == null || p.getSlug().isBlank()) {
                p.setSlug(generateUniqueSlug(name, p.getId()));
            }
        } else if (isCreate) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product name is required.");
        }

        if (body.containsKey("description")) p.setDescription(safe(body.get("description")));
        if (body.containsKey("category")) {
            String cat = safe(body.get("category"));
            if (cat.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "Category is required.");
            p.setCategory(cat);
        } else if (isCreate) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Category is required.");
        }
        if (body.containsKey("brand")) p.setBrand(safe(body.get("brand")));
        if (body.containsKey("price")) {
            double price = toDouble(body.get("price"), -1);
            if (price < 0) throw new ApiException(HttpStatus.BAD_REQUEST, "Price must be non-negative.");
            p.setPrice(round2(price));
        } else if (isCreate) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Price is required.");
        }
        if (body.containsKey("originalPrice")) {
            double op = toDouble(body.get("originalPrice"), p.getPrice());
            p.setOriginalPrice(round2(Math.max(op, p.getPrice())));
        } else if (isCreate || p.getOriginalPrice() < p.getPrice()) {
            p.setOriginalPrice(p.getPrice());
        }

        if (p.getOriginalPrice() > p.getPrice() && p.getOriginalPrice() > 0) {
            int disc = (int) Math.round(((p.getOriginalPrice() - p.getPrice()) / p.getOriginalPrice()) * 100);
            p.setDiscountPercent(disc);
        } else {
            p.setDiscountPercent(0);
        }

        if (body.containsKey("stock")) {
            int stock = (int) toDouble(body.get("stock"), -1);
            if (stock < 0) throw new ApiException(HttpStatus.BAD_REQUEST, "Stock must be non-negative.");
            p.setStock(stock);
        } else if (isCreate) {
            p.setStock(25);
        }

        if (body.containsKey("unit")) p.setUnit(safe(body.get("unit")));
        if (p.getUnit() == null || p.getUnit().isEmpty()) p.setUnit("1 unit");

        if (body.containsKey("imageUrl")) p.setImageUrl(safe(body.get("imageUrl")));
        if (body.containsKey("badge")) p.setBadge(safe(body.get("badge")));
        if (body.containsKey("featured")) p.setFeatured(Boolean.TRUE.equals(body.get("featured")));

        if (body.get("tags") instanceof List<?> list) {
            p.setTags(list.stream().map(Object::toString).map(String::trim).filter(s -> !s.isEmpty()).toList());
        }
        if (body.get("highlights") instanceof List<?> list) {
            p.setHighlights(list.stream().map(Object::toString).map(String::trim).filter(s -> !s.isEmpty()).toList());
        }
    }

    private String generateUniqueSlug(String name, String currentId) {
        String base = name.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (base.isEmpty()) base = "product";
        String candidate = base;
        int i = 1;
        while (true) {
            Optional<Product> existing = productRepository.findBySlug(candidate);
            if (existing.isEmpty() || (currentId != null && currentId.equals(existing.get().getId()))) {
                return candidate;
            }
            candidate = base + "-" + (++i);
        }
    }

    private static String safe(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private static double toDouble(Object o, double fallback) {
        if (o instanceof Number n) return n.doubleValue();
        try {
            return Double.parseDouble(String.valueOf(o));
        } catch (Exception e) {
            return fallback;
        }
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
