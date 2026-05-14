# Aurex

## Overview

Aurex adalah centralized financial market infrastructure service yang menyediakan data dan utilitas terkait currency, cryptocurrency, dan asset pricing melalui REST API dan realtime WebSocket.

Project ini dirancang sebagai reusable internal/external service yang dapat digunakan oleh banyak aplikasi sekaligus, sehingga seluruh logic perhitungan kurs, konversi asset, market data, dan historical pricing tetap konsisten dalam satu source of truth.

Aurex tidak hanya berfungsi sebagai currency converter biasa, tetapi sebagai market data abstraction layer yang menghubungkan berbagai provider eksternal seperti crypto exchange, forex API, maupun commodity pricing provider ke dalam satu sistem yang terstandardisasi, scalable, dan cache-friendly.

---

## Goals

### Primary Goals

- Menyediakan centralized exchange rate service
- Menjadi single source of truth untuk financial conversion
- Mengurangi duplicate logic antar aplikasi
- Menjaga konsistensi kurs dan perhitungan asset
- Menyediakan realtime market updates
- Mendukung multi-provider market data integration
- Mempermudah scaling financial-related services

---

## Supported Assets

### Fiat Currency

Contoh: USD, IDR, EUR, SGD, JPY

### Cryptocurrency

Contoh: BTC, ETH, SOL, USDT, BNB

### Precious Metals

Planned: Gold, Silver, Platinum

### Future Expansion

Potential: Stocks, ETFs, Commodities, Bonds, Market sentiment analytics

---

## Core Features

### Currency Conversion

```http
GET /convert?from=USD&to=IDR&amount=100
```

Response:

```json
{
  "from": "USD",
  "to": "IDR",
  "amount": 100,
  "result": 1650000
}
```

### Exchange Rates

```http
GET /rates/USD
```

### Historical Market Data

```http
GET /history/BTC?range=30D
```

### Realtime Market Updates

Menggunakan WebSocket untuk:

- realtime ticker
- market updates
- price alerts
- volatility events

### Provider Abstraction Layer

Aurex tidak langsung mengekspos provider eksternal ke client.

Semua data market diambil melalui provider abstraction layer sehingga:

- provider dapat diganti kapan saja
- fallback provider memungkinkan
- struktur data tetap konsisten

Contoh provider:

- Coingecko
- Binance
- ExchangeRate API
- Metal price providers

---

## Architecture Philosophy

### Centralized Financial Logic

Semua logic terkait kurs, konversi, formatting, rounding, dan pricing ditempatkan dalam satu service terpusat. Hal ini bertujuan untuk:

- mencegah inkonsistensi antar aplikasi
- mengurangi duplicated calculation logic
- mempermudah maintenance

### Realtime + Cached Infrastructure

Aurex menggunakan kombinasi REST API, WebSocket, Redis caching, dan scheduled synchronization untuk menjaga performa, efisiensi provider API, dan low latency access.

---

## Planned Architecture

```
Apps / Clients
       │
       ▼
    Aurex API
       │
 ┌───────────────┐
 │ REST API      │
 │ WebSocket     │
 │ Scheduler     │
 │ Cache Layer   │
 └───────────────┘
       │
       ▼
 Provider Abstraction
       │
 ┌───────────────┐
 │ Coingecko     │
 │ Binance       │
 │ Forex APIs    │
 │ Metals APIs   │
 └───────────────┘
```

---

## Tech Stack

| Layer              | Technology                      |
| ------------------ | ------------------------------- |
| **Backend**        | NestJS                          |
| **Database**       | PostgreSQL + Drizzle ORM        |
| **Cache**          | BullMQ, Redis (ioredis)         |
| **Realtime**       | WebSocket / Socket.IO (planned) |
| **Scheduler**      | @nestjs/schedule                |
| **HTTP Client**    | axios / @nestjs/axios           |
| **Validation**     | class-validator, zod            |
| **Infrastructure** | Docker, Nginx                   |

---

## Development Principles

- Modular architecture
- Provider abstraction
- Aggressive caching
- Realtime-first mindset
- Scalable service design
- Consistent financial calculations
- Future-ready multi-asset infrastructure

---

## Long-Term Vision

> Aurex ditujukan untuk berkembang menjadi **unified market intelligence and asset pricing infrastructure** yang dapat digunakan oleh fintech apps, crypto dashboard, ecommerce platform, accounting systems, portfolio tracker, trading tools, dan internal business services dengan fokus pada consistency, scalability, realtime data, maintainability, dan extensibility.
