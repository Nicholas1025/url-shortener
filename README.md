# URL Shortener

A full-stack URL shortener built with **Next.js** (frontend), **PHP** (backend API), and **MySQL** via XAMPP.

## Prerequisites

- [XAMPP](https://www.apachefriends.org/) (Apache + MySQL)
- [Node.js](https://nodejs.org/) v18+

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

## Usage

1. Paste any long URL into the input field and click **Shorten**.
2. Copy the generated short link.
3. Visit the short link in your browser — it redirects to the original URL.

## Project Structure

```
url-shortener/
├── backend/          # PHP API (deploy to XAMPP htdocs)
│   ├── db.php        # MySQL PDO connection
│   ├── shorten.php   # POST — generate short code
│   ├── redirect.php  # GET  — redirect to original URL
│   └── .htaccess     # Rewrites /r/{code} to redirect.php
├── database/
│   └── schema.sql    # MySQL schema
├── frontend/         # Next.js app
│   └── app/
│       └── page.tsx  # Main UI
└── README.md
```

## API

### `POST /url-shortener/backend/shorten.php`

**Request body**
```json
{ "url": "https://example.com/very/long/url" }
```

**Response (200)**
```json
{ "short_code": "JXie23", "short_url": "http://localhost/url-shortener/backend/r/JXie23" }
```

**Response (400)**
```json
{ "error": "Invalid URL — must start with http:// or https://" }
```

### `GET /url-shortener/backend/r/{code}`

Redirects (301) to the original URL, or returns `404` if the code is unknown.
