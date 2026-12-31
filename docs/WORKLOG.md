# AcroNote — dziennik implementacji

Ten plik jest operacyjnym punktem wejścia dla kolejnych agentów. Przed zmianami należy przeczytać `AGENTS.md`, `README.md`, `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/PROGRESS.md`, `docs/TEST_PLAN.md` oraz ten dokument. Po sesji należy dopisać decyzje, testy, problemy i dokładny stan pracy.

## Cel produktu i bieżący zakres

AcroNote jest lokalnym, polskojęzycznym dziennikiem zawodnika trenującego akrobatykę na trampolinie. Bieżąca wersja obejmuje pełny interfejs zawodnika, profil trenera tylko do odczytu i panel administratora.

Najważniejsze zasady:

- historia jest zapisywana jako samodzielne migawki i nie zmienia się po edycji katalogu;
- statystyki wynikają z migawek, nie z bieżących szablonów;
- „Siatka”, „Materac” i „Gąbki” to miejsca lądowania, a miejsce może różnić się dla każdego elementu układu;
- każda operacja użytkownika ma kontrolę właściciela w API;
- trener ma tylko odczyt połączonego zawodnika, a dostęp zależy od aktywnej relacji sprawdzanej przy każdym żądaniu;
- administrator nie widzi haseł, skrótów haseł ani tokenów sesji;
- `data/acronote.db` nie służy do testów.

## Reguły kodu elementu

- Kod kończy się pozycją: `o` — kuczna, `<` — łamana, `/` — prosta.
- Początek to liczba ćwiartek salta od 1 do 12: `4` = jedno, `8` = dwa, `12` = trzy. Liczba niepodzielna przez 4 opisuje inne przejście niż z nóg na nogi.
- Dalej występuje dokładnie `max(1, floor(liczba ćwiartek / 4))` cyfr śrub. Cyfra liczy półobroty: `1` = 0,5 śruby, `2` = 1 śruba.
- `800/` to dwa salta bez śrub, `801<` ma pół śruby w drugim salcie, `831o` ma 1,5 w pierwszym i 0,5 w drugim.
- Suma parzystej liczby półobrotów oznacza kierunek „tył”, nieparzystej — „przód”.
- Parser w `packages/shared/src/element-code.ts` jest źródłem prawdy backendu. Frontendowa funkcja w `packages/web/src/elementCode.ts` odpowiada temu samemu kontraktowi i ma testy zgodności.

## Iteracja 2026-09-25 — profil zawodnika i administrator

Ukończono naprawy elementów/układów, dodawanie elementu z wejścia, dialog zapisu przy cofaniu, filtry i ściągawkę kodów, migawki, wykresy, konto demo oraz panel administratora. Szczegółowy stan zachowują commity:

- `d43d0c9` — dziennik i instrukcje dla kolejnych agentów;
- `372bdc5` — parser, migracje, administracja API, seeder i testy;
- `76b4a61` — przepływy zawodnika, filtry, wykresy i panel admina;
- `76b6edc` — podgląd i usuwanie treningów z panelu admina;
- `8127211` — dokumentacja zweryfikowanej wersji zawodnika.

## Iteracja 2026-09-26 — lądowania i profil trenera

### Decyzje domenowe

- Techniczne `execution_types`, `execution_type_id` i `execution_type_name` pozostają w schemacie, aby nie ryzykować migracji danych. W interfejsie i dokumentacji zawsze oznaczają miejsca lądowania.
- Domyślne miejsce wejścia inicjuje nową czynność; miejsce czynności inicjuje elementy migawki. Każdy element układu zachowuje jednak własną skopiowaną wartość.
- Statystyki lądowań rozwijają zapisane migawki układów. Dzięki temu `41o` na siatkę i `800o` na materac są liczone osobno, również przy powtórzeniach i filtrze kodu.
- Wszyscy trenerzy są równorzędni. Starsza kolumna `is_primary` nie jest używana przez logikę ani interfejs.
- Utworzenie zaproszenia jest zgodą jego twórcy; odbiorca widzi nadawcę i akceptuje. Jeśli odbiorcą jest zawodnik, musi dodatkowo zaznaczyć wyraźną zgodę na udostępnienie pełnej historii.
- Dostęp trenera wykorzystuje osobne endpointy GET i wspólne mapowania treningów/statystyk. Nie ma endpointów zapisu w przestrzeni trenera.
- Relacja jest sprawdzana na każde żądanie. Odłączenie lub wyłączenie profilu natychmiast odbiera dostęp.
- Wyłączenie profilu trenera nie usuwa relacji; po ponownej aktywacji dostęp wraca bez nowego zaproszenia.

### Zaimplementowane

- migracja v3 zaproszeń (`accepted_by_id`, `cancelled_at`, `created_at`) bez utraty danych;
- limit rejestracji skrócony z godziny do 5 minut i polski komunikat 429;
- tworzenie, listowanie, podgląd, anulowanie i akceptacja zaproszeń z kodem/linkiem/QR;
- link i QR używają pełnego adresu bieżącej aplikacji, a nie ścieżki względnej;
- aktywacja profilu trenera i przełącznik profili bez ponownego logowania;
- lista zawodników i pełny podgląd tylko do odczytu: historia, szczegół treningu, elementy/historia, układy i statystyki;
- przycisk „Odśwież” pobierający także trening zapisany w toku;
- zarządzanie trenerami zawodnika i zakończenie połączenia przez obie strony;
- „Zapisz i kontynuuj” aktualizuje zapisany trening zamiast tworzyć kolejne rekordy;
- nazewnictwo miejsc lądowania oraz rozkład ogólny i dla wybranego kodu w statystykach.
- profil demonstracyjny `trener_demo`, połączony z zawodnikiem `demo`;
- lokalny tryb jasny/ciemny, domyślnie zgodny z ustawieniem systemu i zapamiętywany w przeglądarce;
- możliwość wyłączenia i ponownego włączenia profilu trenera bez usuwania zapisanych połączeń;
- instrukcja krótkiego testu na telefonie w tej samej zaufanej sieci Wi-Fi.
- wspólne filtry elementów także w selektorach wejścia i układu;
- edycja szablonu układu bezpośrednio z treningu, z zachowaniem dawnych migawek;
- korekta zakresu wykonanego układu tylko dla zgodnej wersji szablonu oraz zrozumiałe ostrzeżenie po jego zmianie/usunięciu;
- czytelniejsze numerowanie i podsumowania wielu wejść;
- trening demonstracyjny z pięcioma zróżnicowanymi wejściami;
- normalizacja znaków Unicode w nazwach kont: polskie litery, NFC i typowe spacje z klawiatur mobilnych.
- nagłówek wejścia pokazuje sumaryczną liczbę wykonanych elementów zamiast liczby technicznych czynności; wartość nie jest powtarzana po prawej stronie.

Commity funkcjonalne:

- `90ba3ab` — bezpieczne API profilu trenera, migracja v3, lądowania w statystykach i testy;
- `7634413` — profil trenera w UI, zaproszenia, zgoda, wspólne statystyki i poprawka „Zapisz i kontynuuj”.

Końcowe zmiany tej iteracji obejmują bezwzględny adres linku/QR, test jego kontraktu, pełną aktualizację dokumentacji oraz wyniki migracji i ręcznej kontroli UI.

## Iteracja 2026-10-05 — długie treningi

- Kolejność kart w edytorze jest odwrócona wyłącznie prezentacyjnie: ostatnie wejście znajduje się na górze, ale zapis i prawdziwe numery wejść zachowują kolejność domenową.
- Przycisk „Dodaj wejście” znajduje się nad listą, a nowe wejście natychmiast pojawia się jako pierwsza karta.
- Domyślny zakres to 5 ostatnich wejść. Sterowanie pozwala pokazywać starsze partiami po 5, wszystkie, zwijać po 5 albo wrócić do 5 ostatnich.
- Nad listą widoczny jest zwięzły licznik, np. `5 z 20`, oraz informacja, że najnowsze są na górze.
- Test przeglądarkowy wykonano na izolowanym treningu z 20 wejściami i 100 elementami przy 390×844 oraz 1280×900.

## Migracja danych i kopie

- Nie modyfikowano `data/acronote.db` podczas testów.
- Spójna kopia sprzed migracji trenerskiej: `data/backups/acronote-before-coach-20260925.db`.
- Kopię przeniesiono do `data/coach-migration-check.db` i otwarto dwukrotnie przez aktualną warstwę bazy.
- Po migracji istnieją wersje 1–3, zaproszenia mają wszystkie nowe kolumny, a liczby 3 kont / 8 treningów / 34 elementów pozostały bez zmian.
- Ponowne otwarcie nie dodało migracji ani rekordów; `PRAGMA integrity_check` zwróciło `ok`.
- Po tej weryfikacji otwarto właściwą `data/acronote.db` aktualną warstwą bazy. Migracja v3 została zastosowana; pozostały 3 konta / 8 treningów / 34 elementy, a `integrity_check` nadal zwraca `ok`.
- Przed dodaniem konta demo trenera wykonano spójną kopię `data/backups/acronote-before-demo-coach-20260926.db`. Seeder dodał wyłącznie `trener_demo` i relację z `demo`: baza ma teraz 4 konta / 8 treningów / 34 elementy, a `integrity_check` zwraca `ok`.
- Pliki testowych baz są ignorowane przez Git.
- Przed uzupełnieniem treningu demo wykonano spójną kopię `data/backups/acronote-before-multi-entry-demo-20260926.db`. Seeder dodał jeden trening; baza ma 4 konta / 9 treningów / 34 elementy, konto `demo` ma trening z 5 wejściami, a `integrity_check` zwraca `ok`.

## Weryfikacja 2026-10-05

- `npm test`: 63/63 (API: 6 plików / 39, web: 5 plików / 24).
- `npm run typecheck`: PASS.
- `npm run build`: PASS.
- `npm audit --audit-level=moderate`: 0 podatności.
- `git diff --check`: PASS; ostrzeżenia LF/CRLF są informacyjne.
- Ręczny test Chromium na izolowanej bazie: statystyki lądowań, filtr `800o` = Materac 100%, aktywacja/przełączenie profilu, zaproszenie zawodnik→trener, kod/link/QR, pełny odczyt zawodnika i brak przycisków edycji.
- Drugi kierunek trener→zawodnik: podgląd nadawcy, wymagane zaznaczenie świadomej zgody i udane połączenie.
- Po dopisaniu nowego wejścia przez zawodnika otwarty widok trenera po „Odśwież” zmienił sumę z 30 na 31 bez wylogowania ani zamykania treningu.
- Próba zapisu treningu zawodnika z sesji trenera zwróciła 404; po zakończeniu relacji ponowny odczyt zwrócił 403.
- Responsywność profilu trenera i statystyk sprawdzona przy 390×844; przełącznik profili, zakładki i dolna nawigacja pozostają dostępne.
- Tryb jasny i ciemny sprawdzono na szerokim widoku, a ciemny także przy 390×844; zielony pozostaje głównym kolorem interfejsu, a wybór przetrwał przeładowanie strony.
- Na izolowanej bazie `trener_demo` widzi połączonego zawodnika `demo`; dezaktywacja zwróciła 403 dla jego historii, reaktywacja przywróciła 200 i zachowane połączenie.
- Rejestracja, logowanie oraz panel administratora akceptują nazwy ze spacją, np. `Maria Kowalska`; nadmiarowe spacje są normalizowane, a Enter i tabulatory odrzucane.
- Karty układów na telefonie pokazują elementy w trzykolumnowej siatce bez poszerzania strony. Lista i edytor zostały sprawdzone przy 390×844, wraz z widoczną dolną nawigacją.
- Edytor treningu z pięcioma wejściami, oba selektory elementów, edycję szablonu i korektę zakresu sprawdzono przy 390×844. Po zapisaniu nowej wersji szablonu dawna czynność pokazała blokadę przebudowy, zachowując pełną migawkę.
- Rejestracja i logowanie `Łukasz Żółć` przeszły z polskimi znakami, spacją nierozdzielającą z telefonu i wejściem w postaci Unicode NFD; zapisano postać NFC ze zwykłą spacją.
- Nagłówki pięciu wejść sprawdzono w przeglądarce: pokazują odpowiednio `5 elementów`, `8 elementów`, `3 elementy`, `10 elementów` i `3 elementy`, bez powielania wartości po prawej stronie.

## Konta startowe

- `demo` / `AcroNote-demo-2026`
- `trener_demo` / `AcroNote-trener-2026` — połączony z zawodnikiem `demo`
- `admin` / `AcroNote-admin-2026`

Hasła są jawne wyłącznie dlatego, że są to lokalne konta startowe. Hasło `admin` należy zmienić przed udostępnieniem aplikacji.

## Pozostały zakres i ograniczenia

- Odłożone zgodnie z wymaganiami: pomoc trenera w odzyskiwaniu konta, komentarze, cele treningowe i grupy klubowe.
- Link/QR działa na urządzeniach, które mogą otworzyć adres aplikacji. Domyślne `127.0.0.1` jest osiągalne tylko na tym samym komputerze; udostępnienie w sieci wymaga jawnej konfiguracji `HOST`, adresu sieciowego i późniejszego utwardzenia bezpieczeństwa.
- Tryb dostępu z telefonu używa zwykłego HTTP. Jest przeznaczony wyłącznie do krótkich testów w zaufanej, prywatnej sieci; nie należy wystawiać portu w Internecie ani używać publicznego Wi-Fi.
- Nie ma automatycznego E2E w wielu silnikach przeglądarek; krytyczne ścieżki mają testy integracyjne i zostały dodatkowo wykonane ręcznie w Chromium.
- Przed każdym kolejnym wydaniem trzeba powtórzyć komplet kontroli z `AGENTS.md`.

## Iteracja 2026-10-08 — przeniesienie i uruchamianie jednym plikiem

- Projekt przeniesiono do `C:\Users\leemi\Documents\Projects\Visual Studio\AcroNote` i podłączono zdalne repozytorium `https://github.com/HubertBorzymek/AcroNote.git`. Skopiowano najnowszą bazę (`acronote.db` z plikami WAL/SHM) ze starej lokalizacji.
- `start.bat` sam sprawdza Node.js, instaluje zależności (`npm ci`) przy pierwszym uruchomieniu lub po zmianie `package-lock.json`, buduje aplikację, wykrywa działającą instancję i otwiera przeglądarkę dopiero, gdy serwer odpowiada.
- `npm start` wczytuje opcjonalny plik `.env` (`--env-file-if-exists`).
- `npm test`, `npm run typecheck` i `npm run dev` najpierw budują `@acronote/shared`, więc działają na świeżym klonie.
- Zależności `packages/web` przypięto do zakresów zamiast `latest`; `npm audit fix` usunął 3 podatności narzędzi deweloperskich.

Naprawione błędy:

- Układu zawierającego usunięty element (opcja „zachowaj w układach”) nie dało się ponownie zapisać — klient wysyłał `elementId: "null"` bez kodu. Odłączone pozycje są teraz zapisywane jako migawka kodu i nazwy.
- Ponowne dodanie kodu usuniętego elementu kończyło się błędem 409; teraz przywraca dawny rekord. Analogicznie dla miejsc lądowania, które wcześniej zwracały surowy komunikat SQLite.
- Zmiana kodu elementu lub nazwy miejsca lądowania na zajętą zwracała surowy błąd SQLite; teraz zwraca czytelny 409.
- API przyjmowało nieistniejące daty treningu (np. `2026-02-30`).

Weryfikacja: `npm test` 69/69 (API 7 plików / 44, web 5 plików / 25), `npm run typecheck`, `npm run build`, `npm audit --audit-level=moderate` (0 podatności), uruchomienie `start.bat` na przeniesionej bazie.

## Iteracja 2026-10-08 — samodzielna paczka Windows (v0.2.0)

- `npm run package:win` (`scripts/package-release.mjs`) buduje `release/AcroNote-<wersja>-win-x64.zip`: kod API i frontendu, produkcyjne zależności przypięte do `package-lock.json`, `node.exe` w tej samej wersji co Node budujący paczkę (suma SHA-256 sprawdzana z nodejs.org) oraz test dymny ładujący `better-sqlite3`.
- W paczce `AcroNote.bat` używa wbudowanego Node.js, zapisuje dane w `%LOCALAPPDATA%\AcroNote` (aktualizacja nie usuwa danych; `DATABASE_PATH` w `.env` lub w środowisku ma pierwszeństwo) i ogranicza logi do ostrzeżeń.
- Pusta baza dostaje przy starcie serwera konta `demo` i `trener_demo` (połączone); konto `admin` tworzy wyłącznie jawne `npm run seed`, bo jego hasło jest publiczne. Wyłączenie: `ACRONOTE_DEMO=0`.
- `.github/workflows/release.yml`: po wypchnięciu tagu `v*` uruchamia testy i typecheck na `windows-latest`, buduje paczkę i publikuje GitHub Release przez `gh`.
- Wbudowany w Windows `tar.exe` ulegał awarii przy tworzeniu ZIP; paczkę pakuje `System.IO.Compression.ZipFile`.

Weryfikacja: `npm test` 70/70 (API 45, web 25), `npm run typecheck`, lokalna paczka 44 MB rozpakowana do pustego folderu ze spacją w ścieżce. `AcroNote.bat` uruchomił serwer na nowej bazie, logowanie `demo` i `trener_demo` działa, trener widzi zawodnika `demo`, `admin` nie istnieje.

## Iteracja 2026-10-09 — wersja online (Fly.io), zgłoszenia błędów (v0.3.0)

- Przepływ `dev → PR → main → automatyczne wdrożenie`: `ci.yml` (testy, typecheck, build, audit, budowa i test dymny obrazu Docker) dla PR i `dev`; `deploy.yml` wdraża `main` na Fly.io, a bez sekretu `FLY_API_TOKEN` pomija wdrożenie. Instrukcja: `docs/DEPLOY.md`.
- `ACRONOTE_ENV=production`: brak kont demo, ciasteczko `Secure`, `TRUST_PROXY` z jawną funkcją zaufania (numeryczny `trustProxy` Fastify 5 był ignorowany), kopia bazy `VACUUM INTO` przed pierwszym startem nowej wersji i co dobę (14 ostatnich).
- Panel administratora działa tylko na `ADMIN_PORT` w prywatnej sieci Fly (`fly proxy 3002`). Port publiczny nie rejestruje tras `/api/admin` i zwraca `isAdmin: false`. Konta admina: `admin-cli.js create-admin|reset-password|list-admins` z losowym hasłem. Debug frontendu na danych serwera: `npm run dev:prod-admin`.
- Zgłoszenia błędów: tabela `bug_reports` (migracja v4), dialog z profilu i ekranów błędu, diagnostyka klienta (wersja, przeglądarka, ostatnie ekrany, zapytania i błędy, bez treści żądań, query stringów i tokenów zaproszeń) oraz opcjonalna migawka danych konta. Zakładka *Zgłoszenia* w panelu admina (podgląd, JSON, rozwiązanie, usunięcie) i `npm run import-report` odtwarzające konto lokalnie.
- Dodano `ErrorBoundary`; wcześniej błąd renderowania zostawiał pustą stronę.

Naprawione błędy:

- Rejestracja przyjmowała w formularzu hasło 8–9 znaków, które serwer odrzucał niejasnym komunikatem; teraz obie strony wymagają 10 znaków i podają czytelny powód.
- Wersja w profilu była na sztywno ustawiona na `0.1.0`.
- Błąd sieci pokazywał angielskie „Failed to fetch”.
- Błędy 500 nie były logowane przez własny `setErrorHandler`.
- Zależności frontendu przeniesiono do `devDependencies`, więc obraz produkcyjny nie zawiera Vite ani Reacta w `node_modules`.

Weryfikacja: `npm test` 81/81 (API 52, web 29), typecheck, build, audit 0. Ręcznie (Chromium, izolowana baza): wysłanie zgłoszenia z migawką, lista w profilu, podgląd w panelu admina, pobranie JSON i import do osobnej bazy (30 elementów / 2 układy / 7 treningów), dialog przy 375×812. Tryb produkcyjny lokalnie: `/api/admin` na porcie publicznym 404, na porcie admina 200, ciasteczko `Secure`, kopia bazy przed startem. Obraz Docker budowany i testowany w CI, bo lokalnie Dockera nie ma.

## Iteracja 2026-10-15 — hasła, reset przez administratora, wejście na konto (v0.4.0)

- Hasło: minimum 8 znaków, bez reguł składu, jednakowo w formularzach i w API. Czytelny komunikat zamiast „Hasło jest nieprawidłowe”.
- Nazwy kont: migracja v5 dodaje `username_key` (NFC + małe litery) z unikalnym indeksem i triggerami. Dotąd SQLite `NOCASE` pozwalało założyć „Łukasz” obok „łukasz”. Logowanie nie rozróżnia wielkości liter, także polskich. Spacje w imieniu i nazwisku działają jak wcześniej.
- Reset hasła bez znajomości haseł przez administratora (zgodnie z AGENTS.md): administrator generuje jednorazowy kod (72 h, przechowywany jako skrót). Logowanie kodem otwiera sesję, która może wyłącznie ustawić nowe hasło (`PUT /api/auth/password/new`; pozostałe trasy zwracają 403 `PASSWORD_CHANGE_REQUIRED`). Usunięto endpoint, w którym admin ustawiał hasło użytkownika; konto zakładane przez admina dostaje kod zamiast hasła.
- „Zapomniałeś hasła?”: `POST /api/auth/password-reset-requests` z identyczną odpowiedzią niezależnie od istnienia konta, limitem 3 prośby na godzinę z IP i 1 na dobę na konto. Zakładka *Hasła* w panelu admina z licznikiem.
- „Otwórz konto”: administrator (tylko na porcie admina) wchodzi na konto użytkownika w zwykłym interfejsie; sesja 2 h z `impersonator_id`, pasek z powrotem, sesja admina przywracana z ciasteczka `acronote_admin_return`.
- UI: na liście treningów został jeden przycisk dodawania („Dodaj trening”), zamiast trzech przy pustej liście.

Weryfikacja: `npm test` 90/90 (API 61, web 29), typecheck, build. Migracja v5 na kopii `data/acronote.db` (VACUUM INTO): 4 konta, 10 treningów, 35 elementów, `integrity_check` ok, indeks unikalności utworzony. Ręcznie w Chromium na izolowanej bazie: prośba o reset, licznik i flaga w panelu, wygenerowanie kodu, logowanie kodem (małe litery ze spacją, inna wielkość nazwy), ustawienie nowego hasła, wejście na konto z paskiem i powrót do panelu.

## Iteracja 2026-11-06 — przygotowanie wdrożenia na Fly.io

- Dodano `Dockerfile`, `.dockerignore` i `fly.toml`: region `fra` (Fly nie ma regionu w Polsce), `shared-cpu-1x` 256 MB, wolumen `acronote_data` z bazą w `/data/acronote.db`, `auto_stop_machines = "stop"` i `min_machines_running = 0`. SQLite wymaga dokładnie jednej maszyny, dlatego wdrożenie idzie przez `fly deploy --ha=false`.
- `ACRONOTE_BEHIND_PROXY=1` włącza `trustProxy`, dzięki czemu `request.protocol` to `https` (cookie `Secure`, link i QR zaproszenia). Domyślnie wyłączone, więc uruchomienie lokalne po HTTP działa jak dotąd.
- Limity żądań za proxy liczone są po `Fly-Client-IP`. Bez tego wszyscy użytkownicy dzieliliby jeden limit logowań, a lewy wpis `X-Forwarded-For` pozwalałby go obejść.
- Na produkcji `ACRONOTE_DEMO=0`. Administratora nadaje `apps/api/dist/make-admin.js <nazwa>` istniejącemu kontu, więc nie powstaje konto ze znanym hasłem.
- Serwer zamyka się czysto po `SIGINT`/`SIGTERM`, co ma znaczenie przy automatycznym zatrzymywaniu maszyny.
- `npm audit fix` (bez `--force`) podniósł m.in. `fastify` do 5.12.8, `@fastify/static` do 10.1.10 i `vite` do 8.3.6.

Weryfikacja: `npm test` 74/74 (API 49, web 25), `npm run typecheck`, `npm run build`, `npm audit --audit-level=moderate` (0 podatności). Kroki z `Dockerfile` odtworzono ręcznie w pustym katalogu na Windowsie i uruchomiono wynik ze zmiennymi z `fly.toml` na tymczasowej bazie: frontend, głębokie linki SPA, brak kont demo, cookie `Secure`/`HttpOnly`/`Strict`, link `https`, `make-admin`, zachowanie sesji po restarcie. Zużycie pamięci 77 MB, start około 0,6 s.

Niezweryfikowane (brak Dockera i konta Fly): faktyczny build obrazu na Linuksie, działanie na Fly, obsługa sygnałów na Linuksie oraz to, czy Fly nadpisuje wysłany przez klienta nagłówek `Fly-Client-IP`.

Wynik wdrożenia 2026-11-06: apka działa pod `https://acronote.fly.dev` (uruchomiona z panelu Fly z GitHuba, nie przez `fly deploy`). Kreator utworzył sam wolumen `acronote_data` 1 GB w `fra` i jedną maszynę. Logowanie `demo` zwraca błąd, a konto i wpisany trening przetrwały zatrzymanie i wznowienie maszyny. Build obrazu i działanie na Fly są więc potwierdzone; nadpisywanie `Fly-Client-IP` nadal nie zostało sprawdzone. Nie skalować do 2 maszyn: każda miałaby własny plik SQLite.

## Stan gałęzi 2026-11-11 — przed scaleniem

- Produkcja działa z `main` (772b3e7, wdrożenie opisane wyżej).
- Gałąź `dev` (06fc813, iteracje 2026-10-09 i 2026-10-15, v0.3.0–v0.4.0) **nie jest scalona z `main`**. Odchodzi od v0.2.0 i zawiera własne, pełniejsze wdrożenie na Fly: panel admina tylko na prywatnym porcie (`fly proxy 3002`), `admin-cli.js`, kopie bazy, workflowy CI i automatycznego wdrożenia, `PORT=3001`. Ma też nowe funkcje: zgłoszenia błędów, kody resetu hasła, prośby „Zapomniałeś hasła?”, wejście admina na konto, migracje v4–v5.
- Scalenie `dev` z `main` daje konflikty w: `.dockerignore`, `Dockerfile`, `fly.toml`, `apps/api/src/app.ts`, `apps/api/src/server.ts`, `docs/PROGRESS.md`, `docs/WORKLOG.md`, `package-lock.json`.
- Decyzje przy scalaniu:
  - Który model admina zostaje. Na `main` admin działa w publicznej aplikacji, a na produkcji ma go już konto `Hubert Borzymek`. Na `dev` publiczny port nie ma tras admina.
  - Kto wdraża: integracja Fly z GitHubem (aplikację utworzono z panelu Fly) czy `deploy.yml` z `dev`, ale nie oba naraz.
  - Limit żądań: `dev` ufa jednemu przeskokowi proxy. Według dokumentacji Fly ostatni wpis `X-Forwarded-For` to adres aplikacji, więc wszyscy klienci prawdopodobnie dzieliliby jeden limit. `main` liczy go po `Fly-Client-IP` i ma na to testy.
  - Wolumen, ścieżka bazy i region są takie same na obu gałęziach. Migracje v4–v5 trzeba sprawdzić na kopii bazy produkcyjnej.
- Gałąź `flyio-new-files` (utworzona przez Fly) zmienia tylko formatowanie `fly.toml`. Należy ją scalić albo usunąć dopiero po wyborze ostatecznego `fly.toml`.

### Rozstrzygnięcie (2026-11-11, z użytkownikiem)

- Scalamy `main` do `dev` (na `dev`, produkcja nietknięta). Scalenie jest w toku (`git merge --no-commit`), commit robi użytkownik.
- Model admina: **publiczny panel w zwykłej aplikacji**, bo właściciel pomaga ludziom z telefonu. W zamian wymagana weryfikacja dwuetapowa (TOTP). Prywatny port 3002 i `fly proxy` usunięte.
- Wejście administratora na cudze konto, kody resetu przekazywane SMS-em i zakładanie kont przez admina usunięte na prośbę użytkownika.
- Wdrażanie: docelowo `deploy.yml` (testy przed wdrożeniem, PR do `main`). Przełączenie (odłączenie integracji Fly, `FLY_API_TOKEN`, reguła gałęzi) robimy **na końcu**, po wszystkich zmianach.
- Limit żądań: wersja z `main` (`Fly-Client-IP`).
- Kopie: na serwerze przy każdym wdrożeniu (z `dev`), na komputer właściciela co tydzień (jeden nadpisywany plik) i na żądanie.

## Iteracja 2026-11-11 — scalenie, admin z 2FA, reset z zatwierdzeniem, czas, ocena

Konta i administracja:
- `buildApp` nie ma już `adminRoutes`; `server.ts` nie uruchamia drugiego serwera. Limit żądań za proxy po `Fly-Client-IP` (włączany przez `TRUST_PROXY>0`), testy z `main` przeniesione.
- Weryfikacja dwuetapowa (`totp.ts`, RFC 6238 bez zewnętrznej biblioteki): po haśle sesja `mfa_pending` (10 min) pozwala tylko na `/api/auth/me`, `/logout`, `/2fa/verify`; 5 błędnych kodów usuwa sesję; `totp_last_step` blokuje ponowne użycie kodu. `authenticateAdmin` zwraca 403 `MFA_SETUP_REQUIRED`, dopóki admin nie ustawi 2FA (potwierdzenie hasłem, QR, kod, 10 kodów zapasowych jako SHA-256). Odebranie roli admina czyści 2FA.
- Reset hasła (`password_resets`): prośba z 4-cyfrowym numerem i tokenem w ciasteczku `acronote_reset` (`HttpOnly`, ścieżka `/api/auth/password-reset`); admin zatwierdza; tylko to urządzenie ustawia hasło; jedna aktywna prośba na konto (`repeat_count` pokazuje kolejne próby), 72 h na zatwierdzenie, 24 h na użycie, unieważnienie wszystkich sesji. Reset konta z 2FA nadal wymaga kodu. Odpowiedź dla nieistniejącego konta jest jawna (404), bo rejestracja i tak zdradza zajęte nazwy.
- `admin-cli`: `list-admins`, `grant-admin`, `create-admin` (tylko nowa nazwa), `reset-admin-password` (tylko admin), `disable-2fa`. `make-admin.ts` z `main` zastąpiony przez `grant-admin`.
- Migracja v5 uproszczona do `username_key` (kolumny kodów resetu i impersonacji nigdy nie trafiły na produkcję). Migracja v6 (w transakcji): `activities.time_ms`, `activity_elements.time_ms`, `trainings.rating/comment`, `users.totp_*`, `sessions.mfa_pending/mfa_attempts`; nowe tabele `password_resets`, `admin_recovery_codes`.

Treningi i statystyki:
- Czas w ms tylko przy `repetitions=1` (API zwraca 400 dla ×N). UI: „Dodaj czas” → przy ×N pytanie o rozdzielenie na N pozycji ×1; „Kolejne wykonanie na czas” przechodzi do następnej pustej pozycji albo dodaje nową. Czas całego układu/fragmentu i osobno czasy elementów układu.
- `time-stats.ts` liczy z migawek: rekord (dłuższy = lepszy), średnia, ostatni, trend (średnia z 30 dni minus wcześniejsza), seria na trening (najlepszy/najsłabszy/średnia). Klucz: kod elementu albo nazwa układu + zakres. Czasy elementów w układach liczą się do statystyk elementu. `newRecords` w odpowiedzi zapisu porównuje tylko z wcześniejszymi treningami.
- Ocena 1–10 i komentarz: `getTraining`/`saveTraining` z `includePrivate` tylko na trasach zawodnika; trener, admin i migawka zgłoszenia ich nie dostają; zapis bez pól zachowuje wartości.
- Edytor: zwijane wejścia (klucz `clientKey` po stronie klienta, przy otwarciu rozwinięte tylko najnowsze, nowe wejście zwija poprzednie), lądowanie jako mały `select` w nagłówku, „Usuń wejście” na dole karty. Lista treningów: bez karty „Dzisiaj”, jeden przycisk „Nowy” (na telefonie przypięty w prawym dolnym rogu), ocena „8/10” na karcie.
- Zgłoszony błąd z iPhone'a: niebieska strzałka na środku ekranu to `content:'↗'` w `.hero-card:after`. iOS rysuje znaki z wariantem emoji jako kolorowy kafelek i ignoruje kolor oraz przezroczystość. Wszystkie ozdobne znaki (↗, ☀ i pokrewne) zamieniono na ikony SVG; `symbols.test.ts` blokuje znaki z właściwością Unicode `Emoji` w `.tsx` i `.css`.

Kopie: `backup-cli.js` (VACUUM INTO + `integrity_check`), `scripts/backup-prod.ps1` (budzi maszynę, kopia przez `fly ssh`, pobranie `sftp get`, podmiana pliku dopiero po pełnym pobraniu, `kopie.log`), `pobierz-kopie.bat`, `zaplanuj-kopie.bat` (zadanie Windows w niedzielę 19:00, `StartWhenAvailable`).

Weryfikacja: `npm test` 109/109 (API 73, web 36), `npm run typecheck`, `npm run build`, `npm audit --audit-level=moderate` (0). Migracja: baza utworzona kodem z `main` (worktree 772b3e7, `seed`) otwarta nowym kodem — wersje 1–6, `integrity_check` ok, liczby wierszy, migawki treningów i konta bez zmian, ponowne otwarcie bez zmian, logowanie demo i admina działa. Przeglądarka (Chromium, 375×812 i desktop, baza w katalogu tymczasowym): lista bez karty i z jednym „Nowy”, zwijanie wejść, rozdzielenie 40o ×3, czasy 1,234 i 1,3 s, ocena 8/10, statystyki czasu, konfiguracja 2FA z kodami zapasowymi, prośba o reset z innego klienta (curl), zatwierdzenie w panelu, ustawienie hasła z urządzenia z prośbą. Znalezione i naprawione przy tym: okno pozycji nie przełączało się na pole czasu po rozdzieleniu; panel przeskakiwał na „Konta” po zatwierdzeniu ostatniej prośby.

Niezweryfikowane: migracja na kopii prawdziwej bazy produkcyjnej (zrobić przed wdrożeniem: `scripts\pobierz-kopie.bat`, potem `check` na kopii), `backup-prod.ps1` i zadanie tygodniowe na prawdziwym Fly, build obrazu Docker po zmianach (sprawdzi CI), wygląd na prawdziwym iPhonie, to, czy Fly nadpisuje `Fly-Client-IP` wysłany przez klienta.

Do zrobienia na końcu (z użytkownikiem): przełączenie wdrażania według `docs/DEPLOY.md`, usunięcie gałęzi `flyio-new-files`, pierwsze wdrożenie z `dev` przez PR do `main`, ustawienie 2FA na koncie `Hubert Borzymek` przy pierwszym wejściu do panelu.

### Wdrożenie 2026-11-11 — awaria portu i naprawa

- Pierwsze wdrożenie przez `deploy.yml` (5fbdcf1) zakończyło się błędem kontroli zdrowia: strona zwracała 503. Kreator Fly zapisał 6 listopada ustawienia jako **sekrety** (`PORT=8080`, `HOST`, `DATABASE_PATH`, `ACRONOTE_DEMO`, `ACRONOTE_BEHIND_PROXY`), a sekrety mają pierwszeństwo przed `[env]` z `fly.toml`. Aplikacja słuchała na 8080, a Fly kierował ruch na 3001.
- Migracja v6 i kopia przed nią (`/data/backups/acronote-2026-11-11T14-28-12-015Z-0.4.0_5fbdcf1.db`) wykonały się poprawnie. Kopia lokalna: `Dokumenty\AcroNote-kopie\acronote-przed-v6-2026-11-11.db`.
- Naprawa bez zmiany sekretów: `fly.toml` przestawiony na `PORT`/`internal_port` 8080. Do zrobienia później: usunąć zbędne sekrety (`fly secrets unset PORT HOST DATABASE_PATH ACRONOTE_DEMO ACRONOTE_BEHIND_PROXY`) i wtedy można wrócić do 3001.
- Lekcja: przed wdrożeniem porównać `fly secrets list` z `[env]` w `fly.toml`.

## Iteracja 2026-11-11 (2) — skoki bez salta i kody spoza notacji

Prośba użytkownika: dać się dodać „niepoprawny” element (np. `4o`, `40`) po pytaniu Tak/Nie oraz uznać `o`, `<`, `/` za poprawne samodzielne elementy (skoki bez salt i śrub).

- `@acronote/shared`: `parseElementCode` przyjmuje sam znak pozycji (0 ćwiartek, 0 salt, 0 śrub, `direction: null`). Nowe `checkElementCode(value, allowNonStandard)` zwraca `{code, parsed|null}`; kod spoza notacji tylko z potwierdzeniem, przycięty, 1–20 znaków, bez znaków sterujących.
- API `POST/PUT /api/elements`: flaga `allowNonStandardCode`; PUT bez flagi przyjmuje kod spoza notacji tylko wtedy, gdy się nie zmienia (przełączanie ulubionego/ukrycia). Kontrola właściciela przed walidacją kodu. Kolumny wyliczone dla kodu spoza notacji są `NULL` (schemat już na to pozwalał, migracja niepotrzebna).
- Web: `ConfirmDialog` (Tak/Nie zamiast `window.confirm`), `CodeHint` pod polem kodu (opis, ostrzeżenie albo podpowiedź), oznaczenie „kod spoza notacji” na karcie, opcja „Bez salta” w filtrach. To samo w okienku wyboru elementu w edytorze treningu.

Weryfikacja: `npm test` 130/130 (API 87, web 43), `npm run typecheck`, `npm run build`, `npm audit --audit-level=moderate` (0). Przeglądarka (375×812 i desktop, baza w katalogu tymczasowym, konto testowe): `4o` i `40` pokazują ostrzeżenie i pytanie; „Nie” nic nie zapisuje, „Tak, dodaj” zapisuje z pustymi polami; `/` dodaje się bez pytania z opisem „Skok bez salta i śruby · prosta”; filtr „Bez salta” pokazuje tylko `/`; gwiazdka na `4o` działa bez ponownego pytania. Przy tym skrócono etykiety przycisków, bo „Nie, poprawię” łamało się na telefonie.

Poprawka po uwagach użytkownika (ten sam dzień): elementy bez salta mają nazwy zwyczajowe `o` kuczka, `<` rozkroczka, `/` poziomka (`standardElementName` w `elementCode.ts`; pokazywane zamiast „Bez nazwy”, gdy nie ma własnej nazwy, w podpowiedzi pod kodem i w wyszukiwaniu, niezapisywane w bazie). Opcja filtra: „Element bez salta”. `npm test` 131/131 (API 87, web 44), typecheck, build. Przeglądarka 375×812: karty „Kuczka”, „Rozkroczka”, „Poziomka”, wyszukiwanie „rozkrocz” → `<`, podpowiedzi dla pustego pola, `o`, `<`, `/`, `41o`, `4o`.

### Porządki 2026-11-11 wieczorem (zrobione przez użytkownika, sprawdzone)

- Weryfikacja dwuetapowa ustawiona na koncie administratora.
- Sekrety kreatora usunięte (`fly secrets list` puste); port zostaje 8080 w `fly.toml`, bez PR na 3001. `/api/health` → `0.4.0+b31b246`.
- Gałąź `flyio-new-files` usunięta (na `origin` tylko `main` i `dev`).
- `scripts\pobierz-kopie.bat` zadziałał na prawdziwym Fly (`Dokumenty\AcroNote-kopie\acronote-2026-11-11_2015.db`); zadanie tygodniowe „AcroNote - cotygodniowa kopia bazy” zarejestrowane, najbliższe 15.11.2026 19:00.
- Wciąż niezweryfikowane: wygląd na prawdziwym iPhonie, to, czy Fly nadpisuje `Fly-Client-IP` wysłany przez klienta, pierwsze uruchomienie zadania tygodniowego.

## Plan 2026-11-11 — sprzęty: trampolina, DMT, ścieżka (ustalony, niezaczęty)

Wymagania: `REQUIREMENTS.md`, APP-01..APP-11. Notacje sprawdzone w FIG Code of Points 2025–2028 (Trampoline Gymnastics), dodatki G, I, J, K: trampolina i DMT mają ten sam zapis liczbowy (ćwiartki + półśruby na salto + pozycja), ścieżka ma symbole na salto, kropkę dla kierunku i elementy specjalne. Tabela DMT zapisuje salto w tył `4–`, a w przód `40`; na razie DMT działa dokładnie jak trampolina.

Ważne dla obecnego kodu: kierunek w katalogu trampolinowym jest zgadywany z parzystości półśrub (`40o` = tył), co zostaje bez zmian.

Etap 1 — sprzęty, bez ścieżki (do wdrożenia osobno):
- Migracja v7: tabela `apparatus` (`user_id`, `name`, `sort_order`, `catalog` `trampoline|tumbling`, `tracks_time`, `hidden`, `deleted_at`); każdemu użytkownikowi „Trampolina” i „DMT”; `training_entries.apparatus_id` + migawka `apparatus_name`, `apparatus_catalog`, `apparatus_tracks_time`; `routines.apparatus_id`. Wszystkie istniejące wejścia i układy → „Trampolina”.
- Profil: lista sprzętów jak miejsca lądowania (nazwa, katalog, czas, kolejność, ukrywanie).
- Edytor: wybór sprzętu w nagłówku wejścia, dziedziczenie z poprzedniego wejścia, układy filtrowane po sprzęcie, pole czasu tylko dla sprzętu z czasem.
- Statystyki, czasy i lądowania z przełącznikiem sprzętu; widok trenera z tym samym przełącznikiem (tylko odczyt, kontrola relacji bez zmian).
- Migracja sprawdzona na kopii bazy produkcyjnej przed wdrożeniem.

Etap 2 — ścieżka:
- `elements.catalog` (`trampoline|tumbling`) i unikalność `(user_id, catalog, code)`: w SQLite wymaga przebudowy tabeli `elements` (nowa tabela, kopia, zamiana, odtworzenie indeksów i kluczy obcych) w migracji v8, w transakcji, sprawdzonej na kopii produkcji.
- Parser zapisu ścieżkowego w `@acronote/shared` i w web (APP-09), z nazwami zwyczajowymi elementów specjalnych; filtry dla ścieżki.
- Strona *Elementy* z przełącznikiem katalogu; okno wyboru w wejściu pokazuje katalog sprzętu.
- Każdy użytkownik dostaje sprzęt „Ścieżka” (katalog ścieżkowy, bez czasu).

Otwarte na później: zapis DMT `4–o`/`40` z jawnym kierunkiem, ewentualny osobny katalog DMT.

## Iteracja 2026-11-12 — sprzęty, etap 1

Doprecyzowanie użytkownika: lista sprzętów jest dowolna (jak lądowania), a do sprzętu przy dodawaniu przypisuje się jeden z dwóch zapisów elementów. Nowe konto ma domyślnie trampolinę, „tak jak było”.

- Baza (v7, w transakcji): tabela `apparatus` (`name`, `sort_order`, `catalog` `trampoline|tumbling`, `tracks_time`, `hidden`, `deleted_at`, `UNIQUE(user_id,name)`); `training_entries.apparatus_id` + migawka `apparatus_name`; `routines.apparatus_id`. Każdy użytkownik dostaje Trampolinę (z czasem) i DMT (bez czasu); wszystkie istniejące wejścia i układy → Trampolina. `seedExecutionTypes` sieje też sprzęty; `defaultApparatus` zwraca pierwszy widoczny (i sieje, gdy konto nie ma żadnego).
- API: `GET/POST/PUT /api/apparatus` (bez zmiany `catalog`, `tumbling` odrzucany „wkrótce”, nie da się ukryć ostatniego widocznego, przywracanie usuniętej nazwy tylko z tym samym zapisem), `GET /api/coach/athletes/:id/apparatus`. Zapis treningu i układu sprawdza właściciela sprzętu. `apparatusId` w `/api/stats/summary`, `/api/stats/times` i odpowiednikach trenera (cudzy → 404). Klucze czasów zawierają sprzęt, więc rekordy porównują się w obrębie sprzętu. Listy treningów mają `apparatusNames`. Migawka zgłoszenia i `import-report` obsługują sprzęty (stare zgłoszenia → Trampolina).
- Web: `ApparatusSettings` w profilu; edytor (`nextEntryApparatus`, `routinesForApparatus`, chip sprzętu w nagłówku wejścia tylko przy >1 widocznym sprzęcie, czas ukryty dla sprzętu bez czasu, istniejące czasy nadal widoczne); układy (wybór sprzętu, filtr, oznaczenie); statystyki (`statsApparatusChoice`, wybór w `localStorage`, „Wszystkie sprzęty”); karty treningów i widok trenera z nazwami sprzętów.

Weryfikacja: `npm test` 143/143 (API 96, web 47), `npm run typecheck`. Migracja na kopii `Dokumenty\AcroNote-kopie\acronote-2026-11-11_2015.db` (v6 → v7): `integrity_check` ok, `foreign_key_check` pusty, aktywności, elementy układów, wejścia, konta i treningi identyczne jak w oryginale, 8 kont × 2 sprzęty, 48/48 wejść i 4/4 układy na Trampolinie, ponowne otwarcie bez zmian.
Przeglądarka (375×812 i 1280×800, testowa baza v6 w katalogu tymczasowym zmigrowana przy starcie): profil z listą sprzętów i dodaniem „Airtrack” (zapis ścieżkowy wyłączony „wkrótce”); nowy trening: wejście 1 Trampolina, wejście 2 odziedziczyło Trampolinę i zmienione na DMT, wejście 3 odziedziczyło DMT; na DMT brak przycisków czasu, na Trampolinie „Dodaj czas”; karta treningu „· Trampolina, DMT”; statystyki Trampolina 1 / DMT 2 / wszystkie 3 elementy, wybór zapamiętany; układy z oznaczeniem i filtrem sprzętu, nowy układ z filtra DMT dostaje DMT. Poprawione przy tym: ucięta nazwa sprzętu w chipie (szerszy chip, bez powtórzenia w nagłówku), przełącznik sprzętu w statystykach nieodróżnialny od okresu (wypełniony aktywny), nieostylowany `select` w formularzach (`.form-stack select`), przyciski listy sprzętów łamane na telefonie.

Niezweryfikowane: wygląd na prawdziwym iPhonie; zachowanie przy usuniętym (a nie ukrytym) sprzęcie — API nie ma usuwania, więc dziś nie występuje.

## Iteracja 2026-11-23 — ścieżka (etap 2), wdrożenie 0.5.0

Prośba użytkownika: „Apk podziałała już 2 tygodnie i jest ok, działa na iphonie”; wprowadzić etap 2 (rozdzielenie na ścieżkę, DMT i trampolinę), przed zmianami lokalna kopia bazy, wszystkie dotychczasowe elementy na trampolinie, przetestować i wdrożyć na produkcję.

Stan wyjściowy: etap 1 (c67abb4) był tylko na `dev`; produkcja `0.4.0+fe6e4c2` (baza v6). To wdrożenie obejmuje etap 1 i 2 (migracje v7 i v8).

- Kopia przed zmianami: `Dokumenty\AcroNote-kopie\acronote-2026-11-23_2217.db` (`backup-prod.ps1`; 10 kont, 25 treningów).
- Zadanie tygodniowe nigdy się nie uruchomiło (`LastTaskResult` 267011): domyślne ustawienia Windows nie startują zadania na baterii. `schedule-weekly-backup.ps1` ma teraz `-AllowStartIfOnBatteries -DontStopIfGoingOnBatteries`; użytkownik musi raz uruchomić `scripts\zaplanuj-kopie.bat`, żeby zaktualizować zadanie.
- `@acronote/shared`: `parseTumblingCode`, `parseCatalogCode`, `ElementCatalog`, `TUMBLING_SPECIALS`; `checkElementCode(value, allowNonStandard, catalog)`. Uwaga: `4o` i `40o` są poprawne także w zapisie ścieżkowym (inne znaczenie), dlatego katalogi są rozdzielne.
- Baza v8 (w transakcji): `elements.catalog` (`trampoline|tumbling`) i `UNIQUE(user_id,catalog,code)` przez przebudowę tabeli (nic nie wskazuje na `elements` kluczem obcym; id zachowane). Każde konto dostaje „Ścieżka” (zapis ścieżkowy, bez czasu), jeśli nie ma sprzętu o tej nazwie; `seedApparatus` daje nowym kontom trzy sprzęty. Przeliczanie pól filtrów przy każdym starcie (blok v2) używa parsera zapisu elementu — wcześniej zerowałoby elementy ścieżkowe przy każdym restarcie.
- API: `catalog` w `GET/POST /api/elements` (PUT nie zmienia zapisu), kierunek `side`, unikalność w obrębie zapisu; sprzęt ścieżkowy dozwolony; układ i wejście przyjmują tylko elementy w zapisie sprzętu (`catalogMismatch`, `checkCatalog`); zapis w migawce zgłoszenia i w `import-report`.
- Web: `parseTumblingCode`/`parseCatalogCode`/`describeElementCode`/`standardElementName` z zapisem; `elementFilters` (`elementMatches`, `ElementFilterSelects`, `elementLabel`, `elementsOfCatalog`); strona *Elementy* z zakładkami zapisu (`availableCatalogs`, wybór w `localStorage`), ściągawki dla obu zapisów; okna wyboru w edytorze i układach filtrowane zapisem sprzętu; wybór sprzętu z innym zapisem zablokowany, gdy wejście/układ ma elementy; statystyki: lista elementów w zapisie wybranego sprzętu; trener: elementy pogrupowane według zapisu.
- Znalezione przy okazji: API zwraca `favorite`/`hidden` jako 0/1, a `{item.favorite && <b>★</b>}` rysował „0” za nazwą w oknach wyboru (także na produkcji). Klient mapuje teraz flagi na wartości logiczne (`mapElement`).

Weryfikacja: `npm test` 202/202 (API 134, web 68), `npm run typecheck`. Migracja na kopii `acronote-2026-11-23_2217.db` (v6 → v8): `integrity_check` ok, `foreign_key_check` pusty, elementy (104, te same id i pola), pozycje układów (95), aktywności (418), elementy w układach (507), wejścia (228), treningi i konta identyczne jak w oryginale; 10 kont × 3 sprzęty; 104/104 elementy w zapisie trampolinowym; 228/228 wejść i 13/13 układów na Trampolinie; ponowne otwarcie bez zmian. Przeglądarka (375×812 i 1280×800, testowa baza v7 → v8 przy starcie): zakładki zapisu, dodanie `(`, `0 0 /` (→ `00/`), `00Y` z pytaniem; trening z wejściem na Trampolinie i na Ścieżce (w oknie wyboru tylko elementy ścieżkowe, nowy flik dodany z okna trafia do zapisu ścieżkowego, sprzęty z innym zapisem zablokowane); układ „Przebieg 1” na Ścieżce; statystyki Ścieżki (2 elementy, lista elementów ścieżkowych). Poprawione przy tym: „Ścieżka (Ścieżka)” w wyborze sprzętu układu, niewypełniony aktywny przycisk zapisu/sprzętu w ciemnym motywie.

Wersja: `package.json` 0.4.0 → 0.5.0 (pierwsze podbicie od 2026-10-15; zasada: nowe funkcje = środkowa cyfra, poprawki = ostatnia; 1.0.0 po etapie 2, kilku tygodniach spokoju i próbnym przywróceniu kopii).

Wdrożenie (2026-11-23, PR #4, merge 8c9f227): `deploy.yml` zakończony sukcesem, `/api/health` → `0.5.0+8c9f227`, strona 200, `/api/admin/users` i `/api/apparatus` bez logowania → 401, jedna maszyna. Serwer zrobił kopię przed migracją (`/data/backups/acronote-2026-11-23T22-47-38-135Z-0.5.0_8c9f227.db`, wersja bazy 6). Baza produkcyjna po migracji (odczyt przez `fly ssh`): wersja 8, `integrity_check` ok, `foreign_key_check` pusty, liczby wierszy identyczne jak w kopii sprzed migracji (10 kont, 104 elementy, 13 układów, 95 pozycji, 25 treningów, 228 wejść, 418 aktywności, 507 elementów w układach), 104/104 elementy w zapisie trampolinowym, 10 kont × Trampolina/DMT/Ścieżka, 228/228 wejść i wszystkie układy na Trampolinie.

Do zrobienia przez użytkownika: raz uruchomić `scripts\zaplanuj-kopie.bat` (zadanie tygodniowe na baterii).

## Iteracja 2026-11-24 — uwagi z użytkowania

Lista od użytkownika: zaznaczanie wejść przytrzymaniem i usuwanie; duplikowanie wejść; niepełne salta (śruby według zaczętych salt: `700o` dobrze, `70o` źle); brak automatycznej klawiatury w oknie wyboru; krótki „Zapisano”, zamienione przyciski zapisu; zmiana nicku; zapisywanie nieukończonych wejść; ten sam kod z innym opisem. Ustalenia: duplikaty bez czasów; nick z hasłem; nieukończone = pole wyboru przy wejściu, w statystykach tylko liczba, oznaczenie niedołujące (bez czerwieni); warianty kodu rozróżnia opcjonalny opis (np. z pleców na plecy / z nóg na nogi). Niepełne salta: użytkownik wybrał „zawsze według zaczętych salt”.

- Baza v9 (w transakcji): `elements` bez `UNIQUE(user_id,catalog,code)` (przebudowa, id zachowane) + indeks `idx_elements_user_code` (tworzony tylko w migracji, bo `schema.ts` wykonuje się przed migracjami, a starsze bazy nie mają `catalog`); `training_entries.unfinished`.
- API: unikalność kodu + opisu w POST/PUT `/api/elements` (`sameElements`, opis porównywany bez wielkości liter, brak opisu to też opis); przywracanie usuniętego wariantu (z tym samym opisem; bez aktywnego wariantu kodu — jak dawniej każdego); `PUT /api/auth/username` (hasło, `username_key`, limit żądań); `unfinished` w zapisie i odczycie wejść; `trainingSummary` zwraca `byElement` (klucz: id elementu, bez id — kod; nazwa bieżąca albo z migawki) i `unfinishedEntries`; klucze czasów według id elementu, `newRecords` z nazwą wariantu.
- Web: `duplicateEntries`, `useLongPress` (0,5 s, ruch > 10 px przerywa, klik po przytrzymaniu połknięty, `user-select:none`, bez menu kontekstowego), pasek zaznaczenia (Anuluj/Duplikuj/Usuń z `ConfirmDialog`), `unfinished-toggle` i `unfinished-tag`; `Toast` z `autoHideMs`; przyciski zapisu zamienione; bez `autoFocus` w wyszukiwarkach okien wyboru; `mapStats` wspólne dla zawodnika i trenera; ranking i lądowania według elementu; formularz zmiany nazwy w profilu; trener widzi „nieukończone”.

Odkryte w danych produkcyjnych (kopia 2026-11-23): zasada „zaczętych salt” unieważniłaby `50o`/`50<` (7 kont: „kuczne z brzucha”, „łamane na plecy”), `51o` (2 konta), `70o`/`71o` (konto użytkownika); `30/`, `30o` zostają poprawne. `50o → 500o` i `70o → 700o` da się przepisać jednoznacznie, `51o`/`71o` nie (pół śruby w pierwszym czy drugim salcie). FIG (tabela J) ma `9 0 1 <` dla 9 ćwiartek (2 cyfry). Zmiana parsera wstrzymana do decyzji użytkownika.

Weryfikacja: `npm test` 208/208 (API 139, web 69), `npm run typecheck`. Migracja na kopii `acronote-2026-11-24_1218.db` (v8 → v9): `integrity_check` ok, `foreign_key_check` pusty, wszystkie dane identyczne (106 elementów, w tym 2 ścieżkowe), brak indeksu unikalnego, kolumna `unfinished`. Przeglądarka (375×812, baza testowa v8 → v9): po otwarciu okna wyboru fokus na `BODY`; przyciski „Zapisz i zamknij” (drugorzędny) / „Zapisz i kontynuuj” (główny, po prawej); „Zapisano.” znika po 3 s; przytrzymanie zaznacza, dotknięcie dokłada, „Duplikuj” dodaje 2 kopie na górze (z oznaczeniem nieukończone), „Usuń” z potwierdzeniem, „Anuluj” wraca do numerów; znacznik nieukończone szaroniebieski, przerywany; statystyki „w tym 1 nieukończone”; wariant `o` „z kolan” dodany, ten sam opis wielkimi literami → 409; zmiana nazwy w profilu (złe hasło → komunikat, dobre → nowa nazwa). Poprawione przy tym: komunikat po duplikowaniu zaczynał się od „Zapisano.”, choć trening nie był jeszcze zapisany.

Decyzja użytkownika w sprawie niepełnych salt: „działają oba”. `twistDigitCounts(q)` w `@acronote/shared` (i ta sama zasada w `elementCode.ts`): przy ćwiartkach niepodzielnych przez 4 przyjmowana liczba cyfr śrub to całe salta (`max(1, floor(q/4))`) albo zaczęte (`ceil(q/4)`); `saltoCount` w filtrach bez zmian (całe salta), więc `70o` i `700o` filtrują się tak samo, a istniejące elementy produkcyjne (`50o`, `51o`, `70o`, `71o`…) zostają poprawne. Test sprawdza wszystkie ciągi cyfr do 6 znaków: żaden nie ma dwóch odczytań. Ściągawka trampolinowa wspomina oba zapisy. `npm test` 235/235 (API 159, web 76), typecheck.

Sesję udostępniono przez Remote Control na prośbę użytkownika (połączenie z telefonu).

Wersja 0.6.0 (`package.json`): zmiany z 2026-11-24, wdrożenie na prośbę użytkownika („Yes, deploy”).

Wdrożenie 0.6.0 (2026-11-24, PR #5, merge 513f656): `deploy.yml` sukces, `/api/health` → `0.6.0+513f656`, strona 200, `/api/admin/users` i `PUT /api/auth/username` bez logowania → 401, jedna maszyna. Kopia przed migracją: `/data/backups/acronote-2026-11-24T11-53-05-541Z-0.6.0_513f656.db` (wersja 8). Baza produkcyjna (odczyt przez `fly ssh`): wersja 9, `integrity_check` ok, `foreign_key_check` pusty, liczby wierszy jak w kopii (10 kont, 106 elementów, 13 układów, 25 treningów, 228 wejść, 418 aktywności, 507 elementów w układach, 31 sprzętów), elementy, aktywności i wejścia identyczne, brak indeksu unikalnego na `elements`, kolumna `unfinished`.

Poprawki po 0.6.0 (uwagi ze zrzutów z telefonu): w statystykach wyraźny odstęp między wyborem sprzętu a okresu (`.period` miało `margin-top:-8px`, więc odstęp wynosił 2 px; teraz 18 px) i ukryty pasek przewijania w poziomych rzędach przycisków; w edytorze usunięty przycisk „Zapisz” w nagłówku (na dole są „Zapisz i zamknij” i „Zapisz i kontynuuj”); przełącznik „Tylko ukończone wejścia” w statystykach (`finished=1` w `/api/stats/summary` i `/api/stats/times` oraz u trenera; pomija wejścia oznaczone jako nieukończone). Pomysł użytkownika „ostatni element nieukończonego wejścia był nieudany” — propozycja pozytywnej statystyki czeka na decyzję. Niezacommitowane.

Skuteczność (decyzja użytkownika: tak dla ukończonych wejść na trening i skuteczności elementu, nie dla serii): `trainingSummary.byElement[].failed` — w każdym nieukończonym wejściu ostatnia czynność (w układzie jego ostatni element) to jedna nieudana próba; listy treningów mają `unfinishedCount`. Web (`completion.ts`, tylko pozytywne ujęcie): karta treningu „ukończone X z Y”, karta Wejścia „ukończone X z Y (Z%)”, wybrany element „udane X z Y (Z%)”, sekcja „Najpewniejsze elementy” (min. 3 próby, od najlepszego, widoczna tylko gdy są nieukończone wejścia; brak listy najsłabszych). Testy: `variants-unfinished.test.ts`, `completion.test.ts`. Przeglądarka 375×812: karty „ukończone 2 z 3”, statystyki „ukończone 6 z 8 (75%)”, element „udane 8 z 9 (89%)”, lista najpewniejszych.

Wersja 0.6.1 (`package.json`): poprawki po 0.6.0 i skuteczność; bez zmian w bazie. Wdrożenie na prośbę użytkownika („Yes, deploy”).

## Iteracja 2026-11-25/26 — uwagi z treningu, wersja 0.7.0

Stan wyjściowy: `dev` = `main` = produkcja `0.6.1+06e461d` (PR #6).

Notatki użytkownika z treningu: zaznaczanie wielu elementów w wejściu i zbiorcza edycja (wykonania, lądowanie, kopiowanie, usuwanie); zmiana kolejności przeciąganiem; „nieukończony” ma dotyczyć elementu, nie wejścia; na ścieżce w jednym wejściu (od usiąścia do usiąścia) skacze się kilka połączeń kończonych zeskokiem.

### Ustalenia (z użytkownikiem)

- Zbiorcza zmiana wykonań pomija pozycje z czasem. Przeciąganie tylko w obrębie wejścia.
- Etap 0.7.0: zaznaczanie i przeciąganie (bez zmian w bazie). Etap 0.8.0: połączenia i nieukończony element, jedna migracja v10.
- Ustalenia do 0.8.0 (niezaczęte):
  - **Nieukończony element:** pole wyboru na pozycji zamiast na wejściu; przy ×N rozdzielenie jak przy czasie; kopie (duplikowanie) nie przejmują oznaczenia, jak czasów. Statystyki bez zmian w ujęciu (wejście jest nieukończone, gdy ma nieukończoną pozycję). Migracja: nieukończone wejście → nieukończona jego ostatnia pozycja (w układzie ostatni element), czyli dokładnie to, co liczą dziś statystyki; ostatnia pozycja ×N rozdzielona na ×(N−1) i ×1.
  - W układzie/połączeniu nieukończony może być element w środku: zapis przechodzi, element dostaje żółte ostrzeżenie (jak kod spoza notacji); o reszcie decyduje użytkownik.
  - **Połączenie** (nazwa ustalona): nowy rodzaj czynności — przebudowa tabeli `activities` (CHECK `kind`), żeby połączenia nie liczyły się jako fragmenty układów. Tworzone z zaznaczenia („Połącz”), „Rozłącz”, przeciąganie elementów w środku, „Zapisz jako układ”. Wiele połączeń w jednym wejściu, każde z własną liczbą wykonań. Na wszystkich sprzętach (zasady zależą tylko od kategorii sprzętu: trampolinowa/ścieżkowa).
  - **Lądowanie w połączeniu i układzie:** wszystkie elementy poza ostatnim automatycznie na „Ścieżka” (sprzęt ścieżkowy) albo „Siatka” (trampolina, DMT); ostatni na dowolne miejsce. Aplikacja ustawia to sama przy tworzeniu/zmianie, ale da się ręcznie zmienić; zwykły ponowny zapis nie zmienia dawnych migawek.
  - Miejsca „Siatka” i „Ścieżka” nie dają się usunąć ani przemianować (każde konto musi mieć „Ścieżka” — dodać w migracji). „Zeskok” nie jest dodawany automatycznie.

### Zrobione (0.7.0)

- `TrainingEditor.tsx`: czyste funkcje `setRepetitions` (zwraca liczbę pominiętych z czasem), `setLanding` (pozycja + elementy układu), `duplicateActivities` (na koniec wejścia, bez id i czasów), `removeActivities`, `moveActivity`. Zaznaczenie pozycji `{entryKey, indexes}` z osobnym `useLongPress`; zaznaczenie wejść i pozycji wykluczają się; zwinięcie wejścia kończy zaznaczanie. Okna „Liczba wykonań” i „Miejsce lądowania” na `ConfirmDialog`.
- Przeciąganie: `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, `@dnd-kit/utilities` 3.2.2 (devDependencies frontendu). `DndContext` na wejście, ruch tylko w pionie, uchwyt `drag-handle` z `touch-action:none` (przytrzymanie wiersza dalej zaznacza), polskie komunikaty dla czytników ekranu. Stabilne id pozycji w `WeakMap` (nic nie trafia do API). W trybie zaznaczania uchwyty ukryte, bo zaznaczenie trzyma indeksy.
- Ikona `grip`. Krótsza podpowiedź nad listą wejść; licznik „5 z 5” nie łamie się.
- Wersja 0.7.0 (`package.json`, `package-lock.json`).

Weryfikacja: `npm test` 243/243 (API 160, web 83; nowe testy w `trainingEditor.test.ts`), `npm run typecheck`, `npm run build`, `npm audit --audit-level=moderate` (0), `git diff --check`. Przeglądarka (zbudowana aplikacja na porcie 3011, baza tymczasowa w scratchpadzie, konto demo; 800 px i 375×812, motyw ciemny i jasny): przeciąganie zmienia kolejność; przytrzymanie zaznacza, dotknięcie dokłada, w trakcie brak uchwytów i okna edycji; „Wykonania” 2→3 z komunikatem „Pominięto 1 pozycję z czasem…”; „Lądowanie” Materac na układzie zmienia wszystkie 5 elementów; „Duplikuj” dodaje kopie na końcu bez czasu; „Usuń 2 pozycje?” z potwierdzeniem; „Zapisz i kontynuuj” zapisuje nową kolejność, czas i lądowania (sprawdzone przez API). Poprawione przy tym: licznik w oknie dialogowym rozjeżdżał się (reguła `.confirm-dialog>div`).

Niezweryfikowane: przeciąganie palcem na prawdziwym iPhonie (emulacja w Chromium używa zdarzeń myszy). Niezacommitowane.

## Iteracja 2026-11-26 — połączenia i nieukończony element, wersja 0.8.0

0.7.0 zacommitowane na `dev` (3f2b5c1, bez pusha). Dalsze ustalenia użytkownika: elementy pośrednie ustawiane automatycznie, ale do zmiany ręcznie; „Zeskok” nie jest dodawany; „Siatki” i „Ścieżki” nie da się usunąć ani przemianować; połączenia działają na wszystkich sprzętach tak samo jak na ścieżce (zasady zależą tylko od kategorii sprzętu).

### Baza (migracja v10, `migrateV10` w `db.ts`)

- `activities` przebudowana: `kind IN ('element','routine','combo')`, nowa kolumna `unfinished`, `time_ms` w definicji; te same id. Przebudowa przy `foreign_keys = OFF` (poza transakcją, bo pragma w transakcji nie działa), w transakcji z `PRAGMA foreign_key_check`; bez tego `DROP TABLE activities` skasowałby kaskadowo `activity_elements`. Warunek: definicja tabeli nie zawiera `'combo'` (nowe bazy mają ją od razu z `schema.ts`).
- `activity_elements.unfinished`; indeksy `idx_activities_entry`, `idx_activity_elements_activity`.
- Dane (tylko przy pierwszym przejściu v10): w każdym wejściu z `unfinished=1` ostatnia pozycja: element ×1 → oznaczony; element ×N → ×(N−1) i nowa pozycja ×1 oznaczona; układ ×1 → oznaczony jego ostatni element; układ ×N → ×(N−1) i kopia ×1 (z kopią elementów, bez czasów) z oznaczonym ostatnim elementem. Wejście bez pozycji traci znacznik. Dokładnie to liczyły dotąd statystyki jako nieudaną próbę, więc liczby się nie zmieniają.
- `ensureFixedLandings`: każde konto ma „Siatka” i „Ścieżka” (brakujące dodane, usunięte przywrócone jako ukryte). `seedExecutionTypes` daje nowym kontom także „Ścieżka”.

### API

- `saveTraining`: rodzaj `combo` (elementy jak w układzie, bez szablonu, zakresu i dopasowania), nieznany rodzaj → 400; `unfinished` przy elemencie i przy elementach układu/połączenia, tylko ×1 (400 przy ×N); `training_entries.unfinished` wyliczane z elementów (znacznik wysłany dla wejścia jest ignorowany). Sprawdzenie zapisu elementów sprzętu obejmuje połączenia.
- `getTraining` zwraca `unfinished` (bool) dla czynności i elementów, elementy także dla połączeń.
- `trainingSummary`: `failed` z oznaczonych elementów (zamiast „ostatniej pozycji nieukończonego wejścia”), elementy połączeń w sumach, nowe pole `combos`; połączenia nie wchodzą do `fullRoutines`/`fragments`.
- `time-stats`: rodzaj `combo`, klucz i etykieta to kody w kolejności (np. `41o 800o`), osobno na sprzęt.
- `execution-types`: pole `fixed`; zmiana nazwy i usunięcie „Siatka”/„Ścieżka” → 400 (ukrywanie dozwolone); trener dostaje tę samą listę (tylko odczyt).
- `import-report`: czasy i znaczniki nieukończenia czynności i elementów; starsze zgłoszenia ze znacznikiem wejścia zachowują go.

### Web

- `TrainingEditor.tsx`: `intermediateLanding`, `applyLandingRule` (dodanie układu, zmiana zakresu, połączenie, przestawienie elementów), `combineActivities` („Połącz” na pasku zaznaczenia; wyłączone dla układów), `splitCombo` („Rozłącz na pojedyncze”), `splitOffUnfinished` (×N → ×(N−1) + ×1), `comboSlots` + „Zapisz jako układ” (`api.createRoutine`, wykonanie staje się pełnym wykonaniem nowego układu), `isSingleExecution` (czas lub nieukończony: licznik zablokowany, pomijane przy zbiorczych wykonaniach), `entryHasUnfinished`, `unfinishedInMiddle` (żółte ostrzeżenie). Zbiorcze lądowanie w układzie/połączeniu zmienia tylko ostatni element. Duplikaty i „kolejne wykonanie na czas” bez znaczników.
- Wiersz połączenia: litera „P”, kody jako złączone kafelki, „ostatni: …”; znaczniki „nieukończony” / „nieukończony element”. Okno edycji: „Lądowanie ostatniego elementu”, „nie wyszedł” przy każdym elemencie, uchwyty w połączeniu. Usunięte pole „Wejście nieukończone”.
- Profil: „Stała nazwa” zamiast „Zmień nazwę” dla Siatki i Ścieżki; statystyki: „· N połączeń” i litera „P” w rekordach czasu; widok trenera pokazuje połączenia i nieukończone elementy.

### Weryfikacja

`npm test` 252/252 (API 165 w 14 plikach, w tym nowy `combos.test.ts`; web 87), `npm run typecheck`, `npm run build`, `npm audit --audit-level=moderate` (0). Migracja v10 w teście: baza w kształcie v9 z sześcioma przypadkami (×1, ×N, układ ×1 i ×N, wejście ukończone, wejście puste), usuniętą Siatką i bez Ścieżki — te same id, elementy układów nienaruszone, statystyki jak przed migracją (13 elementów, 2+2 nieudane próby), `integrity_check` ok, `foreign_key_check` pusty, klucze obce z powrotem włączone, ponowne otwarcie bez zmian.
Przeglądarka (375×812, zbudowana aplikacja, kopia testowej bazy v9 z trzema nieukończonymi wejściami zmigrowana przy starcie): `41< ×2` → `×1` + `×1 nieukończony`, ostatni element układu oznaczony, `831o` z czasem oznaczony, Ścieżka dodana; wejście na Ścieżce: `(`, `F`, `00/` → „Połącz” → połączenie z pośrednimi na Ścieżce i ostatnim na Siatce (domyślne lądowanie wejścia); zmiana ostatniego na Materac, „nie wyszedł” przy F z żółtym ostrzeżeniem i zablokowanym licznikiem, przeciągnięcie elementu na koniec (lądowanie Materac przechodzi na nowy ostatni); „Zapisz jako układ” → układ „Przebieg testowy” na Ścieżce; F ×3 → „Nieukończony” → pytanie → ×2 + ×1; „Połącz” różnych liczb wykonań → ×1 z komunikatem; „Rozłącz”; zapis i odczyt przez API zgodny; profil z „Stała nazwa”. Poprawione przy tym: komunikaty o połączeniu pokazywały się jako błąd (czerwony).

Niezweryfikowane: **migracja v10 na kopii prawdziwej bazy produkcyjnej** (na tym komputerze nie ma `flyctl` ani kopii w `Dokumenty\AcroNote-kopie`; przed wdrożeniem uruchomić `scripts\pobierz-kopie.bat` i sprawdzić migrację na kopii), przeciąganie palcem na iPhonie, widok trenera w przeglądarce (sprawdzony tylko testami API).

Wersja 0.8.0. Niezacommitowane.

### Przed wdrożeniem 0.8.0 (2026-11-26)

- Na tym komputerze zainstalowano `flyctl` 0.5.18 i zalogowano (użytkownik). Kopia produkcji: `Dokumenty\AcroNote-kopie\acronote-2026-11-26_0135.db` (v9; 10 kont, 27 treningów, 248 wejść, 483 czynności, 516 elementów w układach).
- Migracja v10 na kopii tej kopii (skrypt w scratchpadzie: stan v9 liczony starymi regułami, potem `openDatabase` z nowego kodu): wersja 10; 4 nieukończone wejścia → 2 oznaczone pojedyncze elementy i 2 elementy układów, 3 pozycje ×N rozdzielone (+3 czynności, +6 elementów w kopiach układów); wszystkie dawne czynności i elementy układów z tymi samymi id i wartościami (poza zmniejszonym ×N); dla każdego z 10 kont te same liczby wykonań i nieudane próby na element, ta sama suma elementów i liczba nieukończonych wejść; każde konto ma widoczne Siatkę i Ścieżkę (+10 Ścieżek, +1 Siatka dla konta, które jej nie miało); `integrity_check` ok, `foreign_key_check` pusty, klucze obce włączone, ponowne otwarcie bez zmian.
- Kopia na komputer: zamiast cotygodniowej — **comiesięczna, nadpisywana** (prośba użytkownika). `scripts\schedule-monthly-backup.ps1` (dawny `schedule-weekly-backup.ps1`): `schtasks /SC MONTHLY /D 1 /ST 19:00` (cmdlet nie ma wyzwalacza miesięcznego), potem akcja i ustawienia przez `Set-ScheduledTask` (start przy najbliższym włączeniu, na baterii, tylko z siecią, limit 30 min, jako zalogowany użytkownik); usuwa dawne zadanie cotygodniowe. `backup-prod.ps1 -Monthly` zapisuje `acronote-miesieczna.db`. Zadanie „AcroNote - comiesieczna kopia bazy” zarejestrowane na tym komputerze (najbliżej 1.12.2026 19:00); próbne uruchomienie: wynik 0, plik zapisany, wpis w `kopie.log`.

### Wdrożenie 0.8.0 (2026-11-26, PR #7, merge c9d67b2)

- PR utworzył i scalił użytkownik (na tym komputerze nie ma `gh`, a przeglądarka w aplikacji nie była zalogowana do GitHuba). `deploy.yml` sukces, `/api/health` → `0.8.0+c9d67b2`, strona 200, `/api/execution-types`, `/api/trainings`, `/api/admin/users` bez logowania → 401, jedna maszyna (`started`, kontrola 1/1).
- Kopia przed migracją na serwerze: `/data/backups/acronote-2026-11-26T00-48-52-650Z-0.8.0_c9d67b2.db`.
- Baza produkcyjna po migracji (odczyt przez `fly ssh`, skrypt tylko do odczytu, usunięty po użyciu): wersja 10, `integrity_check` ok, `foreign_key_check` pusty, `activities` z rodzajem `combo`; 10 kont, 27 treningów, 248 wejść, 486 czynności, 522 elementy w układach, 43 miejsca lądowania; 2 nieukończone pojedyncze elementy, 2 nieukończone elementy układów, 4 nieukończone wejścia; wszystkie 10 kont ma Siatkę i Ścieżkę — dokładnie jak w próbie na kopii.

## Iteracja 2026-11-26 (2) — nieukończony ×N i szablon układu jak wejście, wersja 0.9.0

Prośba użytkownika: edycja elementów w układzie jak elementów w wejściu; możliwość zwielokrotnienia połączenia z nieudanym elementem („robię coś 3 razy i zawsze nie udaje mi się ostatni element” — jedna pozycja zamiast trzech). Ustalone: „nie wyszedł” przy ×N = nieudany w każdym z N wykonań, tak samo dla pojedynczych elementów; szablon: przytrzymanie, Duplikuj/Usuń, uchwyt.

- API: zniknęła reguła „nieukończone tylko ×1”; `failed` rośnie o liczbę wykonań pozycji (dotychczasowe oznaczenia są przy ×1, więc bez migracji i bez zmiany liczb). Czas nadal tylko ×1.
- Edytor: `isSingleExecution` = tylko czas; licznik odblokowany przy nieukończonym; przy zaznaczaniu na ×N pytanie „We wszystkich (×N)” / „W jednym: rozdziel na ×(N−1) i ×1” / „Anuluj”; podpowiedź, że element nie wyszedł w każdym wykonaniu; „Rozłącz” zachowuje oznaczenie przy ×N; zbiorcza liczba wykonań nie pomija już nieukończonych.
- `components/sortable.tsx` (wydzielone z edytora): `useLongPress`, `verticalOnly`, `dragAccessibility`, `moveItem`, `positionsLabel`. `components/SlotList.tsx`: lista elementów szablonu (dotknięcie = zmiana elementu, przytrzymanie = zaznaczenie, przyklejony pasek Anuluj/Duplikuj/Usuń z potwierdzeniem, uchwyt), używana w *Układy* i w „Edytuj szablon” w treningu; zastąpiła przyciski ↑/↓/×. `duplicateSlots` (na koniec, bez id pozycji), `removeSlots`, `moveSlot` z numeracją od nowa.

Weryfikacja: `npm test` 254/254 (API 165, web 89; nowy `slotList.test.ts`, zmienione testy nieukończonych ×N), `npm run typecheck`, `npm run build`. Przeglądarka (zbudowana aplikacja, testowa baza, 375×812 i desktop): w „Układ 1” przytrzymanie + dotknięcie zaznacza 2 pozycje, bez uchwytów i bez otwierania wyboru; „Duplikuj” dopisuje kopie jako 9 i 10 z oznaczeniem powtórzenia; „Usuń” z potwierdzeniem; przeciągnięcie ostatniej pozycji na 7; zapis szablonu, a wykonanie w starym treningu zachowało swoje 8 elementów. W treningu: układ ×1 z nieudanym ostatnim elementem → licznik odblokowany, ×3, podpowiedź; zaznaczenie drugiego elementu przy ×3 → pytanie → „We wszystkich (×3)”; po zapisie statystyki: oba elementy 3 wykonania, 3 nieudane.

Wersja 0.9.0, commit `e35fdab` na `dev` (2026-12-16, na prośbę użytkownika).

## Iteracja 2026-12-16 — zmiana elementu, nazwy treningów, wierny duplikat, wersja 0.10.0

Ustalenia z użytkownikiem: duplikat jak oryginał, ale bez czasów (zmiana wcześniejszej decyzji o nieprzejmowaniu „nieukończony”); zmiana elementu w pozycjach pojedynczych i połączeniach, nie w wykonaniach układu; na pasku zaznaczenia treningów tylko „Zmień nazwę” i „Anuluj”.

- Baza v11: `trainings.name TEXT` (`NULL` = „Trening”). API: `PUT /api/trainings/:id/name` (właściciel, do 60 znaków); zwykły zapis treningu nazwy nie rusza; nazwa w listach i szczegółach (także u trenera), w migawce zgłoszenia i w `import-report`.
- Edytor: `exactCopy` (duplikaty) obok `freshCopy` (kolejna próba); `replaceElement` + `ElementPicker` z `replacedCode`. `splitRepetitions` zachowuje oznaczenie: ×3 nieukończone rozdzielone dla czasów to nadal 3 nieudane próby (od 0.9.0 gubiło dwie).
- Lista treningów: `useLongPress`, pasek zaznaczenia, `RenameDialog`. Liczba w kwadracie na karcie to teraz liczba wejść (jak u trenera), nie numer treningu.
- `npm audit fix`: `glob`, `minimatch`, `semver` (3 nowe zgłoszenia, zależności pośrednie).

Weryfikacja: `npm test` 264/264 (API 170, web 94), `npm run typecheck`, `npm run build`, audit 0. Migracja na kopii `acronote-miesieczna.db` (produkcja z 2026-12-01, v10 → v11): wszystkie wiersze ośmiu głównych tabel bez zmian (34 treningi), `integrity_check` ok, `foreign_key_check` pusty. Przeglądarka (zbudowana aplikacja, tymczasowa baza, 375×812 i 1280×800, motyw ciemny): zaznaczanie, blokada przy dwóch, zmiana nazwy; zmiana elementu ×3 nieukończonego i trzeciego elementu połączenia; duplikat wejścia; zapis sprawdzony przez API.

Niezweryfikowane: przytrzymanie palcem na prawdziwym telefonie, widok trenera w przeglądarce (tylko testy API), jasny motyw.

Wersja 0.10.0, zacommitowana i wypchnięta na `dev` 2026-12-16 (na prośbę użytkownika).

### Wdrożenie 0.9.0 i 0.10.0 (2026-12-16, PR #8, merge 4d79c1e)

- PR utworzył i scalił użytkownik. Pierwsza próba merge'a była zablokowana przez regułę `main`, bo `checks` dla PR jeszcze trwał. `deploy.yml` sukces, `/api/health` → `0.10.0+4d79c1e`, strona 200, `/api/trainings`, `/api/admin/users` i `PUT /api/trainings/:id/name` bez logowania → 401, jedna maszyna (`started`, kontrola 1/1).
- Kopia przed migracją na serwerze: `/data/backups/acronote-2026-12-16T10-44-48-922Z-0.10.0_4d79c1e.db` (v10).
- Baza produkcyjna po migracji (odczyt przez `fly ssh`, tylko do odczytu): wersja 11, `integrity_check` ok, `foreign_key_check` pusty; dziesięć tabel z danymi identycznych z kopią (10 kont, 58 treningów, 433 wejścia, 849 czynności, 950 elementów w układach i połączeniach, 122 elementy, 14 układów).

## Iteracja 2026-12-28 — statystyki, komunikaty, prostsze ekrany (0.11.0)

Zgłoszenie użytkownika: wykres treningi × liczba wykonań elementu z podziałem na udane i nieudane; średnia elementów na trening i na wejście (tydzień/miesiąc); statystyki ocen „bez przesady” (bez wariancji i odchyleń); komunikaty nie na dole; na liście treningów tylko „Treningi”; koniec ukrywania elementów; zapis elementów tylko w przełączniku; bez „Najpewniejszych elementów”.

Decyzje:

- `trainingSummary` zwraca `series` (na trening: wejścia, próby, nieudane) i liczy to z już pobranych migawek zamiast osobnych zapytań na trening. Dane dostaje też trener.
- Oceny zwraca osobna funkcja `trainingRatings`, wołana tylko w `/api/stats/summary` zawodnika. Nie dodawać jej do tras trenera ani administratora.
- Wykres średniej na wejście ma własny zakres (8 tygodni lub 12 miesięcy), bo w okresie „Ten tydzień” byłby jednym słupkiem. Filtr „Pokaż wyniki” ukrywa ten wykres i oceny, bo nie dotyczą jednego elementu.
- Ukrywanie elementów usunięte bez migracji: API nie czyta ani nie ustawia `elements.hidden`, więc elementy ukryte wcześniej wracają na listę. Ukrywanie miejsc lądowania i sprzętów zostaje.
- Gwiazdka ulubionych nie pokazuje już komunikatu (sama jest potwierdzeniem). Dotknięcie komunikatu go zamyka.
- Nowe słupki (`components/BarChart.tsx`) mają równe proporcje; w starych najwyższe słupki były spłaszczane.

Weryfikacja: `npm test` 272/272 (API 173, web 99), `npm run typecheck`, `npm run build`, `npm audit` 0. Przeglądarka na osobnej bazie testowej: 375×812 (ciemny i jasny motyw) i 1280×800 (ciemny); statystyki wszystkich elementów i jednego, elementy, zapis treningu z komunikatem na górze, widok trenera bez ocen.

Niezweryfikowane: prawdziwy telefon (dotykanie słupków, komunikat pod wycięciem ekranu).

Wersja 0.11.0, zacommitowana (`7bb85f0`) i wypchnięta na `dev` na prośbę użytkownika.

### Wdrożenie 0.11.0 (2026-12-28, PR #9, merge fe19ee3)

- PR utworzył i scalił użytkownik. `deploy.yml` sukces, `/api/health` → `0.11.0+fe19ee3`, strona 200 z nowym ekranem statystyk; `/api/trainings`, `/api/stats/summary`, `/api/elements`, `/api/admin/users` i statystyki trenera bez logowania → 401.
- Bez migracji bazy (nadal v11). Niezweryfikowane: liczba maszyn i zawartość bazy, bo sesja `flyctl` na komputerze wygasła (`fly auth login`).

## Iteracja 2026-12-28 — prostsza lista treningów (0.11.1)

- Prośba użytkownika: usunąć liczbę z lewej na kartach, wyrównać resztę do lewej, łamać tekst tylko całymi częściami, liczbę treningów dnia pokazywać tylko powyżej 1.
- Wspólne `TrainingMeta` i `DayCount` (`components/TrainingMeta.tsx`) dla listy zawodnika i historii u trenera. Każda część opisu to osobny element `flex-wrap`; dopiero część dłuższa niż cały wiersz (np. wiele przyrządów) łamie się w środku.
- Kwadrat z liczbą służył też za znacznik zaznaczenia, więc w trybie zaznaczania jest `.training-check` po prawej w miejscu strzałki.
- Sprawdzone: 273/273 testy, typy, build, audyt 0; przeglądarka na osobnej bazie: 375×812 (jasny, ciemny, zaznaczanie, trener), 320×640, 1280×800. Przytrzymanie wywołane zdarzeniami, nie palcem.
- Odmiana „1 wejście / 3 wejścia / 5 wejść” (oraz wykonań i elementów w tych samych podpisach) na liście, w edytorze, u trenera i w panelu administratora: `entriesText`, `performedText`, `elementsWord` w `statistics.ts`, z testem.
- Zacommitowane (`cc671bd`) i wypchnięte na `dev` na prośbę użytkownika.

### Wdrożenie 0.11.1 (2026-12-29, PR #10, merge a3072be)

- PR utworzył i scalił użytkownik. `deploy.yml` sukces, `/api/health` → `0.11.1+a3072be`, strona 200 z nową listą treningów; `/api/trainings`, `/api/stats/summary`, `/api/elements`, `/api/admin/users` i statystyki trenera bez logowania → 401.
- Bez migracji bazy (nadal v11). Niezweryfikowane: liczba maszyn i zawartość bazy (wygasła sesja `flyctl`) oraz wygląd na prawdziwym telefonie.

## Iteracja 2026-12-31 — stara wersja w telefonie (0.11.2)

- Zgłoszenie: telefon pokazywał 0.8.0 (`c9d67b2`) 30 grudnia, choć produkcja działa na `0.11.1+a3072be` (sprawdzone: `/api/health`, strona pod 4 adresami i jej plik JS). Najpewniej Chrome przywrócił dawną kartę z pamięci podręcznej; nie da się tego potwierdzić bez telefonu.
- Zapis ze starej 0.8.0 do nowego API jest zgodny (porównany kod): treningi zapisują się poprawnie, nazwy nie są ruszane. Różnica: duplikat w 0.8.0 nie kopiuje oznaczenia „nieukończony”.
- `apps/api/src/app.ts`: `no-store` dla plików `.html`, opcja `webRoot` dla testów. `packages/web/src/version.ts`: porównanie z `/api/health` przy starcie i powrocie do karty, bez zegara, żeby zapomniana karta nie budziła maszyny Fly.
- Karty otwarte przed 0.11.2 nie mają tego mechanizmu: trzeba je raz odświeżyć ręcznie.
- `npm audit` zgłosił nowe podatności w `glob`/`minimatch` (zależności `@fastify/static`), które zablokowałyby CI. `overrides.glob` = ^15.0.20. npm nie stosuje nadpisania do istniejącego pliku blokady, więc wpisy przeniesiono ze świeżego; `npm ci` przechodzi, ale `npm ls` pokazuje „invalid” (kosmetyczne). Usunąć nadpisanie, gdy `@fastify/static` samo przejdzie na glob 15.
- Sprawdzone: 278/278 testów, typy, build, audyt 0; przeglądarka na osobnej bazie z serwerem udającym nowszą wersję (jedno samoczynne odświeżenie, potem komunikat, tekst przy niezapisanych zmianach) i z tą samą wersją (brak komunikatu).
- Użytkownik potwierdził, że po odświeżeniu telefon pokazuje właściwą wersję.
- Przyciski zapisu chowały się pod dolne menu przy przewijaniu w dół: Chrome chowa wtedy swój pasek, `safe-area-inset-bottom` rośnie i menu robi się wyższe, a `.sticky-save` miało stałe `bottom:63px`. Teraz oba liczą się z tego samego: `61px + env(safe-area-inset-bottom)`. Odtworzone przez podstawienie wysokości 0/16/24/48 px w arkuszu: przed poprawką menu zasłaniało do 37 px przycisku, po niej 0, odstęp stały (edytor i zaznaczanie na liście, góra i dół strony). Na szerokim ekranie pasek nadal na samym dole. Niezweryfikowane na prawdziwym telefonie.
- Zacommitowane i wypchnięte na `dev` na prośbę użytkownika; niewdrożone.
