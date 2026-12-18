# Диаграмма классов фронтенд-логики — W1

```mermaid
classDiagram
    class Application {
      +int id
      +string title
      +Status status
    }

    class ApplicationList {
      +Application[] items
      +getAll()
      +getById(id)
    }

    class ApplicationFilter {
      +Status selectedStatus
      +apply(items)
    }

    class FilterSummary {
      +Status filter
      +int count
      +Application[] results
    }

    class Status {
      <<enumeration>>
      NEW
      DONE
    }

    ApplicationList "1" o-- "0..*" Application : содержит
    Application --> Status : status
    ApplicationFilter ..> Application : фильтрует
    ApplicationFilter --> Status : selectedStatus
    FilterSummary o-- "0..*" Application : results
    ApplicationFilter ..> FilterSummary : формирует
```

## Пояснение
- `Application` — основная сущность заявки. Обязательные поля: `id`, `title`, `status`.
- `Status` — перечисление допустимых статусов W1: `NEW`, `DONE`.
- `ApplicationList` хранит набор заявок и предоставляет получение списка/записи по id.
- `ApplicationFilter` отбирает записи по выбранному статусу.
- `FilterSummary` содержит фильтр, количество результатов и сами отобранные записи.

Контроль: для записей `(1, Заявка №1, NEW)`, `(2, Заявка №2, DONE)`, `(3, Заявка №3, NEW)` вызов фильтра со статусом `NEW` возвращает id `1` и `3`.
