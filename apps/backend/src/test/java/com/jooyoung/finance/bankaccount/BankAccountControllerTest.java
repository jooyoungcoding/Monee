package com.jooyoung.finance.bankaccount;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jooyoung.finance.bankaccount.dto.BankAccountResponse;
import com.jooyoung.finance.bankaccount.dto.CreateBankAccountRequest;
import com.jooyoung.finance.config.ApiExceptionHandler;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class BankAccountControllerTest {

    private static final Instant NOW = Instant.parse("2026-12-21T07:45:00Z");

    private BankAccountService bankAccountService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        bankAccountService = mock(BankAccountService.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new BankAccountController(bankAccountService))
            .setControllerAdvice(new ApiExceptionHandler())
            .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
            .build();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void postBankAccountsReturns201CreatedWithLocationHeaderAndBody() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID accountId = UUID.randomUUID();
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(userId, null, List.of())
        );

        BankAccountResponse created = new BankAccountResponse(
            accountId,
            userId,
            "Main Balance",
            "VND",
            new BigDecimal("15000000.00"),
            new BigDecimal("15000000.00"),
            SetupMethod.MANUAL,
            true,
            false,
            NOW,
            NOW
        );
        when(bankAccountService.createManualAccount(eq(userId), any(CreateBankAccountRequest.class)))
            .thenReturn(created);

        mockMvc.perform(
            post("/api/bank-accounts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "initialBalance": 15000000,
                      "currency": "VND"
                    }
                    """)
        )
            .andExpect(status().isCreated())
            .andExpect(header().string("Location", "/api/bank-accounts/" + accountId))
            .andExpect(jsonPath("$.id").value(accountId.toString()))
            .andExpect(jsonPath("$.userId").value(userId.toString()))
            .andExpect(jsonPath("$.name").value("Main Balance"))
            .andExpect(jsonPath("$.currency").value("VND"))
            .andExpect(jsonPath("$.initialBalance").value(15000000.00))
            .andExpect(jsonPath("$.currentBalance").value(15000000.00))
            .andExpect(jsonPath("$.setupMethod").value("manual"))
            .andExpect(jsonPath("$.isDefault").value(true))
            .andExpect(jsonPath("$.isArchived").value(false));
    }

    @Test
    void postBankAccountsRejectsMissingOrNegativeBalanceWith400() throws Exception {
        UUID userId = UUID.randomUUID();
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(userId, null, List.of())
        );

        mockMvc.perform(
            post("/api/bank-accounts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "currency": "USD"
                    }
                    """)
        )
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("Validation failed"))
            .andExpect(jsonPath("$.errors.initialBalance").value("Initial balance is required"));

        mockMvc.perform(
            post("/api/bank-accounts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "initialBalance": -50,
                      "currency": "USD"
                    }
                    """)
        )
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.errors.initialBalance").value("Initial balance must be zero or positive"));
    }

    @Test
    void postAndGetBankAccountsReturn401WhenUnauthenticated() throws Exception {
        mockMvc.perform(
            post("/api/bank-accounts")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "initialBalance": 100
                    }
                    """)
        )
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/bank-accounts"))
            .andExpect(status().isUnauthorized());
    }
}
