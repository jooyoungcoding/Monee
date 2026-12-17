package com.jooyoung.finance.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.jooyoung.finance.user.User;
import java.lang.reflect.Field;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtException;

class JwtServiceTest {

    private static final String TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef";

    @Test
    void generateAndValidateAccessTokenRoundTrip() throws Exception {
        Instant fixedNow = Instant.parse("2026-12-16T04:00:00Z");
        Clock clock = Clock.fixed(fixedNow, ZoneOffset.UTC);
        JwtService jwtService = new JwtService(defaultProperties(), clock);

        UUID userId = UUID.randomUUID();
        User user = userWithId(userId, "test@example.com");

        String token = jwtService.generateAccessToken(user, fixedNow);
        UUID parsedUserId = jwtService.parseAndValidateAccessToken(token);

        assertThat(parsedUserId).isEqualTo(userId);
        assertThat(jwtService.getAccessTokenTtlSeconds()).isEqualTo(900L);
    }

    @Test
    void parseAndValidateRejectsExpiredAccessToken() throws Exception {
        Instant issuedAt = Instant.parse("2026-12-16T04:00:00Z");
        Instant afterExpiry = issuedAt.plus(Duration.ofMinutes(16));
        JwtService issuer = new JwtService(defaultProperties(), Clock.fixed(issuedAt, ZoneOffset.UTC));
        JwtService verifier = new JwtService(defaultProperties(), Clock.fixed(afterExpiry, ZoneOffset.UTC));

        User user = userWithId(UUID.randomUUID(), "expired@example.com");
        String token = issuer.generateAccessToken(user, issuedAt);

        assertThatThrownBy(() -> verifier.parseAndValidateAccessToken(token))
            .isInstanceOf(JwtException.class);
    }

    @Test
    void parseAndValidateRejectsTamperedToken() throws Exception {
        Instant fixedNow = Instant.parse("2026-12-16T04:00:00Z");
        JwtService jwtService = new JwtService(defaultProperties(), Clock.fixed(fixedNow, ZoneOffset.UTC));

        User user = userWithId(UUID.randomUUID(), "tamper@example.com");
        String token = jwtService.generateAccessToken(user, fixedNow);
        String tampered = token.substring(0, token.length() - 2) + (token.endsWith("a") ? "bb" : "aa");

        assertThatThrownBy(() -> jwtService.parseAndValidateAccessToken(tampered))
            .isInstanceOf(JwtException.class);
    }

    @Test
    void constructorRejectsShortSecret() {
        JwtProperties weak = new JwtProperties(
            "finzeli-backend",
            "too-short-secret",
            Duration.ofMinutes(15),
            Duration.ofDays(30),
            Duration.ofDays(90)
        );
        assertThatThrownBy(() -> new JwtService(weak, Clock.systemUTC()))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessageContaining("32 UTF-8 bytes");
    }

    @Test
    void opaqueRefreshTokenAndSha256HashingWorkDeterministically() {
        JwtService jwtService = new JwtService(defaultProperties(), Clock.systemUTC());
        String first = jwtService.generateOpaqueRefreshToken();
        String second = jwtService.generateOpaqueRefreshToken();

        assertThat(first).isNotBlank().isNotEqualTo(second);
        assertThat(jwtService.hashRefreshToken(first))
            .hasSize(64)
            .isEqualTo(jwtService.hashRefreshToken(first))
            .isNotEqualTo(first);
    }

    private static JwtProperties defaultProperties() {
        return new JwtProperties(
            "finzeli-backend",
            TEST_SECRET,
            Duration.ofMinutes(15),
            Duration.ofDays(30),
            Duration.ofDays(90)
        );
    }

    private static User userWithId(UUID id, String email) throws Exception {
        User user = new User("Nguyen Van A", email, "+84912345678", LocalDate.of(2000, 5, 20), "hashed");
        Field idField = User.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(user, id);
        return user;
    }
}
