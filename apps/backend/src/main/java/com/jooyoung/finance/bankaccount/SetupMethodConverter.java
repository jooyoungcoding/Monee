package com.jooyoung.finance.bankaccount;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class SetupMethodConverter implements AttributeConverter<SetupMethod, String> {

    @Override
    public String convertToDatabaseColumn(SetupMethod attribute) {
        return attribute == null ? null : attribute.getValue();
    }

    @Override
    public SetupMethod convertToEntityAttribute(String dbData) {
        return SetupMethod.fromValue(dbData);
    }
}
