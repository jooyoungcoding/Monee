package com.jooyoung.finance.bankaccount;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum SetupMethod {
    SCAN_BALANCE("scan_balance"),
    IMPORT_STATEMENT("import_statement"),
    MANUAL("manual");

    private final String value;

    SetupMethod(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static SetupMethod fromValue(String raw) {
        if (raw == null) {
            return null;
        }
        for (SetupMethod method : values()) {
            if (method.value.equals(raw)) {
                return method;
            }
        }
        throw new IllegalArgumentException("Unknown setup method: " + raw);
    }
}
