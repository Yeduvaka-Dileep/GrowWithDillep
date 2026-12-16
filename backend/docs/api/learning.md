# learning: lessons, files and uploads

Code: `app/modules/learning/`.

## Opening a lesson

| Method | Path                                  | Returns                                                                         |
| ------ | ------------------------------------- | ------------------------------------------------------------------------------- |
| GET    | `/learn/:slug/lessons/:lessonId`      | 200 `{ canOpen, state, kind, isProtected, canDownload, canPrint, text, fileUrl, downloadUrl, youtubeId, watermark }` or 403 `{ canOpen: false, state, lockedReason: "buy" \| "renew" }` |
| GET    | `/files/:token`                       | the file (inline, or as a download when the link allows it)                     |

- Access is checked **on every open** (preview lessons are open to everyone).
- `fileUrl` / `downloadUrl` are **signed links valid for 5 minutes**, never storage paths.
- **Free resources:** signed-in learners may download (not articles) and print PDFs, documents, images and articles.
- **Paid courses:** `isProtected: true`, no download, and a `watermark` (email, phone) for the viewer. In
  production paid video should be served as encrypted HLS and documents as page images (see
  BACKEND_ARCHITECTURE §8); locally the original is streamed inline.

- **YouTube lessons:** `youtubeId` instead of `fileUrl`, no download. The access check hides the video from people
  without access, but whoever may watch it can find it on YouTube: upload the file for content that must stay
  private.

## Saved lessons ("Save to my account", paid courses)

| Method | Path                    | Body / returns                                   |
| ------ | ----------------------- | ------------------------------------------------ |
| GET    | `/me/downloads`         | `SavedDownload[]`                                |
| POST   | `/me/downloads`         | `{ courseId, lessonId }` → 201 `SavedDownload`   |
| DELETE | `/me/downloads/:id`     | `{ ok }`                                         |

Saving needs current access; a saved lesson opens only while access lasts (the open check above).

## Uploads (admin)

| Method | Path                     | Permission                     | Body / returns                                                |
| ------ | ------------------------ | ------------------------------ | ------------------------------------------------------------- |
| POST   | `/admin/media`           | `content.write` or `site.write` | multipart `file`, optional `public=1` for site pictures → 201 `MediaAsset` |
| GET    | `/admin/media`           | `content.view` or `site.write`  | `MediaAsset[]` (latest 500)                                   |
| GET    | `/media/:id/preview`     | public                         | public pictures only (site images, avatars, covers)           |

**Upload rules:** any format; the kind follows the extension. Limits: video 4 GB, audio 500 MB, PDF 200 MB,
documents 100 MB, images 20 MB, other files 500 MB. **Refused:** programs and scripts (exe, msi, bat, cmd, com,
scr, ps1, vbs, sh, apk, dll, jar, js, mjs, php), **SVG and HTML**, files without an extension, empty files.
Files are stored outside the web root (`STORAGE_DIR`; S3/R2 in production) and served with
`Content-Security-Policy: sandbox`.
