package com.jooyoung.finance.bankaccount;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.jooyoung.finance.bankaccount.dto.BankAccountResponse;
import com.jooyoung.finance.bankaccount.dto.CreateBankAccountRequest;
import com.jooyoung.finance.user.AccountStatus;
import com.jooyoung.finance.user.User;
import com.jooyoung.finance.user.UserRepository;
import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

class BankAccountServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-21T07:45:00Z");

    @Test
    void createManualAccountInitializesBalanceActivatesUserAndUpdatesDefaultCurrency() {
        BankAccountRepository bankAccountRepository = mock(BankAccountRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        BankAccountService service = new BankAccountService(bankAccountRepository, userRepository);

        UUID userId = UUID.randomUUID();
        UUID accountId = UUID.randomUUID();
        User user = new User(
            "Alice Nguyen",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            "hashed-password",
            AccountStatus.BALANCE_SETUP
        );
        setField(user, "id", userId);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(bankAccountRepository.findByUser_IdAndDefaultAccountTrueAndArchivedFalse(userId))
            .thenReturn(Optional.empty());
        when(bankAccountRepository.saveAndFlush(any(BankAccount.class))).thenAnswer(invocation -> {
            BankAccount account = invocation.getArgument(0);
            setField(account, "id", accountId);
            setField(account, "createdAt", NOW);
            setField(account, "updatedAt", NOW);
            return account;
        });

        CreateBankAccountRequest request = new CreateBankAccountRequest(
            new BigDecimal("1250.5"),
            " usd ",
            null,
            null
        );

        BankAccountResponse response = service.createManualAccount(userId, request);

        assertThat(response.id()).isEqualTo(accountId);
        assertThat(response.userId()).isEqualTo(userId);
        assertThat(response.name()).isEqualTo("Main Balance");
        assertThat(response.currency()).isEqualTo("USD");
        assertThat(response.initialBalance()).isEqualByComparingTo("1250.50");
        assertThat(response.currentBalance()).isEqualByComparingTo("1250.50");
        assertThat(response.setupMethod()).isEqualTo(SetupMethod.MANUAL);
        assertThat(response.isDefault()).isTrue();
        assertThat(response.isArchived()).isFalse();
        assertThat(response.createdAt()).isEqualTo(NOW);

        assertThat(user.getAccountStatus()).isEqualTo(AccountStatus.ACTIVE);
        assertThat(user.getDefaultCurrency()).isEqualTo("USD");
        verify(userRepository).save(user);
    }

    @Test
    void createManualAccountAllowsZeroBalanceAndFallsBackToUserDefaultCurrency() {
        BankAccountRepository bankAccountRepository = mock(BankAccountRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        BankAccountService service = new BankAccountService(bankAccountRepository, userRepository);

        UUID userId = UUID.randomUUID();
        User user = new User(
            "Alice Nguyen",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            "hashed-password",
            AccountStatus.BALANCE_SETUP
        );
        setField(user, "id", userId);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(bankAccountRepository.findByUser_IdAndDefaultAccountTrueAndArchivedFalse(userId))
            .thenReturn(Optional.empty());
        when(bankAccountRepository.saveAndFlush(any(BankAccount.class))).thenAnswer(invocation -> {
            BankAccount account = invocation.getArgument(0);
            setField(account, "id", UUID.randomUUID());
            setField(account, "createdAt", NOW);
            setField(account, "updatedAt", NOW);
            return account;
        });

        BankAccountResponse response = service.createManualAccount(
            userId,
            new CreateBankAccountRequest(BigDecimal.ZERO, null, "  Cash Wallet  ", null)
        );

        assertThat(response.name()).isEqualTo("Cash Wallet");
        assertThat(response.currency()).isEqualTo("VND");
        assertThat(response.initialBalance()).isEqualByComparingTo("0.00");
        assertThat(response.currentBalance()).isEqualByComparingTo("0.00");
        assertThat(response.isDefault()).isTrue();
        assertThat(user.getAccountStatus()).isEqualTo(AccountStatus.ACTIVE);
    }

    @Test
    void createManualAccountDemotesPreviousDefaultBeforeInsertingNewDefault() {
        BankAccountRepository bankAccountRepository = mock(BankAccountRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        BankAccountService service = new BankAccountService(bankAccountRepository, userRepository);

        UUID userId = UUID.randomUUID();
        User user = new User(
            "Alice Nguyen",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            "hashed-password",
            AccountStatus.ACTIVE
        );
        setField(user, "id", userId);

        BankAccount previousDefault = new BankAccount(
            user,
            "Main Balance",
            "VND",
            new BigDecimal("5000000.00"),
            new BigDecimal("5000000.00"),
            SetupMethod.MANUAL,
            true
        );
        setField(previousDefault, "id", UUID.randomUUID());

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(bankAccountRepository.findByUser_IdAndDefaultAccountTrueAndArchivedFalse(userId))
            .thenReturn(Optional.of(previousDefault));
        when(bankAccountRepository.saveAndFlush(any(BankAccount.class))).thenAnswer(invocation -> {
            BankAccount account = invocation.getArgument(0);
            if (account.getId() == null) {
                setField(account, "id", UUID.randomUUID());
                setField(account, "createdAt", NOW);
                setField(account, "updatedAt", NOW);
            }
            return account;
        });

        BankAccountResponse created = service.createManualAccount(
            userId,
            new CreateBankAccountRequest(new BigDecimal("2500.00"), "SGD", "Primary SGD", true)
        );

        assertThat(previousDefault.isDefaultAccount()).isFalse();
        assertThat(created.isDefault()).isTrue();
        assertThat(user.getDefaultCurrency()).isEqualTo("SGD");

        InOrder order = inOrder(bankAccountRepository);
        order.verify(bankAccountRepository).saveAndFlush(previousDefault);
        order.verify(bankAccountRepository).saveAndFlush(any(BankAccount.class));
    }

    @Test
    void createManualAccountRejectsInvalidBalanceOrCurrency() {
        BankAccountRepository bankAccountRepository = mock(BankAccountRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        BankAccountService service = new BankAccountService(bankAccountRepository, userRepository);

        UUID userId = UUID.randomUUID();
        User user = new User(
            "Alice Nguyen",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            "hashed-password"
        );
        setField(user, "id", userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> service.createManualAccount(
            userId,
            new CreateBankAccountRequest(new BigDecimal("-10.00"), "VND", null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);

        assertThatThrownBy(() -> service.createManualAccount(
            userId,
            new CreateBankAccountRequest(new BigDecimal("12.345"), "USD", null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);

        assertThatThrownBy(() -> service.createManualAccount(
            userId,
            new CreateBankAccountRequest(new BigDecimal("100.00"), "USDT", null, null)
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.BAD_REQUEST);

        verify(bankAccountRepository, never()).saveAndFlush(any());
    }

    @Test
    void listAndGetAccountsEnforceOwnership() {
        BankAccountRepository bankAccountRepository = mock(BankAccountRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        BankAccountService service = new BankAccountService(bankAccountRepository, userRepository);

        UUID userId = UUID.randomUUID();
        UUID accountId = UUID.randomUUID();
        User user = new User(
            "Alice Nguyen",
            "alice@example.com",
            "+84912345678",
            LocalDate.of(1999, 8, 15),
            "hashed-password",
            AccountStatus.ACTIVE
        );
        setField(user, "id", userId);

        BankAccount account = new BankAccount(
            user,
            "Main Balance",
            "VND",
            new BigDecimal("15000000.00"),
            new BigDecimal("15000000.00"),
            SetupMethod.MANUAL,
            true
        );
        setField(account, "id", accountId);
        setField(account, "createdAt", NOW);
        setField(account, "updatedAt", NOW);

        when(bankAccountRepository.findByUser_IdAndArchivedFalseOrderByDefaultAccountDescCreatedAtAsc(userId))
            .thenReturn(List.of(account));
        when(bankAccountRepository.findByIdAndUser_IdAndArchivedFalse(accountId, userId))
            .thenReturn(Optional.of(account));
        when(bankAccountRepository.findByIdAndUser_IdAndArchivedFalse(accountId, UUID.fromString("00000000-0000-0000-0000-000000000001")))
            .thenReturn(Optional.empty());

        List<BankAccountResponse> accounts = service.listAccounts(userId);
        assertThat(accounts).hasSize(1);
        assertThat(accounts.getFirst().id()).isEqualTo(accountId);

        assertThat(service.getAccount(userId, accountId).initialBalance())
            .isEqualByComparingTo("15000000.00");

        assertThatThrownBy(() -> service.getAccount(
            UUID.fromString("00000000-0000-0000-0000-000000000001"),
            accountId
        ))
            .isInstanceOf(ResponseStatusException.class)
            .extracting(ex -> ((ResponseStatusException) ex).getStatusCode())
            .isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void setupMethodAndResponseSerializeWithExpectedRestFieldNames() {
        SetupMethodConverter converter = new SetupMethodConverter();
        assertThat(converter.convertToDatabaseColumn(SetupMethod.MANUAL)).isEqualTo("manual");
        assertThat(converter.convertToDatabaseColumn(SetupMethod.SCAN_BALANCE)).isEqualTo("scan_balance");
        assertThat(converter.convertToDatabaseColumn(SetupMethod.IMPORT_STATEMENT)).isEqualTo("import_statement");
        assertThat(converter.convertToEntityAttribute("manual")).isEqualTo(SetupMethod.MANUAL);
        assertThatThrownBy(() -> converter.convertToEntityAttribute("invalid"))
            .isInstanceOf(IllegalArgumentException.class);

        UUID id = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        BankAccountResponse response = new BankAccountResponse(
            id,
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

        JsonMapper mapper = JsonMapper.builder().build();
        String json = mapper.writeValueAsString(response);
        assertThat(json).contains("\"setupMethod\":\"manual\"");
        assertThat(json).contains("\"isDefault\":true");
        assertThat(json).contains("\"isArchived\":false");
        assertThat(json).contains("\"initialBalance\":15000000.00");
    }

    private static void setField(Object target, String fieldName, Object value) {
        try {
            Field field = target.getClass().getDeclaredField(fieldName);
            field.setAccessible(true);
            field.set(target, value);
        } catch (ReflectiveOperationException ex) {
            throw new RuntimeException(ex);
        }
    }
}
