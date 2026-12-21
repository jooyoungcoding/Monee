package com.jooyoung.finance.bankaccount;

import com.jooyoung.finance.bankaccount.dto.BankAccountResponse;
import com.jooyoung.finance.bankaccount.dto.CreateBankAccountRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/bank-accounts")
public class BankAccountController {

    private final BankAccountService bankAccountService;

    public BankAccountController(BankAccountService bankAccountService) {
        this.bankAccountService = bankAccountService;
    }

    @PostMapping
    public ResponseEntity<BankAccountResponse> createBankAccount(
        @AuthenticationPrincipal UUID userId,
        @Valid @RequestBody CreateBankAccountRequest request
    ) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        BankAccountResponse created = bankAccountService.createManualAccount(authenticatedUserId, request);
        URI location = URI.create("/api/bank-accounts/" + created.id());
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<BankAccountResponse> listBankAccounts(@AuthenticationPrincipal UUID userId) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        return bankAccountService.listAccounts(authenticatedUserId);
    }

    @GetMapping("/{accountId}")
    public BankAccountResponse getBankAccount(
        @AuthenticationPrincipal UUID userId,
        @PathVariable UUID accountId
    ) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        return bankAccountService.getAccount(authenticatedUserId, accountId);
    }

    private static UUID requireAuthenticatedUser(UUID userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userId;
    }
}
