---
title: "Manage Projects & History"
description: "View, resume, rename, back up, and delete past presentation projects in Banana Slides."
---

# Manage Projects & History

Every presentation created in Banana Slides is stored as an isolated project containing its topic prompt, structured outline, per-slide visual descriptions, uploaded reference materials, generated slide image versions, and export history. Click **History** in the top navigation bar to view and manage all presentations linked to your account or local workspace.

## Project Lifecycle & Multi-User Isolation

When running on the hosted cloud deployment ([bananaslides.app](https://bananaslides.app/)) or a self-hosted instance with Google Sign-In enabled, projects are strictly scoped to your authenticated user profile. Switching devices and signing into the same account restores your full project list, slide assets, and completed export files automatically.

Each project card in **History** displays:

- **Project title & creation timestamp** so recurring weekly or quarterly decks stay easy to distinguish.
- **Current workflow stage** (Outline, Descriptions, or Slide Preview), allowing you to resume immediately where you stopped.
- **Page count & preview thumbnail** of the cover slide once visuals have been generated.

## Continue Editing a Project

Click any project card to jump directly back into that project's active workspace:

- Projects still in **Outline** or **Description** stages open in their respective editors so you can continue refining copy without losing unsaved structure.
- Projects with rendered slides open in **Slide Preview**, where you can trigger single-slide edits, paint a **Region Inpainting** mask, inspect earlier image versions, or download new PPTX/PDF exports.

## Rename a Project

Giving projects clear, descriptive names is strongly recommended because **Editable PPTX (Beta)** and **Standard PPTX** exports derive their downloaded filename from the project title.

1. Hover over the project title on any card in **History** (or in the workspace header).
2. Click the edit pencil icon when it appears.
3. Type the updated name (for example, `Q1-2027-Board-Review`) and press **Ctrl+Enter** to save or **Esc** to cancel.

## Back Up Before Deleting

Because deletion permanently removes database metadata and stored slide files, consider exporting a lightweight backup first whenever you might reuse a deck's structure later:

- Open the project and export its **Markdown Outline** (see [Import & Export Format](/features/import-export)) so you can re-import the storyline in seconds into a fresh project with a different visual theme.
- Download finished **PPTX** or **PDF** deliverables from the **Export Tasks** panel on the Slide Preview page.

## Managing Export Files & Freeing Storage

Exported archives (PPTX, Editable PPTX, PDF, image ZIPs, and MP4 narration videos) are scoped per project inside the **Export Tasks** panel:

- Delete individual obsolete export files inside a project to reclaim server or R2 disk space without deleting the project's outline or slides.
- Clicking **Clear** inside a project's Export Tasks panel removes only completed or failed export records for that specific project and never touches history from other projects.

## Delete Projects

- **Delete one project:** Click the trash/delete icon on the project card and confirm in the modal dialog.
- **Delete multiple projects:** Check the selection boxes on several project cards and click **Batch Delete** to clean up drafts in one pass.

::: warning Permanent Action
Project deletion is permanent and cannot be undone. All outline entries, per-slide descriptions, uploaded project-scoped materials, generated slide image versions, and stored export archives belonging to that project are permanently removed.
:::

## Troubleshooting Restored Projects

- **Project list looks empty after switching browsers:** Confirm you signed in with the same Google account used when creating the deck. On local Docker or Desktop installs, verify your backend is pointing to the same data directory (`DATA_DIR` / database volume).
- **Previous export task shows `TASK_INTERRUPTED`:** Background export jobs run in-process and do not survive a server restart; click the `×` button to dismiss the interrupted entry and start a fresh export (cached Editable PPTX data is reused automatically where available).
