package com.quickmart.service;

import com.quickmart.exception.ApiException;
import com.quickmart.model.User;
import com.quickmart.repository.UserRepository;
import com.quickmart.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public Map<String, Object> register(Map<String, Object> body) {
        String name = str(body.get("name"));
        String email = str(body.get("email")).toLowerCase();
        String password = str(body.get("password"));
        String phone = str(body.get("phone"));

        if (name.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter your full name (at least 2 characters).");
        }
        if (email.isEmpty() || !email.contains("@") || !email.contains(".")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        if (password.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        User user = new User(name, email, passwordEncoder.encode(password), "USER");
        user.setPhone(phone);
        user.setCreatedAt(Instant.now());
        User saved = userRepository.save(user);

        String token = jwtService.generateToken(saved.getId(), saved.getEmail(), saved.getRole());
        return authResponse(token, saved);
    }

    public Map<String, Object> login(Map<String, Object> body) {
        String email = str(body.get("email")).toLowerCase();
        String password = str(body.get("password"));

        if (email.isEmpty() || password.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email and password are required.");
        }

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole());
        return authResponse(token, user);
    }

    public Map<String, Object> getProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found."));
        return toUserDto(user);
    }

    public Map<String, Object> updateProfile(String userId, Map<String, Object> body) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found."));

        String name = str(body.get("name"));
        if (!name.isEmpty()) {
            if (name.length() < 2) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Name must be at least 2 characters.");
            }
            user.setName(name);
        }
        if (body.containsKey("phone")) user.setPhone(str(body.get("phone")));
        if (body.containsKey("address")) user.setAddress(str(body.get("address")));
        if (body.containsKey("city")) user.setCity(str(body.get("city")));
        if (body.containsKey("state")) user.setState(str(body.get("state")));
        if (body.containsKey("postalCode")) user.setPostalCode(str(body.get("postalCode")));

        return toUserDto(userRepository.save(user));
    }

    public User getUserEntity(String userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found."));
    }

    public static Map<String, Object> toUserDto(User user) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", user.getId());
        dto.put("name", user.getName());
        dto.put("email", user.getEmail());
        dto.put("role", user.getRole());
        dto.put("phone", user.getPhone() == null ? "" : user.getPhone());
        dto.put("address", user.getAddress() == null ? "" : user.getAddress());
        dto.put("city", user.getCity() == null ? "" : user.getCity());
        dto.put("state", user.getState() == null ? "" : user.getState());
        dto.put("postalCode", user.getPostalCode() == null ? "" : user.getPostalCode());
        dto.put("createdAt", user.getCreatedAt());
        return dto;
    }

    private Map<String, Object> authResponse(String token, User user) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("token", token);
        res.put("user", toUserDto(user));
        return res;
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }
}
