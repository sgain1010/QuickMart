package com.quickmart;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.quickmart.security.JwtService;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    @Test
    void generatesAndValidatesToken() {
        JwtService jwt = new JwtService("test-secret-key-for-quickmart-unit-tests-2026", 3600_000L, new ObjectMapper());
        String token = jwt.generateToken("user-123", "test@quickmart.com", "USER");

        assertNotNull(token);
        assertEquals(3, token.split("\\.").length);

        Map<String, Object> claims = jwt.parseAndValidate(token);
        assertNotNull(claims);
        assertEquals("user-123", claims.get("sub"));
        assertEquals("test@quickmart.com", claims.get("email"));
        assertEquals("USER", claims.get("role"));
    }

    @Test
    void rejectsTamperedAndExpiredTokens() {
        JwtService jwt = new JwtService("test-secret-key-for-quickmart-unit-tests-2026", 3600_000L, new ObjectMapper());
        String token = jwt.generateToken("user-123", "test@quickmart.com", "USER");
        assertNull(jwt.parseAndValidate(token + "x"));

        JwtService expiredJwt = new JwtService("test-secret-key-for-quickmart-unit-tests-2026", -5000L, new ObjectMapper());
        String expired = expiredJwt.generateToken("user-123", "test@quickmart.com", "USER");
        assertNull(jwt.parseAndValidate(expired));
    }
}
