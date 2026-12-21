package com.jooyoung.finance.bankaccount.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CreateBankAccountRequest(
    @NotNull(message = "Initial balance is required")
    @DecimalMin(value = "0.00", inclusive = true, message = "Initial balance must be zero or positive")
    @DecimalMax(value = "9999999999999.99", inclusive = true, message = "Initial balance exceeds maximum allowed amount")
    @Digits(
        integer = 13,
        fraction = 2,
        message = "Initial balance must have at most 13 integer digits and 2 decimal places"
    )
    BigDecimal initialBalance,

    @Pattern(regexp = "^(?i)\\s*[A-Z]{3}\\s*$", message = "Currency must be a 3-letter ISO code")
    String currency,

    @Size(max = 100, message = "Account name must be at most 100 characters")
    String name,

    Boolean isDefault
) {
}
