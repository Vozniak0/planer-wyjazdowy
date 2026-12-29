# Planer Wyjazdowy

Minimalistyczna aplikacja webowa **mobile-first** do wspólnego planowania wyjazdów (PWA, Light / Dark Mode), zbudowana w **Next.js 16 (App Router)** z backendem **Supabase (Postgres, Auth, Anonymous Sign-Ins, Realtime)**.

## Funkcje

1. **Harmonogram** — zakładki dni, oś czasu z godzinami w `Space Mono`, lokalizacja i notatki.
2. **Wydatki** — podział po równo lub niestandardowe kwoty, automatyczne wyliczanie minimalnej liczby przelewów i oznaczanie jako spłacone.
3. **Ankiety** — głosowanie jednokrotnego/wielokrotnego wyboru, paski postępu, zamykanie ankiety.
4. **Listy** — kategorie (np. „Do zabrania”, „Zakupy”), szybkie dodawanie inline, przypisywanie osób.
5. **Tabele** — elastyczne mini-tabele w stylu Notion z kolumnami typu `tekst`, `checkbox`, `osoba`.
6. **Notatki** — przypięte i zwykłe notatki współdzielone dla grupy.

## Konta, prywatność i dostęp

- **Strona główna (`/`)** nie wyświetla cudzych wyjazdów ani danych demo domyślnie.
- **Tworzenie wyjazdów** wymaga zalogowanego konta (e-mail + hasło).
- **Dołączanie jako gość** przez link/kod (`/join/[code]`) wykorzystuje Supabase Anonymous Sign-Ins — gość może później przypisać swoje konto i zachować wszystkie dołączone wyjazdy.
- **Uprawnienia**: wszyscy uczestnicy edytują treść modułów; ustawienia wyjazdu, reset kodu zaproszenia, usuwanie uczestników i usuwanie wyjazdu należą wyłącznie do właściciela.

## Uruchomienie lokalne

```bash
npm install
npm run dev
```

Bez pliku `.env.local` aplikacja uruchamia się w lokalnym trybie demo (`localStorage`), a przykładowy wyjazd **Mazury 2026** jest dostępny pod linkiem **„Otwórz demo”** (kod `DEMO26`).

## Konfiguracja Supabase

1. Utwórz projekt na [supabase.com](https://supabase.com).
2. W **SQL Editor** uruchom kolejno migracje:
   - `supabase/migrations/001_init.sql`
   - `supabase/migrations/002_auth_rls.sql`
3. W **Authentication → Providers** włącz:
   - **Email**
   - **Anonymous Sign-Ins** (wymagane dla gości dołączających przez kod/link)
4. Skopiuj `.env.example` do `.env.local` i uzupełnij zmienne:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```

## Wdrożenie na Vercel

1. Wypchnij repozytorium na GitHuba (`main`).
2. Zaimportuj repozytorium na [vercel.com/new](https://vercel.com/new).
3. Dodaj zmienne środowiskowe `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Po pierwszym deployu ustaw adres aplikacji Vercel w Supabase (*Authentication → URL Configuration → Site URL* oraz *Redirect URLs*).
