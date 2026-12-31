package com.quickmart.controller;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {
    private final MongoTemplate mongoTemplate;

    public HealthController(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("service", "QuickMart API");
        body.put("status", "UP");
        body.put("timestamp", Instant.now().toString());
        try {
            mongoTemplate.executeCommand("{ ping: 1 }");
            body.put("database", "connected");
        } catch (Exception e) {
            body.put("database", "disconnected");
            body.put("dbError", e.getMessage());
        }
        return ResponseEntity.ok(body);
    }
}
