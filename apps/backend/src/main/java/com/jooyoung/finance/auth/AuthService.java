package com.jooyoung.finance.auth;

import com.jooyoung.finance.auth.dto.AuthResponse;
import com.jooyoung.finance.auth.dto.LoginRequest;
import com.jooyoung.finance.auth.dto.RefreshTokenRequest;
import com.jooyoung.finance.auth.dto.RegisterRequest;
import com.jooyoung.finance.user.AccountStatus;
import com.jooyoung.finance.user.User;
import com.jooyoung.finance.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    // Valid BCrypt hash used when email does not exist to equalize login response
    // timing.
    private static final String DUMMY_PASSWORD_HASH = "$2a$10$7EqJtq98hPqEX7fNZaFWoOHi7m1vN9F8kH4Q5dX4x6fH2bQ7gG3K2";

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final Clock clock;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            Clock clock) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.clock = clock;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Passwords do not match");
        }

        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        String normalizedMobile = request.mobileNumber().replaceAll("[\\s-]+", "");
        String normalizedName = request.fullName().trim();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }
        if (userRepository.existsByMobileNumber(normalizedMobile)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mobile number is already registered");
        }

        String passwordHash = passwordEncoder.encode(request.password());
        User user = new User(
                normalizedName,
                normalizedEmail,
                normalizedMobile,
                request.dateOfBirth(),
                passwordHash,
                AccountStatus.BALANCE_SETUP);

        User savedUser;
        try {
            savedUser = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email or mobile number is already registered",
                    ex);
        }

        Instant now = Instant.now(clock);
        Instant sessionExpiresAt = now.plus(jwtService.getMaxSessionTtl());
        return issueSessionTokens(savedUser, now, sessionExpiresAt);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail).orElse(null);

        if (user == null) {
            passwordEncoder.matches(request.password(), DUMMY_PASSWORD_HASH);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        Instant now = Instant.now(clock);
        Instant sessionExpiresAt = now.plus(jwtService.getMaxSessionTtl());
        return issueSessionTokens(user, now, sessionExpiresAt);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthResponse refresh(RefreshTokenRequest request) {
        Instant now = Instant.now(clock);
        String tokenHash = jwtService.hashRefreshToken(request.refreshToken().trim());

        RefreshToken stored = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        if (stored.isRevoked()) {
            // Possible token theft/replay: revoke every active session for this user.
            refreshTokenRepository.revokeAllActiveByUserId(stored.getUser().getId(), now);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token has been revoked");
        }

        if (stored.isExpired(now)) {
            stored.revoke(now);
            refreshTokenRepository.save(stored);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expired, please log in again");
        }

        stored.revoke(now);
        refreshTokenRepository.save(stored);

        return issueSessionTokens(stored.getUser(), now, stored.getSessionExpiresAt());
    }

    @Transactional
    public void logout(RefreshTokenRequest request) {
        String tokenHash = jwtService.hashRefreshToken(request.refreshToken().trim());
        refreshTokenRepository.findByTokenHash(tokenHash).ifPresent(stored -> {
            if (!stored.isRevoked()) {
                stored.revoke(Instant.now(clock));
                refreshTokenRepository.save(stored);
            }
        });
    }

    private AuthResponse issueSessionTokens(User user, Instant now, Instant sessionExpiresAt) {
        String accessToken = jwtService.generateAccessToken(user, now);
        String rawRefreshToken = jwtService.generateOpaqueRefreshToken();
        String refreshTokenHash = jwtService.hashRefreshToken(rawRefreshToken);

        Instant slidingExpiry = now.plus(jwtService.getRefreshTokenTtl());
        Instant refreshExpiresAt = slidingExpiry.isBefore(sessionExpiresAt) ? slidingExpiry : sessionExpiresAt;

        RefreshToken refreshToken = new RefreshToken(
            user,
            refreshTokenHash,
            refreshExpiresAt,
            sessionExpiresAt,
            now
        );
        refreshTokenRepository.save(refreshToken);

        return AuthResponse.bearer(
            accessToken,
            rawRefreshToken,
            jwtService.getAccessTokenTtlSeconds(),
            refreshExpiresAt,
            sessionExpiresAt,
            user
        );
    }
}
