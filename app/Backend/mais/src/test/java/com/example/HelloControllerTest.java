package com.example;

import io.restassured.RestAssured;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import static io.restassured.RestAssured.given;
import static io.restassured.RestAssured.when;
import static org.hamcrest.Matchers.is;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public class HelloControllerTest {

    @LocalServerPort
    private int port;

    @BeforeEach
    void setUp() {
        RestAssured.port = port;
    }

    @Test
    void testHello() {
        when().get("/")
                .then()
                .statusCode(200)
                .body(is("Hello World!"));
    }

    @Test
    void testCalc() {
        given()
                .param("left", 100)
                .param("right", 200)
                .get("/calc")
                .then()
                .statusCode(200)
                .body("left", is(100))
                .body("right", is(200))
                .body("answer", is(300));
    }
}
