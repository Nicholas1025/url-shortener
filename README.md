# URL Shortener

A full-stack URL shortener built with **Next.js** (frontend), **PHP** (backend API), and **MySQL** via XAMPP.

![Main Page](MainPage.png)

The app features a dark-themed UI with:
- **Hero section** — headline and a single input field to paste any long URL
- **Result card** — shows the generated short link (e.g. `short.me/o05frs`) with a one-click Copy button
- **Your links** — history list of every link you've shortened, with the website favicon, short code, original URL, click count, and time since creation. Each row has a Copy, Visit, and Delete button
- All data is saved to the browser's `localStorage` so your history persists across page refreshes

---

## Prerequisites

- [XAMPP](https://www.apachefriends.org/) (Apache + MySQL)
- [Node.js](https://nodejs.org/) v18+

---

## Setup

### 1. Database

1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. Open **phpMyAdmin** at `http://localhost/phpmyadmin`.
3. Click **Import**, choose `database/schema.sql`, and run it.  
   This creates the `url_shortener` database and `urls` table.

### 2. Backend (PHP)

Copy or symlink the `backend/` folder into XAMPP's htdocs:

**Option A — Copy**
```
xcopy /E /I backend "C:\xampp\htdocs\url-shortener\backend"
```

**Option B — Symlink (run as Administrator)**
```
mklink /D "C:\xampp\htdocs\url-shortener\backend" "%CD%\backend"
```

The PHP API will be served at `http://localhost/url-shortener/backend/`.

> If your MySQL password is not empty, edit `backend/db.php` and update the `$pass` variable.

### 3. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Usage

1. Paste any long URL into the input field and click **Shorten**.
2. The result card appears instantly with your short link — click **Copy** to copy it.
3. Paste the short link in any browser — it automatically redirects to the original URL.
4. Your link history is shown below the form. You can copy, visit, or delete any entry.

---

## Project Structure

```
url-shortener/
├── backend/          # PHP API (deploy to XAMPP htdocs)
│   ├── db.php        # MySQL PDO connection
│   ├── shorten.php   # POST — generate short code & save to DB
│   ├── redirect.php  # GET  — look up code, 301 redirect, increment click count
│   └── .htaccess     # Rewrites /r/{code} → redirect.php?code={code}
├── database/
│   └── schema.sql    # CREATE DATABASE + urls table
├── frontend/         # Next.js app (TypeScript + Tailwind)
│   └── app/
│       ├── page.tsx      # Main UI — form, result card, history list
│       ├── layout.tsx    # Root layout + metadata
│       └── globals.css   # Full custom CSS (dark theme, animations)
├── MainPage.png      # App screenshot
└── README.md
```

---

## API Reference

### `POST /url-shortener/backend/shorten.php`

Accepts a JSON body and returns a short code + full short URL.

**Request body**
```json
{ "url": "https://example.com/very/long/url" }
```

**Response 200**
```json
{ "short_code": "o05frs", "short_url": "http://localhost/url-shortener/backend/r/o05frs" }
```

**Response 400**
```json
{ "error": "Invalid URL — must start with http:// or https://" }
```

### `GET /url-shortener/backend/r/{code}`

Redirects (HTTP 301) to the original URL and increments the click counter.  
Returns `404` JSON if the code is not found.
