# Postęp prac nad AcroNote

> Ten plik opisuje faktycznie zweryfikowany stan repozytorium. Wymagania docelowe znajdują się w `REQUIREMENTS.md`.

## Stan bieżący

**Aktualizacja:** 2026-12-29

**Etap:** produkcja działa na Fly.io w wersji 0.11.1 (baza v11, PR #10, wdrożona 2026-12-29).

**Weryfikacja 0.8.0:** 252 testy automatyczne (API 165, web 87), kontrola typów, build, audyt 0, migracja v10 w teście i na testowej kopii v9, test przeglądarkowy 375×812. Migracja v10 sprawdzona na kopii produkcji przed wdrożeniem i na produkcji po nim. Niezweryfikowane: przeciąganie palcem na iPhonie.

## Wersja 0.11.2 — koniec ze starą wersją w telefonie (niewdrożona)

- Strona startowa nie jest zapamiętywana przez przeglądarkę (`no-store`), więc przywrócona karta pobiera bieżącą wersję.
- Aplikacja porównuje się z serwerem przy otwarciu i po powrocie do karty: zaraz po otwarciu odświeża się sama (raz), później pokazuje na górze „Jest nowa wersja aplikacji” z przyciskiem „Odśwież”.
- Przyciski zapisu (i paski zaznaczania) stoją zawsze tuż nad dolnym menu; przy przewijaniu w dół menu już ich nie zasłania.
- Biblioteka `glob` podniesiona do 15.0.20 (`overrides`) z powodu nowych zgłoszeń audytu.
- Bez migracji bazy. 278 testów (API 175, web 103), typy, build i audyt 0; przeglądarka 375 i 1280 px. Niezweryfikowane na prawdziwym telefonie.

## Wersja 0.11.1 — prostsza lista treningów (wdrożona 2026-12-29)

- Karta treningu bez liczby wejść z lewej, tekst do lewej krawędzi; opis łamie się tylko całymi częściami („ukończone 4 z 9” razem).
- Liczba treningów przy dacie tylko wtedy, gdy tego dnia był więcej niż jeden. To samo na liście u trenera.
- Zaznaczanie do zmiany nazwy: kółko z ptaszkiem po prawej, zamiast strzałki.
- Poprawna odmiana: „1 wejście”, „3 wejścia”, „5 wejść”.
- Bez migracji bazy. 273 testy (API 173, web 100), typy, build i audyt 0; przeglądarka 375, 320 i 1280 px. Niezweryfikowane na prawdziwym telefonie.

## Wersja 0.11.0 — statystyki udanych prób, średnie i oceny, prostsze ekrany (wdrożona 2026-12-28)

- Wykres na kolejne treningi: pełna część słupka to udane, pusta to nieudane; dla jednego elementu albo wszystkich.
- Średnia elementów na trening i na wejście, wykres średniej na wejście tygodniami lub miesiącami.
- Oceny treningów: średnia, mediana, dni tygodnia; tylko dla zawodnika.
- Komunikaty na górze ekranu; potwierdzenia znikają same.
- Usunięte: „Najpewniejsze elementy”, ukrywanie elementów, zbędne nagłówki listy treningów i strony elementów.
- Bez migracji bazy (nadal v11).

## Wersja 0.10.0 — zmiana elementu, nazwy treningów, wierny duplikat (wdrożona 2026-12-16)

- Element w dodanej pozycji i w połączeniu można zmienić na inny bez usuwania; zostają wykonania, lądowanie, czas i oznaczenie.
- Treningi nazywają się „Trening” bez numeru; przytrzymanie na liście pozwala zmienić nazwę jednego (migracja v11).
- Duplikaty wejść i pozycji zachowują „nieukończony”; nadal bez czasów.

## Wersja 0.9.0 — nieukończony ×N, szablon układu jak wejście (wdrożona razem z 0.10.0)

- „Nie wyszedł” przy ×N znaczy: nie wyszedł w każdym wykonaniu (np. połączenie ×3 z nieudanym ostatnim elementem to jedna pozycja i 3 nieudane próby). Przy zaznaczaniu na ×N pytanie: we wszystkich czy w jednym (rozdzielenie).
- Elementy szablonu układu: przytrzymanie zaznacza, „Duplikuj”/„Usuń”, uchwyt zmienia kolejność — w zakładce *Układy* i w „Edytuj szablon” w treningu.

## Wersja 0.8.0 — połączenia i nieukończony element (wdrożona 2026-11-26)

- „Połącz” łączy zaznaczone elementy w połączenie (np. rundak–flik–salto na ścieżce); wiele połączeń w wejściu, każde z liczbą wykonań, czasem i czasami elementów; przestawianie elementów, „Rozłącz”, „Zapisz jako układ”. Działa na każdym sprzęcie.
- W układzie i połączeniu wybiera się lądowanie ostatniego elementu; wcześniejsze aplikacja ustawia na Siatkę (trampolina, DMT) albo Ścieżkę, z możliwością ręcznej zmiany. Siatki i Ścieżki nie da się przemianować ani usunąć.
- „Nieukończony” przy elemencie (także w środku układu/połączenia) zamiast przy wejściu; przy ×N rozdzielenie na ×(N−1) i ×1. Statystyki skuteczności liczą oznaczone elementy.
- Migracja v10 przenosi dotychczasowe nieukończone wejścia na ich ostatni element bez zmiany liczb.

## Wersja 0.7.0 — pozycje w wejściu (wdrożona razem z 0.8.0)

- Przytrzymanie pozycji w wejściu zaznacza ją; pasek pozwala ustawić liczbę wykonań (pomija pozycje z czasem), miejsce lądowania (w układzie także elementom), zduplikować na koniec wejścia (bez czasów) i usunąć.
- Uchwyt po prawej stronie pozycji zmienia kolejność przeciąganiem w obrębie wejścia (biblioteka `@dnd-kit`, także klawiatura).

## Zrealizowany zakres

### Konta i bezpieczeństwo

- Rejestracja, logowanie, wylogowanie i zmiana hasła (minimum 10 znaków).
- Nazwa konta może zawierać pojedyncze spacje, np. `Maria Kowalska`; aplikacja normalizuje nadmiarowe spacje i blokuje znaki nowej linii.
- Limit serii rejestracji wynosi 10 prób na 5 minut; komunikat błędu jest po polsku.
- Hasła `bcrypt`; losowe sesje przechowywane jako skróty i przesyłane w `HttpOnly`, `SameSite=Strict`.
- Kontrola właściciela zasobu w API i test izolacji użytkowników.
- Automatyczne, idempotentne migracje istniejącej bazy do v3 bez usuwania historii.
- Miękkie usuwanie kont, elementów i układów tam, gdzie wymagane jest odzyskanie.

### Elementy

- Pełny CRUD, wyszukiwanie, ulubione, ukrywanie, przywracanie i poprawny pusty stan zakładki „Ukryte”.
- Usuwanie pyta o wpływ na układy tylko wtedy, gdy element faktycznie w nich występuje.
- Wspólny parser i walidacja kodów: 1–12 ćwiartek, liczba cyfr śrub wynikająca z liczby salt i końcowy symbol `o`, `<` lub `/`.
- Metadane i filtry: liczba salt, suma śrub co 0,5, przód/tył oraz pozycja.
- Prosta ściągawka dla młodszych zawodników z przykładami `800/`, `831o` itd.

### Układy i treningi

- Tworzenie, edycja, kolejność, duplikaty i usuwanie układów.
- Na telefonie elementy zapisanych układów układają się w trzy kolumny, nie poszerzają strony i pozostawiają dostępną dolną nawigację.
- Element można utworzyć bezpośrednio z wyboru w wejściu, po czym aplikacja wraca do tego samego miejsca bez utraty formularza.
- Cofnięcie z niezapisanymi zmianami pokazuje „Zapisz”, „Odrzuć” i „Zostań”; zapis wykonuje prawdziwe żądanie do API.
- „Zapisz i kontynuuj” utrzymuje identyfikator zapisanego treningu, więc kolejne zapisy aktualizują ten sam rekord i są od razu widoczne trenerowi po odświeżeniu.
- Dowolna liczba wejść, elementów, układów i fragmentów oraz liczniki powtórzeń.
- Techniczny nagłówek migawki zastąpiono prostym „Gdzie lądował każdy element?”.
- Klient HTTP nie wysyła `Content-Type: application/json` dla żądań bez ciała, co naprawia DELETE elementów, układów i połączeń.
- Pełne filtry elementów są wspólne dla katalogu, wyboru do wejścia i wyboru podczas tworzenia lub edycji układu.
- Szablon układu można edytować w trakcie dodawania go do treningu; zapis tworzy nową wersję tylko dla bieżących i przyszłych użyć.
- Zakres wykonanego układu można skorygować, dopóki wersja szablonu jest zgodna. Po zmianie/usunięciu źródła aplikacja blokuje automatyczną przebudowę i wyjaśnia bezpieczną alternatywę.
- Karty wejść mają wyraźny numer i sumaryczną liczbę wykonanych elementów zamiast technicznej liczby czynności; okna edycji wskazują numer bieżącego wejścia.
- Najnowsze wejście i przycisk dodawania są na górze. Przy długim treningu domyślnie widać 5 ostatnich wejść, ze sterowaniem do dokładania starszych po 5, pokazania wszystkich, zwijania i powrotu do ostatnich 5.

### Miejsca lądowania i statystyki

- „Siatka”, „Materac” i „Gąbki” są konsekwentnie opisane jako miejsca lądowania, nie rodzaje wykonania.
- Miejsca można dodawać, zmieniać, ukrywać/przywracać i porządkować w profilu.
- Migawka zachowuje miejsce każdego elementu osobno, także wewnątrz układu; np. `41o` może być na siatkę, a następujące `800o` na materac.
- Statystyki miejsc lądowania pokazują rozkład ogólny i rozkład po wybraniu konkretnego elementu.
- Pozostałe statystyki uwzględniają elementy bezpośrednie, układy, fragmenty, powtórzenia i duplikaty.
- Widoki: bieżący tydzień kalendarzowy, miesiąc kalendarzowy i cała historia.
- Wykresy: wykonane elementy oraz wejścia w czasie; wiele treningów jednego dnia jest jednym punktem wykresu, ale jest prawidłowo sumowane.

### Profil trenera

- Jedno konto może mieć profil zawodnika i trenera oraz przełączać się bez ponownego logowania.
- Relacje są równorzędne i wiele-do-wielu; nie ma trenera głównego.
- Zaproszenie może utworzyć każda strona. Dostępne są krótki kod, pełny link i QR z adresem aplikacji.
- Zaproszenia wygasają, można je anulować, są atomowo jednorazowe i mają limit prób podglądu/akceptacji.
- Podgląd pokazuje nadawcę przed akceptacją. Gdy zaprasza trener, zawodnik musi zaznaczyć świadomą zgodę na udostępnienie całej historii.
- Trener widzi listę zawodników, historię i szczegóły treningów, elementy z historią, układy oraz te same statystyki co zawodnik.
- Dostęp jest wyłącznie do odczytu. Każdy endpoint trenera weryfikuje aktywny profil i bieżące połączenie po stronie API.
- Nowe zapisane wejścia są widoczne po użyciu „Odśwież”, bez potrzeby zamykania treningu przez zawodnika.
- Zawodnik i trener mogą zakończyć połączenie; utrata dostępu jest natychmiastowa i nie usuwa historii.
- Profil trenera można wyłączyć i ponownie włączyć; wyłączenie natychmiast blokuje odczyt, ale zachowuje połączenia.

### Wygląd i dostęp lokalny

- Tryb jasny i ciemny zachowują zielony motyw przewodni. Pierwsze uruchomienie respektuje motyw systemu, a ręczny wybór jest zapamiętywany w przeglądarce.
- Oba motywy sprawdzono na szerokim widoku, a tryb ciemny dodatkowo na telefonicznym widoku 390×844.
- README opisuje ograniczone udostępnienie produkcyjnego buildu telefonowi w tej samej prywatnej sieci Wi-Fi oraz ryzyka wynikające z braku HTTPS.

### Konto demo i administrator

- `demo` / `AcroNote-demo-2026`: 30 zróżnicowanych elementów, dwa układy (drugi zawiera duplikat) oraz trening startowy z pięcioma różnymi wejściami obok historii treningów.
- `trener_demo` / `AcroNote-trener-2026`: profil zawodnika i trenera, połączony z kontem `demo`; seeder nie nadpisuje istniejącego hasła ani nie powiela relacji.
- `admin` / `AcroNote-admin-2026` (tylko lokalnie): panel administratora; przy pierwszym wejściu wymaga ustawienia weryfikacji dwuetapowej.
- Administrator zmienia nazwę i rolę konta, miękko usuwa i odzyskuje konto oraz zatwierdza prośby o reset hasła. Nie zakłada kont, nie ustawia haseł i nie wchodzi na cudze konto (od 2026-11-11).
- Może przeglądać i usuwać/odzyskiwać elementy i układy użytkownika oraz przeglądać i usuwać treningi.
- Reset hasła unieważnia sesje. API ani UI nie zwracają aktualnego hasła, skrótu hasła lub tokenów sesji.

## Wyniki weryfikacji z 2026-09-26

| Kontrola | Wynik | Szczegóły |
|---|---|---|
| `npm test` | **PASS** | API: 6 plików / 39 testów; web: 5 plików / 24 testy; razem 63 |
| `npm run typecheck` | **PASS** | `shared`, `web`, `api` |
| `npm run build` | **PASS** | produkcyjny build Vite i API |
| `npm audit --audit-level=moderate` | **PASS** | 0 znanych podatności |
| `git diff --check` | **PASS** | brak błędów białych znaków; tylko informacyjne ostrzeżenia CRLF |
| migracja bazy | **PASS** | najpierw kopia, potem baza lokalna: v3, zachowane 3 konta / 8 treningów / 34 elementy, idempotencja i `integrity_check=ok` |
| dodanie demo trenera | **PASS** | kopia przed zmianą; po seedzie 4 konta / 8 treningów / 34 elementy, jedno połączenie `trener_demo` → `demo`, `integrity_check=ok` |
| trening demo wielu wejść | **PASS** | kopia przed zmianą; po seedzie 4 konta / 9 treningów / 34 elementy, maks. 5 wejść, `integrity_check=ok` |
| profil trenera — przeglądarka | **PASS** | dwa kierunki zaproszeń, aktywacja/przełączanie, zgoda, historia/elementy/układy/statystyki i nowy wpis po odświeżeniu |
| bezpieczeństwo relacji | **PASS** | zapis cudzej historii zwraca 404; po odłączeniu odczyt trenera zwraca 403 |
| responsywność | **PASS** | widok trenera i statystyk sprawdzony przy 390×844 |
| motyw jasny/ciemny | **PASS** | oba motywy na desktopie, ciemny przy 390×844, wybór zachowany po przeładowaniu |
| demo i dezaktywacja trenera | **PASS** | `trener_demo` widzi `demo`; wyłączenie daje 403, ponowne włączenie 200 bez utraty relacji |
| nazwa Unicode ze spacją | **PASS** | rejestracja/logowanie `Łukasz Żółć`, NFC, spacja nierozdzielająca z telefonu, administracja i odrzucenie Entera |
| układy mobile | **PASS** | lista i edytor przy 390×844; pełna siatka elementów bez poziomego przepełnienia, widoczna dolna nawigacja |
| trening mobile | **PASS** | pięć wejść przy 390×844, pełne filtry, edycja szablonu, korekta zakresu i blokada po zmianie wersji |
| długi trening | **PASS** | 20 wejść / 100 elementów na izolowanej bazie; kolejność od najnowszego, domyślne 5, +5, wszystkie i zwinięcie sprawdzone przy 390×844 oraz 1280×900 |

## Pokrycie automatyczne

- zapis elementów, układów, fragmentów, powtórzeń, duplikatów i indywidualnych lądowań;
- historyczna niezmienność po zmianie/usunięciu źródeł;
- przeliczenie po edycji treningu, zakresy dat i filtrowanie elementu wewnątrz układu;
- agregacja lądowań ogólna i dla konkretnego kodu;
- parser kodów, migracje, seeder oraz klient HTTP bez pustego JSON;
- autoryzacja właściciela i bezpieczne operacje administratora;
- zaproszenia: wygaśnięcie, anulowanie, jednokrotność, błędny profil i próba połączenia z samym sobą;
- pełny odczyt trenera, odmowa obcemu trenerowi i natychmiastowe odebranie dostępu.
- wspólne filtry wyboru elementów, zachowanie wersji układu przy ponownym zapisie oraz wielowejściowe dane demo.

## Iteracja 2026-11-11 (gałąź `dev`, niewdrożona)

- Scalono `main` z `dev`. Panel administratora wrócił do publicznej aplikacji, ale wymaga weryfikacji dwuetapowej; usunięto prywatny port 3002, kody resetu, zakładanie kont i wejście administratora na konto.
- Reset hasła: prośba z numerem, zatwierdzenie w panelu, nowe hasło tylko na urządzeniu z prośbą. Licznik próśb i zgłoszeń na zakładce *Admin*.
- Limity żądań za proxy liczone po `Fly-Client-IP`.
- Treningi: opcjonalny czas wykonania (element, układ, fragment, elementy układu) z rozdzielaniem ×N na ×1, statystyki czasu (rekord, średnia, ostatni, trend 30 dni, wykres, rozrzut) i komunikat o nowym rekordzie. Prywatna ocena 1–10 z komentarzem.
- Edytor: zwijane wejścia ze streszczeniem, mały wybór lądowania w nagłówku. Ekran główny bez karty „Dzisiaj”, jeden przycisk „Nowy” (na telefonie przypięty nad dolnym menu).
- Ozdobne znaki zastąpione ikonami SVG (na iPhonie strzałka rysowała się jako niebieskie emoji).
- Migracja v6. Skrypty kopii produkcyjnej bazy na komputer: na żądanie i co tydzień.

## Iteracja 2026-11-11 (2) — skoki i kody spoza notacji (gałąź `dev`, niewdrożona)

- `o` (kuczka), `<` (rozkroczka), `/` (poziomka) są poprawnymi kodami elementów bez salta i śruby. Nazwa pokazuje się, gdy nie ma własnej, i działa w wyszukiwaniu. Filtry mają opcję „Element bez salta”.
- Kod spoza notacji (np. `4o`) można dodać po potwierdzeniu „Niepoprawny kod… Czy na pewno?” (Tak/Nie) na stronie *Elementy* i w okienku wyboru elementu w treningu. Na liście ma oznaczenie „kod spoza notacji” i nie trafia do filtrów kodu.

## Iteracja 2026-11-24 — uwagi z użytkowania (gałąź `dev`, niewdrożona)

- Przytrzymanie wejścia zaznacza je; zaznaczone można usunąć albo zduplikować (kopie bez czasów, na górze).
- Pole „Wejście nieukończone” i spokojna informacja w statystykach.
- Ten sam kod może mieć kilka wariantów z różnym opisem; statystyki i rekordy liczą je osobno.
- Zmiana nazwy użytkownika w profilu (z hasłem).
- Okna wyboru bez automatycznej klawiatury; „Zapisz i kontynuuj” jako główny przycisk po prawej, krótki znikający komunikat „Zapisano.”.
- Migracja v9 (sprawdzona na kopii produkcji z 2026-11-24).
- Niepełne salta: przyjmowane oba zapisy (`700o` i `70o`, `510o` i `51o`); istniejące elementy bez zmian.

## Iteracja 2026-11-23 — ścieżka (etap 2), wersja 0.5.0

- Zapis ścieżkowy (symbole FIG): elementy ścieżkowe osobno od trampolinowych, zakładki *Trampolina / DMT* i *Ścieżka* na stronie *Elementy*, ściągawka i podpowiedzi pod kodem dla każdego zapisu, rundak/flik/przerzut w przód/przerzut bokiem/tempo z nazwami, filtry do 4 salt i kierunek „Bok”.
- Każde konto ma sprzęt „Ścieżka”; w profilu przy dodawaniu sprzętu można wybrać zapis ścieżkowy. Wejście i układ na Ścieżce pokazują i przyjmują tylko elementy ścieżkowe.
- Wszystkie dotychczasowe elementy są w zapisie trampolinowym (migracja v8, sprawdzona na kopii produkcji z 2026-11-23).
- Poprawki: „0” za nazwą elementu w oknach wyboru; cotygodniowa kopia nie startowała na baterii.

## Iteracja 2026-11-12 — sprzęty, etap 1 (wdrożona razem z etapem 2)

- *Profil → Na czym skaczę*: lista sprzętów jak miejsca lądowania (nazwa, kolejność, ukrywanie, pomiar czasu). Zapis elementów wybiera się przy dodawaniu; na razie tylko trampolinowy, ścieżkowy oznaczony „wkrótce”. Nowe konto: Trampolina (domyślna) i DMT.
- Wejście ma sprzęt (mały wybór w nagłówku, widoczny przy więcej niż jednym sprzęcie); kolejne wejście dostaje sprzęt poprzedniego. Nazwa sprzętu jest w migawce wejścia. Pole czasu tylko na sprzęcie z pomiarem czasu.
- Układy mają sprzęt (wybór w formularzu, filtr na liście); przy wejściu widać tylko układy jego sprzętu.
- Statystyki, czasy i rekordy osobno na sprzęt, z zapamiętywanym przełącznikiem; to samo u trenera (tylko odczyt). Sprzęt na kartach treningów.
- Migracja v7: wszystkie dotychczasowe wejścia i układy na Trampolinie; sprawdzona na kopii bazy produkcyjnej.

## Świadomie odłożone

- Cele treningowe i grupy klubowe. (Odzyskiwanie konta: prośba z numerem z ekranu logowania, zatwierdzana przez administratora.)
- PWA/offline i synchronizacja, import/eksport, generator kodów i punktacja.
- Monitoring i alerty dla wersji online (HTTPS, `Secure` cookie, SameSite=Strict, kopie bazy i panel admina z weryfikacją dwuetapową są już zrobione — zob. `docs/DEPLOY.md`).
- Automatyczne E2E w CI dla wielu przeglądarek; krytyczne ścieżki wykonano ręcznie w Chromium desktop i 390×844.

## Ważne informacje operacyjne

- Nie uruchamiaj testów na `data/acronote.db`; używaj `:memory:` albo jawnej kopii.
- Spójna kopia sprzed migracji profilu trenera znajduje się w `data/backups/acronote-before-coach-20260925.db`.
- Spójna kopia sprzed dodania konta `trener_demo` znajduje się w `data/backups/acronote-before-demo-coach-20260926.db`.
- Spójna kopia sprzed dodania wielowejściowego treningu demo znajduje się w `data/backups/acronote-before-multi-entry-demo-20260926.db`.
- Link i QR zawierają adres, z którego otwarto aplikację. Przy użyciu na drugim urządzeniu serwer musi być dostępny pod adresem sieciowym zamiast domyślnego `127.0.0.1`.
- Dostęp z telefonu po HTTP jest przeznaczony tylko do krótkich testów w zaufanej sieci prywatnej. Nie przekierowuj portu na routerze i nie wyłączaj zapory.
- Jawne hasło startowe administratora trzeba zmienić przed udostępnieniem aplikacji innym osobom.
