package com.quickmart.service;

import com.quickmart.exception.ApiException;
import com.quickmart.model.Product;
import com.quickmart.model.Wishlist;
import com.quickmart.repository.ProductRepository;
import com.quickmart.repository.WishlistRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class WishlistService {
    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;

    public WishlistService(WishlistRepository wishlistRepository, ProductRepository productRepository) {
        this.wishlistRepository = wishlistRepository;
        this.productRepository = productRepository;
    }

    public Wishlist getOrCreate(String userId) {
        return wishlistRepository.findByUserId(userId)
                .orElseGet(() -> wishlistRepository.save(new Wishlist(userId)));
    }

    public Map<String, Object> getWishlistDetails(String userId) {
        Wishlist wl = getOrCreate(userId);
        List<Product> products = wl.getProductIds().stream()
                .map(productRepository::findById)
                .filter(java.util.Optional::isPresent)
                .map(java.util.Optional::get)
                .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("productIds", wl.getProductIds());
        res.put("products", products);
        return res;
    }

    public Map<String, Object> toggle(String userId, String productId) {
        if (!productRepository.existsById(productId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Product not found.");
        }
        Wishlist wl = getOrCreate(userId);
        boolean added;
        if (wl.getProductIds().contains(productId)) {
            wl.getProductIds().remove(productId);
            added = false;
        } else {
            wl.getProductIds().add(productId);
            added = true;
        }
        wl.setUpdatedAt(Instant.now());
        wishlistRepository.save(wl);

        Map<String, Object> res = getWishlistDetails(userId);
        res.put("added", added);
        return res;
    }
}
