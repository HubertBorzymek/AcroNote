# AcroNote — wymagania

## Cel i zakres

AcroNote jest responsywnym, polskojęzycznym dziennikiem treningów akrobatycznych na trampolinie. W pierwszej kolejności ma umożliwiać zawodnikowi szybkie zapisywanie treningów na telefonie, trwałe przechowywanie danych lokalnie oraz wyliczanie statystyk z historycznie zapisanych wykonań.

Dokument rozróżnia wymagania bieżącego produktu od kierunków rozwoju. Faktyczny stan implementacji i weryfikacji znajduje się w [PROGRESS.md](PROGRESS.md).

## Priorytety jakościowe

- **Historyczna niezmienność:** zmiany bieżących elementów, układów i miejsc lądowania nie mogą zmieniać dawnych wykonań.
- **Poprawne statystyki:** obliczenia bazują na migawkach zapisanych czynności, nie na aktualnych szablonach.
- **Mobile first:** najczęstsze czynności muszą być wygodne do wykonania dotykiem bezpośrednio po zejściu z trampoliny.
- **Trwałość i bezpieczeństwo:** dane mają przetrwać restart; hasła nie mogą być przechowywane jawnie; separacja użytkowników musi być egzekwowana przez API.
- **Proste uruchomienie lokalne:** instalacja, tryb deweloperski, build, start i testy są dostępne z głównego katalogu.

## Wymagania funkcjonalne — zakres podstawowy

### Konta i profile

- **ACC-01:** użytkownik może utworzyć konto za pomocą unikalnej nazwy użytkownika i hasła; e-mail nie jest wymagany.
- **ACC-08:** użytkownik może zmienić swoją nazwę (Profil → Bezpieczeństwo) po podaniu obecnego hasła; zasady jak przy rejestracji (unikalna bez względu na wielkość liter); po zmianie loguje się nową nazwą.
- **ACC-02:** użytkownik może się zalogować i wylogować, a sesja jest obsługiwana bezpiecznym ciasteczkiem.
- **ACC-03:** hasło jest przechowywane wyłącznie jako bezpieczny skrót.
- **ACC-04:** każde zapytanie do danych zawodnika jest autoryzowane po stronie serwera i ograniczone do właściwego użytkownika.
- **ACC-05:** po zalogowaniu użytkownik może zmienić hasło.
- **ACC-06:** konto może mieć profil zawodnika, trenera albo oba i przełączać się bez ponownego logowania.
- **ACC-07:** nazwa użytkownika może być imieniem i nazwiskiem ze spacją oraz polskimi znakami, np. `Łukasz Żółć`; typowe spacje z klawiatur mobilnych są normalizowane, a znaki nowej linii i znaki sterujące niedozwolone.

### Własne elementy

- **EL-01:** nowy zawodnik rozpoczyna z pustą listą elementów.
- **EL-02:** element zawiera kod, opcjonalną nazwę, oznaczenie ulubionego. Ukrywania elementów nie ma (usunięte w 0.11.0); dawniej ukryte są znów na liście.
- **EL-03:** element jest na liście użytkownika (lista nie jest globalna). Ten sam kod może wystąpić kilka razy w jednym zapisie, jeśli różni się opcjonalnym opisem (np. `40o` i `40o` „z pleców na plecy”); kod z takim samym opisem (bez względu na wielkość liter, brak opisu też się liczy) jest konfliktem. Statystyki, rekordy i lądowania liczą warianty osobno (według elementu), a „liczba wykonań kodu” razem (od 2026-11-24).
- **EL-04:** użytkownik może tworzyć i edytować elementy oraz wyszukiwać po kodzie lub nazwie.
- **EL-05:** użytkownik może filtrować ulubione. Zapis (trampolina/ścieżka) pokazuje tylko przełącznik, nie nagłówek strony (od 0.11.0).
- **EL-06:** usunięcie elementu nie usuwa jego historycznych wykonań ani nie zmienia statystyk.
- **EL-07:** element utworzony podczas edycji wejścia trafia na stałą listę użytkownika i może zostać od razu wybrany.
- **EL-08:** aplikacja waliduje i interpretuje kod wyłącznie na potrzeby filtrów; nie tworzy globalnego katalogu elementów ani nie dopisuje nazwy automatycznie.
- **EL-09:** kod kończy się `o`, `<` albo `/`; zawiera liczbę ćwiartek od 1 do 12 oraz dokładnie `max(1, floor(ćwiartki / 4))` cyfr opisujących półobroty śrub. Sam znak jest poprawnym kodem elementu bez salta i śruby (0 salt, 0 śrub, bez kierunku; od 2026-11-11): `o` kuczka, `<` rozkroczka, `/` poziomka. Te nazwy aplikacja pokazuje (i wyszukuje), gdy użytkownik nie nadał własnej; nie zapisuje ich. Przy niepełnym salcie (liczba ćwiartek niepodzielna przez 4) przyjmowane są oba zapisy: cyfra na każde zaczęte salto (`700o`, `510o`, `9001<`) albo tylko na całe salta, jak dotąd i jak w tabeli FIG (`70o`, `51o`, `901<`); oba czytają się tak samo w filtrach (1¾ = 1 salto). Żaden ciąg cyfr nie pasuje na dwa sposoby (sprawdzone testem na wszystkich ciągach do 6 cyfr).
- **EL-10:** filtry obejmują liczbę salt, sumę śrub, kierunek wyliczony z parzystości sumy półobrotów oraz pozycję końcową.
- **EL-11:** te same filtry są dostępne na głównej liście oraz podczas wyboru istniejącego elementu do układu i wejścia treningowego.
- **EL-12:** kod spoza notacji (np. `4o`, `40`) można zapisać po potwierdzeniu w oknie „Niepoprawny kod” (Tak/Nie). API przyjmuje go tylko z jawnym `allowNonStandardCode` (albo gdy kod zapisanego elementu się nie zmienia), zapisuje go bez wyliczonych pól, więc filtry salt, śrub, kierunku i pozycji go pomijają. Maksymalnie 20 znaków, bez znaków sterujących.

### Układy

- **ROU-01:** użytkownik może tworzyć dowolną liczbę nazwanych układów z uporządkowaną listą elementów.
- **ROU-02:** nowy układ domyślnie oferuje 10 pozycji, a użytkownik może zmieniać ich liczbę, zawartość i kolejność.
- **ROU-09:** elementy szablonu układu edytuje się jak pozycje w wejściu (od 0.9.0), w zakładce *Układy* i w „Edytuj szablon” przy dodawaniu układu do treningu: dotknięcie zmienia element, przytrzymanie zaznacza (dotknięcie dokłada kolejne), pasek pozwala zduplikować zaznaczone na koniec układu albo je usunąć (z potwierdzeniem), uchwyt po prawej zmienia kolejność.
- **ROU-03:** ten sam element może wystąpić wielokrotnie; ponowne dodanie wymaga potwierdzenia, a duplikaty są wyróżnione w edytorze.
- **ROU-04:** użytkownik może zapisać wykonanie całego układu lub dowolnego spójnego fragmentu.
- **ROU-05:** skład konkretnego wykonania można zmienić bez zmiany szablonu układu.
- **ROU-06:** powtórzenia o różnym składzie są zapisywane jako osobne czynności.
- **ROU-07:** zmiana lub usunięcie aktualnego szablonu nie narusza historii.
- **ROU-08:** szablon można edytować bezpośrednio podczas dodawania układu do treningu; zmiana dotyczy tego szablonu i przyszłych użyć, a nie zapisanych wcześniej migawek.

### Treningi, wejścia i czynności

- **TRN-01:** trening ma edytowalną datę kalendarzową, domyślnie dzisiejszą; wiele treningów tego samego dnia pozostaje odrębnymi obiektami.
- **TRN-02:** trening zawiera dowolną liczbę uporządkowanych wejść, które można później dodawać i edytować.
- **TRN-03:** wejście zawiera dowolną liczbę uporządkowanych czynności: pojedyncze elementy, pełne układy i fragmenty układów.
- **TRN-04:** każda czynność ma własną dodatnią liczbę powtórzeń, początkowo równą 1; wartość można zmieniać przyciskami lub polem liczbowym.
- **TRN-05:** czynności z liczbą powtórzeń mniejszą niż 1 nie są zapisywane.
- **TRN-06:** trening, wejście i czynność można poprawić po zapisaniu, także po długim czasie.
- **TRN-07:** zapis jest potwierdzany dopiero po sukcesie API; błąd zachowuje dane formularza i umożliwia ponowienie.
- **TRN-08:** formularz z niezapisanymi zmianami ostrzega przy nawigacji i, o ile pozwala przeglądarka, przy zamykaniu lub odświeżaniu karty.
- **TRN-09:** dla wykonania nadal istniejącej, niezmienionej wersji układu można skorygować wykonany zakres. Gdy źródłowy szablon usunięto lub zmieniono, aplikacja chroni migawkę i podpowiada usunięcie czynności oraz dodanie elementów pojedynczo.
- **TRN-10:** przy wielu wejściach edytor jednoznacznie pokazuje numer wejścia i sumaryczną liczbę wykonanych elementów; okna wyboru i edycji wskazują numer bieżącego wejścia.
- **TRN-12:** czas wykonania jest opcjonalny i dotyczy jednego wykonania (×1), z dokładnością do 1 ms (maks. 10 min). Można go wpisać dla pojedynczego elementu, całego układu albo fragmentu oraz dla każdego elementu w układzie. Pozycję ×N z czasem trzeba najpierw rozdzielić na N pozycji ×1. Czas jest częścią migawki treningu.
- **TRN-13:** trening może mieć ocenę 1–10 i komentarz. Widzi je wyłącznie zawodnik: API nie zwraca ich trenerowi, administratorowi ani w migawce zgłoszenia, a zapis wykonany przez administratora ich nie zmienia.
- **TRN-14:** wejście zwija się do jednej linii ze streszczeniem; domyślne miejsce lądowania wejścia jest małym wyborem w jego nagłówku.
- **TRN-15:** wejścia zaznacza się przytrzymaniem nagłówka (ok. 0,5 s); w trybie zaznaczania dotknięcie zaznacza kolejne, a pasek na dole pozwala je usunąć (z potwierdzeniem) albo zduplikować. Kopie trafiają na górę jako najnowsze wejścia, takie same jak oryginał (sprzęt, lądowania, elementy, liczby wykonań, oznaczenia „nieukończony”; od 0.10.0), tylko bez czasów.
- **TRN-16:** nieukończony jest **element**, nie wejście (od 0.8.0): pole „Nieukończony” przy pojedynczym elemencie i „nie wyszedł” przy każdym elemencie układu lub połączenia. Nieukończony przy ×N znaczy, że element nie wyszedł w każdym z N wykonań (N nieudanych prób; pozostałe elementy układu/połączenia liczą się jako wykonane N razy; od 0.9.0). Zaznaczenie przy ×N pyta: „We wszystkich (×N)” albo „W jednym: rozdziel na ×(N−1) i ×1”; przy ×1 z nieudanym elementem liczbę wykonań można później zwiększyć. Duplikaty wejść i pozycji przejmują oznaczenie (od 0.10.0); „kolejne wykonanie na czas” nie. Nieukończony element w środku układu lub połączenia jest dozwolony — żółte ostrzeżenie, kolejne elementy liczą się jako wykonane. Wejście jest nieukończone, gdy ma nieukończony element (wartość wyliczana przy zapisie). Oznaczenie jest spokojne (szaroniebieskie, przerywane, bez czerwieni). Elementy liczą się normalnie, a każdy nieukończony to jedna nieudana próba. W statystykach: „ukończone X z Y” (wejścia), przełącznik „Tylko ukończone wejścia”, „udane X z Y” przy elemencie oraz podział udane/nieudane na wykresie (STA-11). Bez rankingu skuteczności („Najpewniejsze elementy” usunięte w 0.11.0).
- **TRN-17:** okna wyboru elementu i układu nie zaznaczają pola wyszukiwania (klawiatura pojawia się dopiero po stuknięciu). Główny przycisk zapisu to „Zapisz i kontynuuj” (po prawej); po nim pojawia się „Zapisano.”, które znika po ok. 3 s.
- **TRN-18:** pozycje (czynności) wewnątrz jednego wejścia zaznacza się przytrzymaniem (ok. 0,5 s); w trybie zaznaczania dotknięcie dokłada lub zdejmuje kolejne pozycje tego wejścia. Pasek na dole: „Wykonania” (jedna liczba dla wszystkich; pozycje z czasem są pomijane z komunikatem), „Lądowanie” (dla pozycji, a w układzie dla każdego jego elementu), „Duplikuj” (kopie na końcu wejścia, bez czasów) i „Usuń” (z potwierdzeniem). Po zmianie wykonań lub lądowania zaznaczenie zostaje (od 0.7.0).
- **TRN-19:** kolejność pozycji w wejściu zmienia się przeciąganiem za uchwyt po prawej stronie wiersza, tylko w obrębie tego wejścia; uchwyt działa też z klawiatury. W trybie zaznaczania uchwyty są ukryte (od 0.7.0).
- **TRN-20:** połączenie (od 0.8.0): zaznaczone pojedyncze elementy (lub inne połączenia) łączy przycisk „Połącz” w jedną pozycję w miejscu pierwszej z nich. Wejście może mieć dowolnie wiele połączeń, każde z własną liczbą wykonań (różne liczby → ×1 z komunikatem); układów nie da się łączyć. Połączenie ma czas całości i czasy elementów jak układ, kolejność elementów zmienia się uchwytem, „Rozłącz na pojedyncze” przywraca osobne pozycje, a „Zapisz jako układ” tworzy układ na sprzęt wejścia i zamienia to wykonanie w pełne wykonanie nowego układu. Połączenia działają na wszystkich sprzętach. Elementy połączeń liczą się w statystykach jak elementy układów, ale połączenie nie jest układem ani fragmentem; statystyki pokazują liczbę połączeń, a rekordy czasu połączenia rozpoznają je po kodach w kolejności.
- **TRN-21:** element w dodanej pozycji można zmienić bez usuwania jej (od 0.10.0): „Zmień element” w oknie edycji pojedynczego elementu, a w połączeniu dotknięcie kodu zmienia tylko to miejsce. Wybór obejmuje elementy w zapisie sprzętu wejścia. Zostają liczba wykonań, lądowanie, czas, oznaczenie i kolejność. Wykonania układu nie mają tej opcji (zmienia się szablon).
- **TRN-22:** trening nazywa się „Trening”, bez numeru (od 0.10.0). Przytrzymanie karty na liście zaznacza trening (bez podpowiedzi na ekranie od 0.11.0), dotknięcie dokłada kolejne; „Zmień nazwę” na pasku działa dla jednego zaznaczonego, przy kilku jest nieaktywne z komunikatem. Nazwa ma do 60 znaków, pusta przywraca „Trening”. Zmienia ją tylko właściciel; trener ją widzi.
- **TRN-23:** (od 0.11.1) karta treningu na liście nie pokazuje osobnej liczby wejść z lewej; jej opis łamie się tylko całymi częściami. Liczba treningów przy dacie pojawia się tylko, gdy tego dnia był więcej niż jeden. Tak samo na liście u trenera.
- **TRN-11:** edytor pokazuje najnowsze wejścia na górze i umieszcza tam przycisk dodawania. Domyślnie widocznych jest pięć ostatnich wejść; starsze można odsłaniać po pięć, pokazać wszystkie, zwijać po pięć lub wrócić do samych pięciu ostatnich.

### Miejsca lądowania

- **EXE-01:** użytkownik otrzymuje miejsca lądowania „Siatka”, „Materac” i „Gąbki”.
- **EXE-02:** użytkownik może dodawać własne miejsca, zmieniać ich nazwy i kolejność oraz je ukrywać.
- **EXE-03:** domyślne miejsce wejścia jest kopiowane do nowo dodanej czynności, ale późniejsza zmiana wejścia nie modyfikuje tej czynności.
- **EXE-04:** miejsce czynności można nadpisać. W układzie i połączeniu wybiera się lądowanie ostatniego elementu, a elementy przed nim aplikacja ustawia na „Siatka” (sprzęt trampolinowy: trampolina, DMT) albo „Ścieżka” (sprzęt ścieżkowy) — przy dodaniu układu, połączeniu, zmianie zakresu i przestawieniu elementów. Każdy element można potem ręcznie zmienić; zwykły ponowny zapis nie zmienia dawnych migawek (od 0.8.0).
- **EXE-07:** każde konto ma miejsca „Siatka” i „Ścieżka”; nie da się ich przemianować ani usunąć (można ukryć). Migracja v10 dodała brakujące, a usunięte przywróciła jako ukryte.
- **EXE-05:** zmiana nazwy lub usunięcie miejsca nie zmienia zapisanej historii.
- **EXE-06:** statystyki pokazują rozkład miejsc lądowania łącznie i dla wybranego kodu, uwzględniając osobno elementy wewnątrz układów.

### Migawki historyczne

- **HIS-01:** wykonanie układu zapisuje niezależną migawkę rzeczywistej zawartości: kody i nazwy elementów, kolejność oraz miejsca lądowania.
- **HIS-02:** migawka zachowuje także źródłowy układ, jego nazwę i wybrany zakres z chwili zapisu.
- **HIS-03:** zmiany nazwy lub składu układu, kolejności pozycji oraz kodu lub nazwy elementu nie aktualizują dawnych migawek.
- **HIS-04:** ręczna edycja historycznej czynności zmienia wyłącznie tę czynność i jej statystyki.
- **HIS-05:** wartości domyślne są kopiowane w chwili tworzenia, a nie przechowywane jako dynamiczne zależności.

### Statystyki i historia

- **STA-01:** podsumowanie treningu pokazuje liczbę wejść, łączną liczbę elementów, liczbę wykonań każdego kodu, pełne układy i fragmenty.
- **STA-02:** statystyki dzienne sumują wszystkie odrębne treningi z tej samej daty.
- **STA-03:** podsumowania tygodniowe i miesięczne obejmują wejścia, elementy, poszczególne kody i wykonane układy.
- **STA-04:** historia elementu prezentuje wykonania w treningach oraz agregację tygodniową i miesięczną.
- **STA-05:** wykresy przedstawiają w czasie wybrany element, liczbę wejść i łączną liczbę elementów.
- **STA-06:** element zapisany osobno i w układzie jest liczony w obu miejscach; każde wystąpienie powtarzającego się kodu w układzie jest liczone.
- **STA-07:** fragment z `n` elementami wykonany `r` razy zwiększa sumę elementów o `n × r`.
- **STA-08:** układ nie jest doliczany drugi raz obok jego elementów do łącznej liczby elementów.
- **STA-09:** pełne wykonania zgodne z zapisaną wersją są rozróżniane od pełnych wykonań zmodyfikowanych i fragmentów.
- **STA-10:** statystyki są przeliczane z aktualnej treści historycznych czynności po ich świadomej edycji.
- **STA-11:** (od 0.11.0) wykres słupkowy na kolejne treningi: wysokość to wszystkie próby wybranego elementu (albo wszystkich elementów), dolna pełna część to udane, górna pusta to nieudane. Dwa treningi z jednego dnia to dwa słupki; przy wybranym elemencie widać tylko treningi, w których był. Dotknięcie słupka pokazuje dokładny opis pod wykresem.
- **STA-12:** (od 0.11.0) średnia liczba elementów na trening i na wejście w wybranym okresie oraz wykres średniej na wejście w ostatnich 8 tygodniach lub 12 miesiącach. Średnia to suma elementów podzielona przez liczbę wejść (treningów); puste treningi się nie liczą, a przy wybranym elemencie liczą się tylko treningi z nim.
- **STA-13:** (od 0.11.0) oceny treningów: średnia, mediana i liczba ocen oraz średnia w każdy dzień tygodnia. Bez wariancji i odchyleń. Widzi je tylko zawodnik; API trenera ich nie zwraca.
- **UI-VER:** (od 0.11.2) otwarta stara wersja aplikacji rozpoznaje, że serwer ma inną. Zaraz po otwarciu, zanim użytkownik czegokolwiek dotknie, odświeża się sama (raz na daną wersję serwera); w innym razie pokazuje na górze komunikat z przyciskiem „Odśwież”, a przy niezapisanych zmianach prosi najpierw o zapis.
- **UI-MSG:** (od 0.11.0) komunikaty informacyjne są na górze ekranu, na dole zostają tylko rzeczy do klikania. Potwierdzenia znikają same (co najmniej 4 s, w edytorze treningu 3–6 s), błędy czekają na dotknięcie.

### Sprzęty: trampolina, DMT, ścieżka (ustalone 2026-11-11)

Ustalenia z użytkownikiem; zrealizowane w dwóch etapach (opis w `WORKLOG.md`): etap 1 (sprzęty) 2026-11-12, etap 2 (katalog ścieżkowy, sprzęt „Ścieżka”) 2026-11-23, wdrożone razem jako 0.5.0.

- Zasady elementów, lądowań i połączeń zależą wyłącznie od kategorii sprzętu (zapis trampolinowy albo ścieżkowy), nie od samego sprzętu.
- **APP-01:** profil ma listę sprzętów „Na czym skaczę”, edytowalną jak miejsca lądowania: nazwa, kolejność, ukrywanie, pomiar czasu. Pierwszy widoczny sprzęt z góry jest domyślny. Nowe konto dostaje „Trampolina” (domyślna, z czasem, jak dotąd), „DMT” i „Ścieżka” (obie bez czasu); istniejące konta dostały je w migracjach v7 i v8. Musi zostać co najmniej jeden widoczny sprzęt.
- **APP-02:** przy dodawaniu sprzętu wybiera się katalog elementów (*trampolinowy* albo *ścieżkowy*) — później nie da się go zmienić — oraz to, czy mierzy się czas (to można zmieniać). Domyślnie: Trampolina — katalog trampolinowy, z czasem; DMT — katalog trampolinowy, bez czasu; Ścieżka — katalog ścieżkowy, bez czasu.
- **APP-03:** sprzęt jest cechą wejścia. Pierwsze wejście treningu dostaje sprzęt domyślny, każde kolejne sprzęt poprzedniego wejścia. Zmiana sprzętu to mały wybór w nagłówku wejścia, jak miejsce lądowania; przy jednym widocznym sprzęcie wybór się nie pokazuje. Jeden trening może łączyć wejścia na różnych sprzętach.
- **APP-04:** wejście pokazuje elementy z katalogu swojego sprzętu i układy przypisane do tego sprzętu. Pole czasu pojawia się tylko dla sprzętu z pomiarem czasu.
- **APP-05:** nazwa i rodzaj sprzętu są częścią migawki wejścia: zmiana nazwy lub usunięcie sprzętu nie zmienia dawnych treningów.
- **APP-06:** statystyki, rekordy czasu i rozkład lądowań liczą się osobno dla każdego sprzętu (przełącznik w statystykach, zapamiętywany na urządzeniu; jest też „Wszystkie sprzęty”). Filtr działa po identyfikatorze sprzętu, więc zmiana nazwy nie dzieli statystyk. Salto w tył na trampolinie i na ścieżce to osobne liczby.
- **APP-07:** układ ma przypisany sprzęt; liczba elementów pozostaje dowolna (np. podejście DMT z 2 elementów, przebieg na ścieżce z 8).
- **APP-08:** dwa osobne katalogi elementów: *trampolina i DMT* (zapis liczbowy FIG, jak dotąd) oraz *ścieżka* (symbole FIG). Elementów nie konwertuje się między katalogami; ten sam kod może istnieć w obu. Strona *Elementy* ma przełącznik katalogu. Na razie DMT używa dokładnie zapisu trampolinowego (bez `4–o`). Strona *Elementy* ma zakładki *Trampolina / DMT* i *Ścieżka*, gdy użytkownik ma widoczny sprzęt ścieżkowy albo elementy ścieżkowe. Element nie zmienia zapisu po dodaniu. Wejście i układ przyjmują tylko elementy w zapisie swojego sprzętu (sprawdza API); sprzętu z innym zapisem nie da się wybrać dla wejścia lub układu, który ma już elementy.
- **APP-09:** zapis ścieżkowy: jedna cyfra na salto (liczba półśrub w tym salcie), pozycja `o`, `<`, `/` (opcjonalna przy elementach ze śrubą), kropka przed = przód (`.0o`, `.1`), kropka po = tył ze śrubą (`1.`, `2.`), bez kropki = tył (`0o`, `00/`, `22o`), `x` na końcu = bok (`0ox`). Spacje są pomijane (`0 0 /` = `00/`). Elementy specjalne z nazwami zwyczajowymi: `(` rundak, `F` flik, `H` przerzut w przód, `X` przerzut bokiem, `^` tempo. Kod spoza notacji można dodać po potwierdzeniu, jak w katalogu trampolinowym.
- **APP-10:** historia: wszystkie istniejące wejścia, treningi i układy dostają sprzęt „Trampolina”; wszystkie istniejące elementy trafiają do katalogu trampolinowego.
- **APP-11:** trener (tylko odczyt) widzi u zawodnika ten sam podział: sprzęt przy wejściach, katalogi elementów i statystyki z przełącznikiem sprzętu. Nie dostaje żadnych nowych operacji zapisu.
- Punktacja i trudność pozostają poza zakresem.

### Interfejs

- **UI-01:** interfejs jest po polsku, responsywny i projektowany przede wszystkim dla telefonu.
- **UI-02:** przyciski, liczniki i pola mają wygodne cele dotykowe i czytelne odstępy.
- **UI-03:** główna nawigacja obejmuje treningi/kalendarz, elementy, układy, statystyki oraz profil/ustawienia.
- **UI-04:** użytkownik może szybko wrócić do edytowanego wejścia i sprawnie dodawać elementy.
- **UI-05:** interfejs pozostaje funkcjonalny na komputerze; nie wymaga instalacji PWA.
- **UI-06:** użytkownik może wybrać jasny lub ciemny motyw; wybór jest zapamiętywany lokalnie, a zielony pozostaje kolorem głównym.

### Administracja

- **ADM-01:** dostęp do panelu wynika z roli zweryfikowanej po stronie API.
- **ADM-02:** administrator nie zakłada kont, nie ustawia haseł i nie wchodzi na cudze konto. Zmienia nazwę i rolę konta, miękko usuwa i odzyskuje konto, zatwierdza albo odrzuca prośby o reset hasła.
- **ADM-03:** administrator może przeglądać elementy, układy i treningi konta oraz usuwać lub odzyskiwać elementy i układy; usunięcie treningu wymaga ostrzeżenia, ponieważ jest nieodwracalne.
- **ADM-04:** administrator nigdy nie otrzymuje aktualnego hasła, skrótu hasła ani tokenu sesji; reset hasła unieważnia istniejące sesje użytkownika.
- **ADM-06:** panel administratora jest w publicznej aplikacji i wymaga weryfikacji dwuetapowej (TOTP, 10 jednorazowych kodów zapasowych przechowywanych jako skróty). Sesja po haśle pozwala tylko wpisać kod; 5 błędnych kodów kończy logowanie; kod nie działa drugi raz.
- **ADM-07:** reset hasła: użytkownik wysyła prośbę i dostaje numer; nowe hasło może ustawić tylko przeglądarka, która wysłała prośbę (ciasteczko `HttpOnly`), i tylko po zatwierdzeniu przez administratora. Jedna aktywna prośba na konto, prośba ważna 72 h, zgoda 24 h i jednorazowa; ustawienie hasła unieważnia wszystkie sesje.
- **ADM-05:** aktywny administrator nie może odebrać roli ani usunąć samemu sobie z poziomu panelu.

## Wymagania techniczne i operacyjne

- **OPS-01:** stos: React + TypeScript + Vite, Fastify + TypeScript oraz lokalny SQLite.
- **OPS-02:** projekt jest monorepo npm workspaces i nie wymaga zewnętrznego serwera bazy danych.
- **OPS-03:** `npm install` instaluje zależności, `npm run dev` uruchamia frontend i API, `npm run build` buduje całość, `npm start` uruchamia build, a `npm test` uruchamia testy.
- **OPS-04:** migracje i utworzenie pliku bazy wykonują się automatycznie.
- **OPS-05:** `start.bat` uruchamia aplikację na Windowsie albo informuje o konieczności instalacji zależności.
- **OPS-06:** serwer domyślnie nasłuchuje wyłącznie na adresie lokalnym.
- **OPS-07:** plik bazy znajduje się poza `node_modules` i katalogami tymczasowymi; baza, sekrety, artefakty builda i zależności nie trafiają do Git.
- **OPS-08:** mechanizm danych demonstracyjnych jest opcjonalny, jawnie uruchamiany i nie nadpisuje istniejących danych.
- **OPS-09:** docelowe środowisko serwerowe musi udostępniać Node.js oraz trwały zapis pliku SQLite; statyczny hosting bez procesu Node.js nie wystarczy.

## Profile trenerów i połączenia

- Konto może przełączać się między osobnym interfejsem zawodnika i trenera bez ponownego logowania.
- Zawodnik może mieć dowolną liczbę równorzędnych trenerów, a trener dowolną liczbę zawodników.
- Zawodnik może odłączyć trenera, co natychmiast odbiera dostęp; po połączeniu trener widzi całą historię.
- Użytkownik może wyłączyć i ponownie aktywować profil trenera. Wyłączenie natychmiast wstrzymuje dostęp, ale nie usuwa relacji z zawodnikami.
- Obie strony mogą inicjować zaproszenie linkiem, QR lub krótkim kodem, lecz zawodnik zawsze świadomie zatwierdza dostęp.
- Zaproszenia wygasają, a próby kodów są limitowane; sam link nie przyznaje dostępu.
- Zaimplementowany zakres nie obejmuje pomocy w odzyskiwaniu konta, komentarzy, celów ani grup klubowych.

## Poza bieżącym zakresem

Do przyszłego rozwoju pozostają: PWA, tryb offline i synchronizacja, import/eksport, kluby i grupy, komentarze trenerów, cele, notatki, generator oraz pełna interpretacja kodów, punktacja i trudność, analiza prób nieudanych, zaawansowane filtry statystyk i kompletne odzyskiwanie konta.

Nie należy tworzyć dla tych funkcji rozbudowanej infrastruktury przed ukończeniem i zweryfikowaniem podstawowego dziennika.
