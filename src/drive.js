import { DEFAULT_DRIVE_FOLDERS, CHAPTER_DRIVE_FOLDERS, subjectIdOf } from "./syllabus.js";

/**
 * Extracts a Google Drive file or folder ID from any common Drive URL,
 * or returns null if the URL isn't a Google Drive link.
 */
export function parseDriveUrl(rawUrl) {
  const input = (rawUrl || "").trim();
  if (!input) return null;

  // Accept direct file IDs (alphanumeric, -, _ of length >= 20)
  if (/^[A-Za-z0-9_-]{20,}$/.test(input)) {
    return { kind: "file", id: input, url: `https://drive.google.com/file/d/${input}/view`, previewUrl: `https://drive.google.com/file/d/${input}/preview` };
  }

  let parsed;
  try {
    parsed = new URL(input.startsWith("http") ? input : `https://${input}`);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const isGoogleDrive = host.includes("drive.google.com") || host.includes("docs.google.com");

  if (isGoogleDrive) {
    // Folder URL: /drive/folders/<ID> or /drive/u/0/folders/<ID>
    const folderMatch = parsed.pathname.match(/\/folders\/([A-Za-z0-9_-]+)/);
    if (folderMatch) {
      const id = folderMatch[1];
      return {
        kind: "folder",
        id,
        url: `https://drive.google.com/drive/folders/${id}`,
        previewUrl: null
      };
    }

    // File URL: /file/d/<ID>/view or /document/d/<ID>/edit
    const fileMatch = parsed.pathname.match(/\/(?:file|document|presentation|spreadsheets)\/d\/([A-Za-z0-9_-]+)/);
    if (fileMatch) {
      const id = fileMatch[1];
      return {
        kind: "file",
        id,
        url: input,
        previewUrl: `https://drive.google.com/file/d/${id}/preview`
      };
    }

    // Legacy ?id=<ID>
    const qId = parsed.searchParams.get("id");
    if (qId && /^[A-Za-z0-9_-]+$/.test(qId)) {
      return {
        kind: "file",
        id: qId,
        url: `https://drive.google.com/file/d/${qId}/view`,
        previewUrl: `https://drive.google.com/file/d/${qId}/preview`
      };
    }
  }

  // Generic external link (e.g., Notion, PDF URL, OneDrive, etc.)
  return {
    kind: "link",
    id: "",
    url: parsed.toString(),
    previewUrl: parsed.pathname.toLowerCase().endsWith(".pdf") ? parsed.toString() : null
  };
}

export function getRootDriveFolderUrl(customFolders = {}) {
  const id = customFolders.root || DEFAULT_DRIVE_FOLDERS.root;
  return id ? `https://drive.google.com/drive/folders/${id}` : "https://drive.google.com";
}

export function getSubjectDriveFolderUrl(chapterOrSubjectId, customFolders = {}) {
  const sid = DEFAULT_DRIVE_FOLDERS[chapterOrSubjectId] ? chapterOrSubjectId : subjectIdOf(chapterOrSubjectId);
  const id = (customFolders && customFolders[sid]) || DEFAULT_DRIVE_FOLDERS[sid] || DEFAULT_DRIVE_FOLDERS.root;
  return id ? `https://drive.google.com/drive/folders/${id}` : "https://drive.google.com";
}

export function getChapterDriveFolder(chapterId, customFolders = {}) {
  const entry = CHAPTER_DRIVE_FOLDERS[chapterId];
  if (entry && entry.id) {
    return {
      url: `https://drive.google.com/drive/folders/${entry.id}`,
      name: entry.name
    };
  }
  return {
    url: getSubjectDriveFolderUrl(chapterId, customFolders),
    name: ""
  };
}
