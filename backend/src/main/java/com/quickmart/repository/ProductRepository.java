package com.quickmart.repository;

import com.quickmart.model.Product;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends MongoRepository<Product, String> {
    Optional<Product> findBySlug(String slug);
    List<Product> findByCategoryIgnoreCase(String category);
    List<Product> findByFeaturedTrue();
}
