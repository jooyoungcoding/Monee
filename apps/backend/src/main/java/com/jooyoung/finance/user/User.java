package com.jooyoung.finance.user;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(name = "email", nullable = false, unique = true)
    private String email;

    @Column(name = "mobile_number", nullable = false, unique = true)
    private String mobileNumber;

    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Convert(converter = AccountStatusConverter.class)
    @Column(name = "account_status", nullable = false)
    private AccountStatus accountStatus;

    @Column(name = "default_currency", nullable = false)
    private String defaultCurrency = "VND";

    @Column(name = "timezone", nullable = false)
    private String timezone = "Asia/Ho_Chi_Minh";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected User() {
    }

    public User(
        String fullName,
        String email,
        String mobileNumber,
        LocalDate dateOfBirth,
        String passwordHash
    ) {
        this(fullName, email, mobileNumber, dateOfBirth, passwordHash, AccountStatus.BALANCE_SETUP);
    }

    public User(
        String fullName,
        String email,
        String mobileNumber,
        LocalDate dateOfBirth,
        String passwordHash,
        AccountStatus accountStatus
    ) {
        this.fullName = fullName;
        this.email = email;
        this.mobileNumber = mobileNumber;
        this.dateOfBirth = dateOfBirth;
        this.passwordHash = passwordHash;
        this.accountStatus = Objects.requireNonNull(accountStatus, "accountStatus must not be null");
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.accountStatus == null) {
            this.accountStatus = AccountStatus.BALANCE_SETUP;
        }
        if (this.defaultCurrency == null || this.defaultCurrency.isBlank()) {
            this.defaultCurrency = "VND";
        }
        if (this.timezone == null || this.timezone.isBlank()) {
            this.timezone = "Asia/Ho_Chi_Minh";
        }
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public AccountStatus getAccountStatus() {
        return accountStatus;
    }

    public void activate() {
        this.accountStatus = AccountStatus.ACTIVE;
    }

    public String getDefaultCurrency() {
        return defaultCurrency;
    }

    public void updateDefaultCurrency(String defaultCurrency) {
        this.defaultCurrency = Objects.requireNonNull(defaultCurrency, "defaultCurrency must not be null");
    }

    public String getTimezone() {
        return timezone;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
