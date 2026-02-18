package com.example.controller;

import com.example.entity.User;
import com.example.repository.UserRepository;
import com.example.security.JwtService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

// duration used via fully-qualified name
import java.util.Map;

@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final UserRepository userRepo;
    private final JwtService jwtService;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder();

    public AuthController(UserRepository userRepo, JwtService jwtService) {
        this.userRepo = userRepo;
        this.jwtService = jwtService;
    }

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    // === Request / Response DTOs ===
    public record LoginRequest(String email, String password) {}
    public record LoginResponse(String accessToken, String username, String email, String role) {}

    // ===========================
    // LOGIN
    // ===========================
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        if (req == null || req.email() == null || req.password() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email and password required"));
        }
        String emailLower = req.email().toLowerCase();
        var userOpt = userRepo.findByEmail(emailLower);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        User user = userOpt.get();

        // Check password
        boolean match = encoder.matches(req.password(), user.getPassword());
        if (!match) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        // ✅ Use role from DB directly
        String role = user.getRole();

        // Generate JWT
        String token = jwtService.generateToken(user.getEmail(), role);

        // Create secure HttpOnly cookie
        java.time.Duration maxAge = java.time.Duration.ofDays(1);
        java.time.Duration maxAgeNonNull = java.util.Objects.requireNonNull(maxAge);
        ResponseCookie cookie = ResponseCookie.from("token", token)
            .httpOnly(true)
            .secure(false) // true in production
            .path("/")
            .maxAge(maxAgeNonNull)
            .sameSite("Lax")
            .build();

        // Return both cookie and JSON
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(new LoginResponse(token, user.getUsername(), user.getEmail(), role));
    }

    // ===========================
    // CHECK CURRENT USER (/me)
    // ===========================
    @GetMapping("/me")
    public ResponseEntity<?> me(
            @CookieValue(value = "token", required = false) String cookieToken,
            @RequestHeader(value = "Authorization", required = false) String headerToken) {

        String token = null;

        if (headerToken != null && headerToken.startsWith("Bearer ")) {
            token = headerToken.substring(7);
        } else if (cookieToken != null) {
            token = cookieToken;
        }

        if (token == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Missing token"));
        }

        try {
            String tokenNonNull = java.util.Objects.requireNonNull(token);
            var jws = jwtService.parseToken(tokenNonNull);
            var body = jws.getBody();
            String email = body.getSubject();
            String role = body.get("role", String.class);

            if (email == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Invalid token: missing subject"));
            }

            // Get user from database to include teacher/student ID
            var userOpt = userRepo.findByEmail(email);
            if (userOpt.isEmpty()) {
                return ResponseEntity.status(401).body(Map.of("error", "User not found"));
            }

            User user = userOpt.get();
            Map<String, Object> response = new java.util.HashMap<>();
            response.put("email", email);
            response.put("role", role);
            response.put("username", user.getUsername());

            // Add teacher or student ID if available
            if ("teacher".equalsIgnoreCase(role) && user.getTeacher() != null && user.getTeacher().getTeacherId() != null) {
                response.put("teacherId", user.getTeacher().getTeacherId().toString());
            } else if ("student".equalsIgnoreCase(role) && user.getStudent() != null && user.getStudent().getStudentId() != null) {
                response.put("studentId", user.getStudent().getStudentId().toString());
            }

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            logger.warn("Token parse/validation failed", e);
            return ResponseEntity.status(401).body(Map.of("error", "Invalid or expired token"));
        }
    }

    // ===========================
    // LOGOUT
    // ===========================
    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        ResponseCookie cookie = ResponseCookie.from("token", "")
                .httpOnly(true)
                .secure(false)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(Map.of("message", "Logged out successfully"));
    }

    // ===========================
    // TEST PROTECTED ENDPOINT
    // ===========================
    @GetMapping("/protected")
    public ResponseEntity<?> protectedEndpoint(
            @CookieValue(value = "token", required = false) String cookieToken,
            @RequestHeader(value = "Authorization", required = false) String headerToken) {

        var me = me(cookieToken, headerToken);
        if (me.getStatusCode().isError()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        return ResponseEntity.ok(Map.of("message", "You reached a protected endpoint!"));
    }
}
