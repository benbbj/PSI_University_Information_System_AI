# Multi-stage Dockerfile for Maven + Spring Boot (JDK 17)
# Build stage: use an official Maven image with JDK 17 to compile and package the app
FROM maven:3.9.4-eclipse-temurin-21 AS builder

WORKDIR /app

# Copy only the files needed for dependency resolution first to leverage Docker layer cache
COPY pom.xml ./
# If your project includes the Maven wrapper (`mvnw`/.mvn) you can copy it here.
# The base `maven` image already contains Maven, so the wrapper is optional for this Docker build.

# Pre-download dependencies to cache them (faster rebuilds)
RUN mvn -B -DskipTests dependency:go-offline

# Copy source and build the application
COPY src/ ./src/

# Package the application (skip tests by default to speed up builds; remove -DskipTests to run tests)
RUN mvn -B -DskipTests package


# Runtime stage: use a small JRE image to run the packaged jar
FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

# Copy the built jar from the builder stage. Uses wildcard to match Spring Boot generated jar.
# If you know the exact artifact name you can replace "*.jar" with it for clarity.
COPY --from=builder /app/target/*.jar /app/app.jar

# Expose the same port Spring Boot uses (keep as-is)
EXPOSE 8080

# Optional: allow passing Java options via env var
ENV JAVA_OPTS="-Xms256m -Xmx512m"

# Run the jar
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
