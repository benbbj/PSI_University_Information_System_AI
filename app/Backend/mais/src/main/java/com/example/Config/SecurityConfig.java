package com.example.Config;

import com.example.security.JwtAuthFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;


@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable()) // disable CSRF for stateless REST API
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/auth/**").permitAll()        // login, register, etc.
                // Allow CORS preflight requests
                .requestMatchers(org.springframework.http.HttpMethod.OPTIONS, "/**").permitAll()
                
                // Teacher dashboard - must come BEFORE general /admin/** rule
                .requestMatchers("/admin/teacher/dashboard/**").authenticated()
                
                // Thesis management - allow authenticated users (teachers and students)
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/thesis", "/admin/thesis/**").authenticated()
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/admin/thesis", "/admin/thesis/*/assign").authenticated()
                .requestMatchers(org.springframework.http.HttpMethod.PUT, "/admin/thesis/**").authenticated()
                .requestMatchers(org.springframework.http.HttpMethod.DELETE, "/admin/thesis/**").authenticated()
                
                // Teachers, Students, and Faculties endpoints for dropdowns
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/teachers", "/admin/students", "/admin/faculties").authenticated()
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/users/teachers", "/admin/users/students").authenticated()
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/users/teacher/**").authenticated() // Teacher profile
                .requestMatchers(org.springframework.http.HttpMethod.PUT, "/admin/users/teacher/**").authenticated() // Update teacher profile
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/students/me").authenticated() // Student can view their own profile
                
                // Other authenticated routes
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/actuality", "/admin/system-update").authenticated() // Allow all authenticated users to read
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/schedule-units/teacher/**", "/admin/schedule-units/subject/**").authenticated() // Allow teachers/students to read their schedules
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/subjects/**").authenticated() // Allow teachers to view subjects for exam terms
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/rooms/**").authenticated() // Allow teachers to view rooms for exam terms
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/final-exam-terms/**").authenticated() // Allow authenticated users to view exam terms
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/admin/final-exam-terms").authenticated() // Allow teachers to create exam terms
                .requestMatchers(org.springframework.http.HttpMethod.PUT, "/admin/final-exam-terms/*/deactivate", "/admin/final-exam-terms/*/activate").authenticated() // Allow teachers to activate/deactivate exam terms
                .requestMatchers(org.springframework.http.HttpMethod.DELETE, "/admin/final-exam-terms/*").authenticated() // Allow teachers to delete exam terms
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/final-exam-enrollments/term/**").authenticated() // Allow teachers to view enrolled students
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/admin/final-exam-enrollments/enroll", "/admin/final-exam-enrollments/cancel").authenticated() // Allow students to enroll/cancel
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/final-exam-enrollments/student/**").authenticated() // Allow students to view their enrollments
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/admin/grades/exam").authenticated() // Allow teachers to set exam grades
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/grades/student/**").authenticated() // Allow students to view their grades
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/admin/grades/subject/**").authenticated() // Allow teachers to view grades for subject
                
                // Enrollment system - student access to view active periods and subjects
                .requestMatchers("/admin/enrollment-periods/active").authenticated() // Students can view active enrollment periods
                .requestMatchers("/admin/enrollment-periods/year-enrollment/confirm").authenticated() // Students confirm year enrollment
                .requestMatchers("/admin/enrollment-periods/year-enrollment/my-confirmations").authenticated() // Students view confirmations
                .requestMatchers("/admin/enrollment-periods/year-enrollment/cancel/*").authenticated() // Students cancel confirmations
                .requestMatchers("/api/subject-enrollment-request/**").authenticated() // Students can manage subject enrollments

                // Public period endpoints (student-facing) - allow unauthenticated access
                .requestMatchers("/api/periods", "/api/periods/active").permitAll()
                // Public programs endpoint for students/frontend
                .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/programs").permitAll()
                
                // Enrollment system - admin management (MUST come AFTER student rules)
                .requestMatchers("/admin/enrollment-periods/**").hasAuthority("admin") // Admin manages enrollment periods
                .requestMatchers("/admin/enrollment-requests/**").hasAuthority("admin") // Admin approves/rejects subject enrollments
                .requestMatchers("/admin/schedule-enrollment/**").hasAuthority("admin") // Admin views schedule enrollments
                
                // Enrollment system - student actions
                .requestMatchers("/student/enrollment-requests/**").authenticated() // Students request subject enrollment
                .requestMatchers("/student/schedule-enrollment/**").authenticated() // Students enroll in schedule units
                // Student thesis endpoints
                .requestMatchers("/student/thesis/**").authenticated() // Students can view available and their own thesis
                
                // General admin routes (POST, PUT, DELETE) - must come AFTER specific rules
                // Allow subject teacher assignment temporarily without authority checks to unblock the UI while debugging JWT parsing
                // Also allow the new v2 API assignment endpoint so the frontend can operate while we fix JWT auth.
                // WARNING: this is relaxed and should be reverted to a stricter rule after resolving the JWT/authority issue.
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/admin/subjects/*/teachers").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/v2/subjects/*/teachers").permitAll()
                .requestMatchers("/admin/**").hasAuthority("admin")
                // Development helper: allow finance & accommodation endpoints without auth to unblock frontend while debugging tokens
                // TODO: remove this permitAll() before deploying to production
                .requestMatchers("/api/finance/**", "/api/accommodation/**").permitAll()

                .requestMatchers("/api/**").authenticated()     // general authenticated API
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /**
     * ✅ Explicit CORS configuration
     *  - allows frontend at localhost:5173
     *  - allows all headers and credentials
     *  - allows DELETE, PUT, etc.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.addAllowedOrigin("http://localhost:5173"); // Vite default
        configuration.addAllowedOrigin("http://localhost:3000");  // Alternative port
        configuration.addAllowedOrigin("http://localhost:4173");  // Vite preview
        configuration.addAllowedHeader("*");
        configuration.addAllowedMethod("*");
        configuration.setAllowCredentials(true);
        configuration.addExposedHeader("Authorization"); // <— important

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
