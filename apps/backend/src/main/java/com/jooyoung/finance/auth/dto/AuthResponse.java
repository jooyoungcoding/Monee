package com.jooyoung.finance.auth.dto;

import com.jooyoung.finance.user.AccountStatus;
import com.jooyoung.finance.user.User;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record AuthResponse(
    String accessToken,
    String refreshToken,
    String tokenType,
    long expiresIn,
    Instant refreshTokenExpiresAt,
    Instant sessionExpiresAt,
    UserSummary user
) {
    public record UserSummary(
        UUID id,
        String fullName,
        String email,
        String mobileNumber,
        LocalDate dateOfBirth,
        AccountStatus accountStatus,
        Instant createdAt
    ) {
        public static UserSummary from(User user) {
            return new UserSummary(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getMobileNumber(),
                user.getDateOfBirth(),
                user.getAccountStatus(),
                user.getCreatedAt()
            );
        }
    }

    public static AuthResponse bearer(
        String accessToken,
        String refreshToken,
        long expiresIn,
        Instant refreshTokenExpiresAt,
        Instant sessionExpiresAt,
        User user
    ) {
        return new AuthResponse(
            accessToken,
            refreshToken,
            "Bearer",
            expiresIn,
            refreshTokenExpiresAt,
            sessionExpiresAt,
            UserSummary.from(user)
        );
    }
}
