# prompts: Prompt studio

Code: `app/modules/prompts/routes.py`.

| Method | Path                                    | Who               | Body / returns                                         |
| ------ | --------------------------------------- | ----------------- | ------------------------------------------------------ |
| GET    | `/prompts`                              | public            | `{ categories, prompts }` (drafts only for `content.write`) |
| POST   | `/prompts/:id/use`                      | signed in         | counts a copy/open → `{ uses }`                        |
| GET    | `/prompts/:id/file`                     | signed in         | the prompt pack file (PDF / document)                  |
| PUT    | `/admin/prompts/:id`                    | `content.write`   | `Prompt` fields (+ `fileMediaId` after upload) → `Prompt` |
| DELETE | `/admin/prompts/:id`                    | `content.write`   | `{ ok }`                                               |
| POST   | `/admin/prompts/categories`             | `content.write`   | `{ name, emoji }` → 201 `PromptCategory`               |
| DELETE | `/admin/prompts/categories/:id`         | `content.write`   | `{ ok }`; refused while prompts use it                 |

## Rules (`promptProblem`)

Title 5–100; summary 10–240; an existing category; at least one tool (`any`, `chatgpt`, `claude`, `gemini`,
`copilot`, `midjourney`); text prompts ≥ 20 characters (≤ 8000); `pdf`/`doc` need an uploaded file; `link`
needs `https://`; ≤ 8 tags (trimmed, lower-cased, de-duplicated). Category names 2–40 and unique; the id is
`pc_<slug>`.
