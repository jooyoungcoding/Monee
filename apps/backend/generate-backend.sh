#!/usr/bin/env bash
set -euo pipefail

# Run from apps/backend, or pass the backend directory as the first argument.
cd "${1:-.}"
base=src/main/java/com/jooyoung/finance
if [[ ! -f pom.xml || ! -f "$base/FinanceApplication.java" ]]; then
  echo 'Run from apps/backend (with pom.xml and com.jooyoung.finance.FinanceApplication). ' >&2
  exit 1
fi

create() {
  local module=$1 name=$2 kind=${3:-class} dir pkg file
  dir="$base/$module"
  pkg="com.jooyoung.finance.${module//\//.}"
  file="$dir/$name.java"
  mkdir -p "$dir"
  if [[ -e "$file" || -L "$file" ]]; then
    printf 'SKIP    %s\n' "$file"
    return
  fi
  (
    set -o noclobber
    {
      printf 'package %s;\n\n' "$pkg"
      case "$kind" in
        controller) printf 'import org.springframework.web.bind.annotation.RestController;\n\n@RestController\npublic class %s {\n}\n' "$name" ;;
        service) printf 'import org.springframework.stereotype.Service;\n\n@Service\npublic class %s {\n}\n' "$name" ;;
        repository) printf '// TODO: Extend JpaRepository once the entity and ID are defined.\npublic interface %s {\n}\n' "$name" ;;
        entity) printf '// TODO: Define fields, ID, JPA mappings and Flyway migration.\npublic class %s {\n}\n' "$name" ;;
        *) printf 'public class %s {\n}\n' "$name" ;;
      esac
    } > "$file"
  )
  printf 'CREATED %s\n' "$file"
}

# Auth: authentication and token lifecycle.
create auth AuthController controller
create auth AuthService service
create auth JwtService service
create auth JwtAuthenticationFilter
create auth RefreshToken entity
create auth RefreshTokenRepository repository
for name in LoginRequest RegisterRequest AuthResponse RefreshTokenRequest; do
  create auth/dto "$name"
done

# Business modules that will own persisted data.
for spec in 'user User' 'bankaccount BankAccount' 'transaction Transaction' 'category Category' 'budget Budget' 'notification Notification'; do
  read -r module name <<< "$spec"
  create "$module" "${name}Controller" controller
  create "$module" "${name}Service" service
  create "$module" "${name}Repository" repository
  create "$module" "$name" entity
  mkdir -p "$base/$module/dto"
done

# MCC: internal classification; no public controller until needed.
create mcc MccService service
create mcc MccMapping entity
create mcc MccMappingRepository repository

# Analytics: reads other modules; no separate table by default.
create analytics AnalyticsController controller
create analytics AnalyticsService service
mkdir -p "$base/analytics/dto"

# External integrations and security config are deliberately not generated.
# Keep existing SecurityConfig; implement integrations when provider is selected.
printf '\nDone. Existing files were preserved. Run mvn clean compile to check.\n'
