# Meowments
### Meowments
— это фотогалерея в память о моём любимом коте Финике. В ней собраны фотографии из его жизни: детство, любовь к коробкам, учёба вместе со мной и смешные выходки. Снимки можно фильтровать по категориям, открывать по отдельности и комментировать без регистрации.

### [Открыть](https://d5dgkqee9vahmqqjhq9d.sive1a5y.apigw.yandexcloud.net/)

В футере отображаются версия фронтенда, версия бэкенда и ID реплики, которая ответила на запрос при открытии страницы.

### Стек

| Часть | Технологии |
| --- | --- |
| Фронтенд | React, TypeScript, Vite, CSS Modules |
| Бэкенд | Python 3.13, FastAPI, YDB SDK |
| Данные | Yandex Object Storage для фотографий и статических файлов, Serverless YDB для комментариев и счётчика маршрутизации |
| Облако | Yandex API Gateway, Cloud Functions, Serverless Containers, Container Registry |
| Развёртывание | PowerShell, Yandex CLI, Docker |

### Архитектура развёртывания

API Gateway предоставляет один публичный HTTPS-адрес. Он раздаёт сайт из одного приватного бакета, снимки и манифест по `/gallery/*` из другого, а запросы `/api/*` передаёт функции-маршрутизатору.

```mermaid
flowchart LR
    browser["Браузер"]
    subgraph cloud["Yandex Cloud"]
        gateway["API Gateway"]
        site["Object Storage<br/>Бакет сайта"]
        photos["Object Storage<br/>Бакет фотографий"]
        router["Cloud Functions<br/>Маршрутизатор"]
        a["Cloud Functions<br/>Реплика A"]
        b["Serverless Containers<br/>Реплика B"]
        registry["Container Registry"]
        db[("Serverless YDB")]
    end

    browser -->|HTTPS| gateway
    gateway -->|HTML и статические файлы| site
    gateway -->|Манифест и фотографии| photos
    gateway -->|API| router
    router --> a
    router --> b
    router -->|Счётчик| db
    a -->|Комментарии| db
    b -->|Комментарии| db
    b -.->|Загрузка образа| registry
```

Обе реплики запускают один бэкенд и используют общую базу, маршрутизатор обновляет счётчик в транзакции YDB и выбирает A или B по очереди, реплики и маршрутизатор приватные, шлюз и маршрутизатор вызывают функции и контейнеры с правами сервисных аккаунтов

Схема базы хранится в [`database/schema.yql`](database/schema.yql), маршруты шлюза — в [`infrastructure/api-gateway.yaml`](infrastructure/api-gateway.yaml).

### Развёртывание и проверка

1. **Serverless YDB.** Создать базу для комментариев и счётчика маршрутизации. [Скрипт инициализации](scripts/init-database.ps1) создаёт таблицы и регистрирует фотографии.
2. **Cloud Functions, Serverless Containers и Container Registry.** Опубликовать реплику A и маршрутизатор как функции, а реплику B — как контейнер. Образ реплики B хранится в реестре
   [Скрипт для функций](scripts/deploy-functions.ps1)

   [Скрипт для контейнера](scripts/deploy-containers.ps1)
   
3. **Object Storage.** Загрузить собранный сайт в один бакет, а фотографии и манифест — в другой.
4. **API Gateway.** Подключить оба бакета и маршрутизатор по [спецификации шлюза](infrastructure/api-gateway.yaml). Служебный HTTPS-адрес шлюза ведёт на галерею
