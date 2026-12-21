package com.jooyoung.finance.bankaccount;

import com.jooyoung.finance.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "bank_accounts")
public class BankAccount {

    public static final String DEFAULT_NAME = "Main Balance";
    public static final String DEFAULT_CURRENCY = "VND";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "name", nullable = false)
    private String name = DEFAULT_NAME;

    @Column(name = "currency", nullable = false)
    private String currency = DEFAULT_CURRENCY;

    @Column(name = "initial_balance", nullable = false, precision = 15, scale = 2)
    private BigDecimal initialBalance = BigDecimal.ZERO;

    @Column(name = "current_balance", nullable = false, precision = 15, scale = 2)
    private BigDecimal currentBalance = BigDecimal.ZERO;

    @Convert(converter = SetupMethodConverter.class)
    @Column(name = "setup_method", nullable = false)
    private SetupMethod setupMethod = SetupMethod.MANUAL;

    @Column(name = "is_default", nullable = false)
    private boolean defaultAccount;

    @Column(name = "is_archived", nullable = false)
    private boolean archived;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BankAccount() {
    }

    public BankAccount(
        User user,
        String name,
        String currency,
        BigDecimal initialBalance,
        BigDecimal currentBalance,
        SetupMethod setupMethod,
        boolean defaultAccount
    ) {
        this.user = Objects.requireNonNull(user, "user must not be null");
        this.name = Objects.requireNonNull(name, "name must not be null");
        this.currency = Objects.requireNonNull(currency, "currency must not be null");
        this.initialBalance = Objects.requireNonNull(initialBalance, "initialBalance must not be null");
        this.currentBalance = Objects.requireNonNull(currentBalance, "currentBalance must not be null");
        this.setupMethod = Objects.requireNonNull(setupMethod, "setupMethod must not be null");
        this.defaultAccount = defaultAccount;
        this.archived = false;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.name == null || this.name.isBlank()) {
            this.name = DEFAULT_NAME;
        }
        if (this.currency == null || this.currency.isBlank()) {
            this.currency = DEFAULT_CURRENCY;
        }
        if (this.initialBalance == null) {
            this.initialBalance = BigDecimal.ZERO;
        }
        if (this.currentBalance == null) {
            this.currentBalance = this.initialBalance;
        }
        if (this.setupMethod == null) {
            this.setupMethod = SetupMethod.MANUAL;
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

    public User getUser() {
        return user;
    }

    public String getName() {
        return name;
    }

    public String getCurrency() {
        return currency;
    }

    public BigDecimal getInitialBalance() {
        return initialBalance;
    }

    public BigDecimal getCurrentBalance() {
        return currentBalance;
    }

    public SetupMethod getSetupMethod() {
        return setupMethod;
    }

    public boolean isDefaultAccount() {
        return defaultAccount;
    }

    public void setDefaultAccount(boolean defaultAccount) {
        this.defaultAccount = defaultAccount;
    }

    public boolean isArchived() {
        return archived;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
