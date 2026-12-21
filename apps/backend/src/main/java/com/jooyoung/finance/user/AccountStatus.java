package com.jooyoung.finance.user;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum AccountStatus {
    BALANCE_SETUP("balance_setup"),
    ACTIVE("active");

    private final String value;

    AccountStatus(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static AccountStatus fromValue(String raw) {
        if (raw == null) {
            return null;
        }
        for (AccountStatus status : values()) {
            if (status.value.equals(raw)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Unknown account status: " + raw);
    }
}
