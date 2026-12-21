package com.jooyoung.finance.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.jooyoung.finance.auth.dto.AuthResponse;
import com.jooyoung.finance.auth.dto.LoginRequest;
import com.jooyoung.finance.auth.dto.RefreshTokenRequest;
import com.jooyoung.finance.auth.dto.RegisterRequest;
import com.jooyoung.finance.user.AccountStatus;
import com.jooyoung.finance.user.AccountStatusConverter;
import com.jooyoung.finance.user.User;
import com.jooyoung.finance.user.UserRepository;
import tools.jackson.databind.json.JsonMapper;
import java.lang.reflect.Field;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class AuthServiceTest {

    private static final String TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef";
    private static final Instant START_TIME = Instant.parse("2026-12-16T04:00:00Z");

    @Test
    void registerCreatesUserHashesPasswordAndIssuesTokensWith90DaySessionCap() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        Clock clock = Clock.fixed(START_TIME, ZoneOffset.UTC);
        JwtService jwtService = new JwtService(defaultProperties(), clock);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            passwordEncoder,
            jwtService,
            clock
        );

        UUID savedUserId = UUID.randomUUID();
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(userRepository.existsByMobileNumber("+84912345678")).thenReturn(false);
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> {
            User u = invocation.getArgument(0);
            setField(u, "id", savedUserId);
            setField(u, "createdAt", START_TIME);
            setField(u, "updatedAt", START_TIME);
            return u;
        });
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(i -> i.getArgument(0));

        RegisterRequest request = new RegisterRequest(
            "  Alice Nguyen  ",
            "  Alice@Example.com ",
            "+84 912-345 678",
            LocalDate.of(1999, 8, 15),
            "StrongPass123!",
            "StrongPass123!"
        );

        AuthResponse response = authService.register(request);

        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(900L);
        assertThat(response.refreshTokenExpiresAt()).isEqualTo(START_TIME.plus(Duration.ofDays(30)));
        assertThat(response.sessionExpiresAt()).isEqualTo(START_TIME.plus(Duration.ofDays(90)));
        assertThat(jwtService.parseAndValidateAccessToken(response.accessToken())).isEqualTo(savedUserId);
        assertThat(response.user().id()).isEqualTo(savedUserId);
        assertThat(response.user().fullName()).isEqualTo("Alice Nguyen");
        assertThat(response.user().email()).isEqualTo("alice@example.com");
        assertThat(response.user().mobileNumber()).isEqualTo("+84912345678");
        assertThat(response.user().accountStatus()).isEqualTo(AccountStatus.BALANCE_SETUP);

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(userCaptor.capture());
        assertThat(userCaptor.getValue().getAccountStatus()).isEqualTo(AccountStatus.BALANCE_SETUP);
        assertThat(userCaptor.getValue().getPasswordHash()).isNotEqualTo("StrongPass123!");
        assertThat(passwordEncoder.matches("StrongPass123!", userCaptor.getValue().getPasswordHash())).isTrue();

        ArgumentCaptor<RefreshToken> tokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(tokenCaptor.capture());
        RefreshToken savedToken = tokenCaptor.getValue();
        assertThat(savedToken.getTokenHash()).isEqualTo(jwtService.hashRefreshToken(response.refreshToken()));
        assertThat(savedToken.getTokenHash()).isNotEqualTo(response.refreshToken());
        assertThat(savedToken.getExpiresAt()).isEqualTo(START_TIME.plus(Duration.ofDays(30)));
        assertThat(savedToken.getSessionExpiresAt()).isEqualTo(START_TIME.plus(Duration.ofDays(90)));
    }

    @Test
    void registerRejectsMismatchedConfirmPassword() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        Clock clock = Clock.fixed(START_TIME, ZoneOffset.UTC);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            new BCryptPasswordEncoder(),
            new JwtService(defaultProperties(), clock),
            clock
        );

        RegisterRequest request = new RegisterRequest(
            "Alice",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            "StrongPass123!",
            "DifferentPass123!"
        );

        assertThatThrownBy(() -> authService.register(request))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);

        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void registerRejectsDuplicateEmail() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        Clock clock = Clock.fixed(START_TIME, ZoneOffset.UTC);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            new BCryptPasswordEncoder(),
            new JwtService(defaultProperties(), clock),
            clock
        );

        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        RegisterRequest request = new RegisterRequest(
            "Alice",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            "StrongPass123!",
            "StrongPass123!"
        );

        assertThatThrownBy(() -> authService.register(request))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.CONFLICT);
    }

    @Test
    void refreshCapsSlidingExpiryAt90DayAbsoluteSessionMax() throws Exception {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        Instant day75 = START_TIME.plus(Duration.ofDays(75));
        Instant absoluteMax = START_TIME.plus(Duration.ofDays(90));
        Clock clock = Clock.fixed(day75, ZoneOffset.UTC);
        JwtService jwtService = new JwtService(defaultProperties(), clock);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            new BCryptPasswordEncoder(),
            jwtService,
            clock
        );

        User user = new User("Alice", "alice@example.com", "+84912345678", LocalDate.of(1999, 8, 15), "hash");
        setField(user, "id", UUID.randomUUID());
        String rawOld = jwtService.generateOpaqueRefreshToken();
        RefreshToken stored = new RefreshToken(
            user,
            jwtService.hashRefreshToken(rawOld),
            START_TIME.plus(Duration.ofDays(80)),
            absoluteMax,
            START_TIME.plus(Duration.ofDays(50))
        );

        when(refreshTokenRepository.findByTokenHash(jwtService.hashRefreshToken(rawOld)))
            .thenReturn(Optional.of(stored));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(i -> i.getArgument(0));

        AuthResponse refreshed = authService.refresh(new RefreshTokenRequest(rawOld));

        assertThat(stored.isRevoked()).isTrue();
        assertThat(refreshed.refreshToken()).isNotEqualTo(rawOld);
        assertThat(refreshed.refreshTokenExpiresAt()).isEqualTo(absoluteMax);
        assertThat(refreshed.sessionExpiresAt()).isEqualTo(absoluteMax);
    }

    @Test
    void refreshRevokesAllSessionsWhenRevokedTokenIsReused() throws Exception {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        Clock clock = Clock.fixed(START_TIME.plus(Duration.ofDays(2)), ZoneOffset.UTC);
        JwtService jwtService = new JwtService(defaultProperties(), clock);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            new BCryptPasswordEncoder(),
            jwtService,
            clock
        );

        UUID userId = UUID.randomUUID();
        User user = new User("Alice", "alice@example.com", "+84912345678", LocalDate.of(1999, 8, 15), "hash");
        setField(user, "id", userId);
        String rawReused = jwtService.generateOpaqueRefreshToken();
        RefreshToken revoked = new RefreshToken(
            user,
            jwtService.hashRefreshToken(rawReused),
            START_TIME.plus(Duration.ofDays(30)),
            START_TIME.plus(Duration.ofDays(90)),
            START_TIME
        );
        revoked.revoke(START_TIME.plus(Duration.ofDays(1)));

        when(refreshTokenRepository.findByTokenHash(jwtService.hashRefreshToken(rawReused)))
            .thenReturn(Optional.of(revoked));

        assertThatThrownBy(() -> authService.refresh(new RefreshTokenRequest(rawReused)))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.UNAUTHORIZED);

        verify(refreshTokenRepository).revokeAllActiveByUserId(userId, START_TIME.plus(Duration.ofDays(2)));
    }

    @Test
    void loginAuthenticatesNormalizedEmailAndIssuesFreshSessionTokens() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        Clock clock = Clock.fixed(START_TIME, ZoneOffset.UTC);
        JwtService jwtService = new JwtService(defaultProperties(), clock);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            passwordEncoder,
            jwtService,
            clock
        );

        UUID userId = UUID.randomUUID();
        User storedUser = new User(
            "Alice Nguyen",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            passwordEncoder.encode("StrongPass123!")
        );
        setField(storedUser, "id", userId);
        setField(storedUser, "createdAt", START_TIME.minus(Duration.ofDays(5)));
        storedUser.activate();

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(storedUser));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(i -> i.getArgument(0));

        AuthResponse response = authService.login(new LoginRequest("  Alice@Example.com ", "StrongPass123!"));

        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(900L);
        assertThat(response.refreshTokenExpiresAt()).isEqualTo(START_TIME.plus(Duration.ofDays(30)));
        assertThat(response.sessionExpiresAt()).isEqualTo(START_TIME.plus(Duration.ofDays(90)));
        assertThat(jwtService.parseAndValidateAccessToken(response.accessToken())).isEqualTo(userId);
        assertThat(response.user().id()).isEqualTo(userId);
        assertThat(response.user().email()).isEqualTo("alice@example.com");
        assertThat(response.user().accountStatus()).isEqualTo(AccountStatus.ACTIVE);

        ArgumentCaptor<RefreshToken> tokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(tokenCaptor.capture());
        assertThat(tokenCaptor.getValue().getTokenHash())
            .isEqualTo(jwtService.hashRefreshToken(response.refreshToken()));
    }

    @Test
    void loginRejectsUnknownEmailWithUnauthorized() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        Clock clock = Clock.fixed(START_TIME, ZoneOffset.UTC);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            new BCryptPasswordEncoder(),
            new JwtService(defaultProperties(), clock),
            clock
        );

        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("missing@example.com", "StrongPass123!")))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.UNAUTHORIZED);

        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void loginRejectsWrongPasswordWithUnauthorized() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        Clock clock = Clock.fixed(START_TIME, ZoneOffset.UTC);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            passwordEncoder,
            new JwtService(defaultProperties(), clock),
            clock
        );

        User storedUser = new User(
            "Alice Nguyen",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            passwordEncoder.encode("StrongPass123!")
        );
        setField(storedUser, "id", UUID.randomUUID());

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(storedUser));

        assertThatThrownBy(() -> authService.login(new LoginRequest("alice@example.com", "WrongPass999!")))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.UNAUTHORIZED);

        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void logoutRevokesActiveRefreshToken() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        Instant logoutTime = START_TIME.plus(Duration.ofHours(2));
        Clock clock = Clock.fixed(logoutTime, ZoneOffset.UTC);
        JwtService jwtService = new JwtService(defaultProperties(), clock);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            new BCryptPasswordEncoder(),
            jwtService,
            clock
        );

        User user = new User("Alice", "alice@example.com", "+84912345678", LocalDate.of(1999, 8, 15), "hash");
        String rawToken = jwtService.generateOpaqueRefreshToken();
        RefreshToken stored = new RefreshToken(
            user,
            jwtService.hashRefreshToken(rawToken),
            START_TIME.plus(Duration.ofDays(30)),
            START_TIME.plus(Duration.ofDays(90)),
            START_TIME
        );

        when(refreshTokenRepository.findByTokenHash(jwtService.hashRefreshToken(rawToken)))
            .thenReturn(Optional.of(stored));

        authService.logout(new RefreshTokenRequest(rawToken));

        assertThat(stored.isRevoked()).isTrue();
        assertThat(stored.getRevokedAt()).isEqualTo(logoutTime);
        verify(refreshTokenRepository).save(stored);
    }

    @Test
    void logoutIsIdempotentForUnknownRefreshToken() {
        UserRepository userRepository = mock(UserRepository.class);
        RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
        Clock clock = Clock.fixed(START_TIME, ZoneOffset.UTC);
        JwtService jwtService = new JwtService(defaultProperties(), clock);
        AuthService authService = new AuthService(
            userRepository,
            refreshTokenRepository,
            new BCryptPasswordEncoder(),
            jwtService,
            clock
        );

        when(refreshTokenRepository.findByTokenHash(any())).thenReturn(Optional.empty());

        authService.logout(new RefreshTokenRequest("unknown-refresh-token"));

        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void accountStatusSerializesAndConvertsToLowercaseValues() {
        AccountStatusConverter converter = new AccountStatusConverter();
        assertThat(converter.convertToDatabaseColumn(AccountStatus.BALANCE_SETUP)).isEqualTo("balance_setup");
        assertThat(converter.convertToDatabaseColumn(AccountStatus.ACTIVE)).isEqualTo("active");
        assertThat(converter.convertToEntityAttribute("balance_setup")).isEqualTo(AccountStatus.BALANCE_SETUP);
        assertThat(converter.convertToEntityAttribute("active")).isEqualTo(AccountStatus.ACTIVE);
        assertThatThrownBy(() -> converter.convertToEntityAttribute("unknown"))
            .isInstanceOf(IllegalArgumentException.class);

        User user = new User("Alice", "alice@example.com", "+84912345678", LocalDate.of(1999, 8, 15), "hash");
        setField(user, "id", UUID.randomUUID());
        setField(user, "createdAt", START_TIME);

        JsonMapper jsonMapper = JsonMapper.builder().build();
        String signupJson = jsonMapper.writeValueAsString(AuthResponse.UserSummary.from(user));
        assertThat(signupJson).contains("\"accountStatus\":\"balance_setup\"");

        user.activate();
        String activeJson = jsonMapper.writeValueAsString(AuthResponse.UserSummary.from(user));
        assertThat(activeJson).contains("\"accountStatus\":\"active\"");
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

    private static void setField(Object target, String fieldName, Object value) {
        try {
            Field field = target.getClass().getDeclaredField(fieldName);
            field.setAccessible(true);
            field.set(target, value);
        } catch (ReflectiveOperationException ex) {
            throw new RuntimeException(ex);
        }
    }
}
