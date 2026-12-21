package com.jooyoung.finance.bankaccount;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BankAccountRepository extends JpaRepository<BankAccount, UUID> {

    List<BankAccount> findByUser_IdAndArchivedFalseOrderByDefaultAccountDescCreatedAtAsc(UUID userId);

    Optional<BankAccount> findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId);

    Optional<BankAccount> findByUser_IdAndDefaultAccountTrueAndArchivedFalse(UUID userId);
}
