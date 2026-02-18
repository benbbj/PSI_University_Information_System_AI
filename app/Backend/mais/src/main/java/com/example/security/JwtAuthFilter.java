package com.example.security;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Objects;
import org.springframework.lang.NonNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private static final Logger logger = LoggerFactory.getLogger(JwtAuthFilter.class);

    public JwtAuthFilter(JwtService jwtService) {
        this.jwtService = Objects.requireNonNull(jwtService);
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException {
        Objects.requireNonNull(request);
        Objects.requireNonNull(response);
        Objects.requireNonNull(filterChain);
        String authHeader = request.getHeader("Authorization");
        String token = null;

        // Log incoming request and Authorization header presence (INFO so it appears in default logs)
        logger.info("Request URI: {} Authorization header present: {}", request.getRequestURI(), authHeader != null);

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            token = authHeader.substring(7);
            logger.debug("Bearer token length: {}", token.length());
        }

        // If no Authorization header, try cookie named 'token'
        if (token == null) {
            var cookies = request.getCookies();
            if (cookies != null) {
                for (var c : cookies) {
                    if ("token".equals(c.getName())) {
                        token = c.getValue();
                        logger.debug("Found token in cookie, length: {}", token != null ? token.length() : 0);
                        break;
                    }
                }
            } else {
                logger.debug("No cookies present on request");
            }
        }

        if (token != null) {
            try {
                var jws = jwtService.parseToken(token);
                Claims body = jws.getBody();

                // Log claims for debugging (avoid logging sensitive token content)
                logger.info("Parsed JWT claims for request {}: {}", request.getRequestURI(), body);

                String email = body.getSubject();
                String role = body.get("role", String.class);

                if (email != null) {
                    // Normalize role: if token contains "ROLE_*" prefix, strip it and lowercase to match authorities used in SecurityConfig
                    String normalized = null;
                    if (role != null) {
                        normalized = role.startsWith("ROLE_") ? role.substring(5) : role;
                        normalized = normalized.toLowerCase();
                    }

                    // Build a typed list of authorities to avoid generic inference issues
                    java.util.List<SimpleGrantedAuthority> authorities = new java.util.ArrayList<>();
                    if (normalized != null) {
                        authorities.add(new SimpleGrantedAuthority(normalized));
                    }

                    var auth = new UsernamePasswordAuthenticationToken(email, null, authorities);
                    SecurityContextHolder.getContext().setAuthentication(auth);
                    logger.info("Authenticated user={} roleRaw={} roleNormalized={}", email, role, normalized);
                } else {
                    logger.warn("JWT parsed but subject (email) missing for request {}", request.getRequestURI());
                }

            } catch (Exception e) {
                logger.warn("Invalid or expired token for request {}: {}", request.getRequestURI(), e.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }
}
