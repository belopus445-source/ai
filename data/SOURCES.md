# Настоящие датасеты в NEUROFORGE (зеркала)

Файлы ниже скачаны из открытых репозиториев GitHub и лежат здесь, чтобы кнопка
«Скачать датапак» отдавала **реальные данные** без интернета. В exe-режиме, если
зеркала нет, приложение тянет оригинал с raw.githubusercontent.com (нужен интернет).

| id в GUI | файл | строк | источник | лицензия |
|---|---|---|---|---|
| alpaca | alpaca_en.json | 52 002 | https://github.com/tatsu-lab/stanford_alpaca | CC BY-NC 4.0 (DATA_LICENSE) |
| gsm8k | gsm8k_train.jsonl | 7 473 | https://github.com/openai/grade-school-math | MIT |
| lawru | ru_law_corpus.jsonl | 400 фрагментов (по 1200 симв.) | https://github.com/lawful-good-project/law-ru-dataset (sud_resh_txt_sample_1000.csv) | см. репозиторий источника |
| rualpaca | ru_turbo_alpaca.jsonl | 15 000 (сэмпл из 29 822) | https://huggingface.co/datasets/IlyaGusev/ru_turbo_alpaca (скачан воркфлоу .github/workflows/fetch-dataset.yml через GitHub Actions) | см. карточку HF: данные на выходах gpt-3.5-turbo — проверь ограничения OpenAI ToS перед коммерческим использованием |

Лицензии оригиналов продублированы: LICENSE_alpaca.txt, LICENSE_gsm8k.txt.

Форматы после загрузки приводятся к общей схеме приложения:
- alpaca → {instruction, input, output}
- gsm8k → {question, thought (шаги до ####), answer (после ####)}
- lawru → {id, lang, source, text} (корпус для предобучения/конспектов)

Синтетический генератор v2 (js/dataset.js) остаётся источником «Синтетика» —
он офлайн и покрывает типы, которых нет в открытых наборах (vision-сцены,
траектории робота, аудио-транскрипты, мультиязычные параллели).
