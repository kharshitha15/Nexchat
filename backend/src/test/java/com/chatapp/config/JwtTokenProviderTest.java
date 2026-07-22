package com.chatapp.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class JwtTokenProviderTest {

    private JwtTokenProvider jwtTokenProvider;
    private final String testSecret = "l9LMJ1JaC5yCmHOklNTRWX1yVxOoCvlH74Cx+dtv1Lp23BnwAdBexJ1PxNiVhQU6Ullnq0PNuc+GJ/qO/7+9Yg==";
    private final long testExpirationMs = 3600000; // 1 hour

    @BeforeEach
    void setUp() {
        jwtTokenProvider = new JwtTokenProvider(testSecret, testExpirationMs);
    }

    @Test
    void generateAndParseToken_ShouldRoundTripCorrectly() {
        // Arrange
        String username = "alice_test";

        // Act
        String token = jwtTokenProvider.generateToken(username);
        String parsedUsername = jwtTokenProvider.getUsernameFromToken(token);
        boolean isValid = jwtTokenProvider.validateToken(token);

        // Assert
        assertNotNull(token);
        assertEquals(username, parsedUsername);
        assertTrue(isValid);
    }

    @Test
    void validateToken_WithTamperedToken_ShouldReturnFalse() {
        // Arrange
        String token = jwtTokenProvider.generateToken("bob_test");
        String tamperedToken = token + "tamper";

        // Act
        boolean isValid = jwtTokenProvider.validateToken(tamperedToken);

        // Assert
        assertFalse(isValid);
    }

    @Test
    void validateToken_WithExpiredToken_ShouldReturnFalse() {
        // Arrange
        // Create a provider with a negative expiration time so the token is instantly expired
        JwtTokenProvider expiredProvider = new JwtTokenProvider(testSecret, -1000L);
        String expiredToken = expiredProvider.generateToken("expired_user");

        // Act
        boolean isValid = jwtTokenProvider.validateToken(expiredToken);

        // Assert
        assertFalse(isValid);
    }
}
