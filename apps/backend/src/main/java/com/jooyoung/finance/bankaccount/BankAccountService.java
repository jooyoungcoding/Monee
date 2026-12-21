package com.jooyoung.finance.bankaccount;

import com.jooyoung.finance.bankaccount.dto.BankAccountResponse;
import com.jooyoung.finance.bankaccount.dto.CreateBankAccountRequest;
import com.jooyoung.finance.user.AccountStatus;
import com.jooyoung.finance.user.User;
import com.jooyoung.finance.user.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BankAccountService {

    private static final Pattern CURRENCY_CODE_PATTERN = Pattern.compile("^[A-Z]{3}$");
    private static final BigDecimal MAX_BALANCE = new BigDecimal("9999999999999.99");

    private final BankAccountRepository bankAccountRepository;
    private final UserRepository userRepository;

    public BankAccountService(
        BankAccountRepository bankAccountRepository,
        UserRepository userRepository
    ) {
        this.bankAccountRepository = bankAccountRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BankAccountResponse createManualAccount(UUID userId, CreateBankAccountRequest request) {
        if (request.initialBalance() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Initial balance is required");
        }

        BigDecimal normalizedBalance = normalizeBalance(request.initialBalance());

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User account not found"));

        String normalizedCurrency = resolveCurrency(request.currency(), user.getDefaultCurrency());
        String normalizedName = resolveName(request.name());

        Optional<BankAccount> existingDefault =
            bankAccountRepository.findByUser_IdAndDefaultAccountTrueAndArchivedFalse(userId);

        boolean makeDefault = existingDefault.isEmpty()
            ? !Boolean.FALSE.equals(request.isDefault())
            : Boolean.TRUE.equals(request.isDefault());

        if (makeDefault && existingDefault.isPresent()) {
            BankAccount previousDefault = existingDefault.get();
            previousDefault.setDefaultAccount(false);
            bankAccountRepository.saveAndFlush(previousDefault);
        }

        BankAccount account = new BankAccount(
            user,
            normalizedName,
            normalizedCurrency,
            normalizedBalance,
            normalizedBalance,
            SetupMethod.MANUAL,
            makeDefault
        );

        BankAccount savedAccount;
        try {
            savedAccount = bankAccountRepository.saveAndFlush(account);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Default bank account conflict, please retry",
                ex
            );
        }

        boolean userModified = false;
        if (makeDefault && !normalizedCurrency.equals(user.getDefaultCurrency())) {
            user.updateDefaultCurrency(normalizedCurrency);
            userModified = true;
        }
        if (user.getAccountStatus() == AccountStatus.BALANCE_SETUP) {
            user.activate();
            userModified = true;
        }
        if (userModified) {
            userRepository.save(user);
        }

        return BankAccountResponse.from(savedAccount);
    }

    @Transactional(readOnly = true)
    public List<BankAccountResponse> listAccounts(UUID userId) {
        return bankAccountRepository
            .findByUser_IdAndArchivedFalseOrderByDefaultAccountDescCreatedAtAsc(userId)
            .stream()
            .map(BankAccountResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public BankAccountResponse getAccount(UUID userId, UUID accountId) {
        BankAccount account = bankAccountRepository
            .findByIdAndUser_IdAndArchivedFalse(accountId, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bank account not found"));
        return BankAccountResponse.from(account);
    }

    private static BigDecimal normalizeBalance(BigDecimal raw) {
        if (raw.compareTo(BigDecimal.ZERO) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Initial balance must be zero or positive");
        }
        if (raw.compareTo(MAX_BALANCE) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Initial balance exceeds maximum allowed amount");
        }
        BigDecimal stripped = raw.stripTrailingZeros();
        if (stripped.scale() > 2) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Initial balance must have at most 2 decimal places"
            );
        }
        return stripped.setScale(2, RoundingMode.UNNECESSARY);
    }

    private static String resolveCurrency(String requestedCurrency, String userDefaultCurrency) {
        String candidate = (requestedCurrency == null)
            ? userDefaultCurrency
            : requestedCurrency.trim().toUpperCase(Locale.ROOT);
        if (candidate == null || !CURRENCY_CODE_PATTERN.matcher(candidate).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Currency must be a 3-letter ISO code");
        }
        return candidate;
    }

    private static String resolveName(String requestedName) {
        if (requestedName == null || requestedName.isBlank()) {
            return BankAccount.DEFAULT_NAME;
        }
        String trimmed = requestedName.trim();
        if (trimmed.length() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Account name must be at most 100 characters");
        }
        return trimmed;
    }
}
