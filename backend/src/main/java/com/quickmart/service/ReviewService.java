package com.quickmart.service;

import com.quickmart.exception.ApiException;
import com.quickmart.model.Product;
import com.quickmart.model.Review;
import com.quickmart.model.User;
import com.quickmart.repository.ProductRepository;
import com.quickmart.repository.ReviewRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class ReviewService {
    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final AuthService authService;

    public ReviewService(
            ReviewRepository reviewRepository,
            ProductRepository productRepository,
            AuthService authService
    ) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.authService = authService;
    }

    public List<Review> getByProduct(String productId) {
        return reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
    }

    public Review createReview(String userId, Map<String, Object> body) {
        User user = authService.getUserEntity(userId);
        String productId = str(body.get("productId"));
        String title = str(body.get("title"));
        String comment = str(body.get("comment"));
        int rating = body.get("rating") instanceof Number n ? n.intValue() : 0;

        if (productId.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
        }
        if (rating < 1 || rating > 5) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Rating must be between 1 and 5.");
        }
        if (comment.length() < 4) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please write a short review comment.");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));

        Review review = new Review();
        review.setProductId(productId);
        review.setUserId(userId);
        review.setUserName(user.getName());
        review.setRating(rating);
        review.setTitle(title.isEmpty() ? "Customer Review" : title);
        review.setComment(comment);
        review.setCreatedAt(Instant.now());
        Review saved = reviewRepository.save(review);

        // Recalculate product rating
        List<Review> allReviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        double avg = allReviews.stream().mapToInt(Review::getRating).average().orElse(rating);
        product.setRating(Math.round(avg * 10.0) / 10.0);
        product.setReviewCount(allReviews.size());
        productRepository.save(product);

        return saved;
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
