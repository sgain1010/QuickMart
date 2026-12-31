package com.quickmart.controller;

import com.quickmart.service.WishlistService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {
    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getWishlist(Authentication auth) {
        return ResponseEntity.ok(wishlistService.getWishlistDetails(auth.getName()));
    }

    @PostMapping("/toggle/{productId}")
    public ResponseEntity<Map<String, Object>> toggle(Authentication auth, @PathVariable String productId) {
        return ResponseEntity.ok(wishlistService.toggle(auth.getName(), productId));
    }
}
