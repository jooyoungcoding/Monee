package com.jooyoung.finance.bankaccount.dto;

import com.jooyoung.finance.bankaccount.BankAccount;
import com.jooyoung.finance.bankaccount.SetupMethod;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record BankAccountResponse(
    UUID id,
    UUID userId,
    String name,
    String currency,
    BigDecimal initialBalance,
    BigDecimal currentBalance,
    SetupMethod setupMethod,
    boolean isDefault,
    boolean isArchived,
    Instant createdAt,
    Instant updatedAt
) {
    public static BankAccountResponse from(BankAccount account) {
        return new BankAccountResponse(
            account.getId(),
            account.getUser().getId(),
            account.getName(),
            account.getCurrency(),
            account.getInitialBalance(),
            account.getCurrentBalance(),
            account.getSetupMethod(),
            account.isDefaultAccount(),
            account.isArchived(),
            account.getCreatedAt(),
            account.getUpdatedAt()
        );
    }
}
