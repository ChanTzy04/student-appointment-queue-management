# Style Guide: PARSU Student Appointment and Queue Management System

This guide describes the styles used in the current React application. It is based on [`client/src/index.css`](../client/src/index.css).

## Colors

| Token | HEX | Use |
|---|---|---|
| Primary navy | `#102A43` | Main headings, primary buttons, and branding |
| Action blue | `#1976B9` | Links, active controls, and secondary actions |
| Page background | `#F4F7FA` | Main page background |
| Surface | `#FFFFFF` | Cards, forms, and table backgrounds |
| Main text | `#223548` | Body text |
| Muted text | `#617487` | Supporting text and labels |
| Success | `#247A55` | Success messages and confirmed states |
| Error | `#A93434` | Errors and cancelled states |
| Warning | `#A85B00` | Pending states and warnings |
| Border | `#D9E3EC` | Card, table, and control borders |
| Focus outline | `#F3B63F` | Visible keyboard focus |
| Card shadow | `rgba(16, 42, 67, 0.08)` | Subtle depth on cards and panels |

Soft status backgrounds are green `#E9F6EF`, red `#FFF0F0`, and blue `#E8F3FB`. Pending appointments use a pale yellow background.

## Typography

- Font family: `Arial, Helvetica, sans-serif`.
- Body text: `15px` with a `1.55` line height; `14px` on very small screens.
- Headings use bold navy text and scale down on smaller screens.
- Labels are bold and placed above their inputs.
- Muted text is used for hints and secondary information.

## Components

- **Primary button:** Navy background with white, bold text. Use for the main action, such as submitting an appointment request.
- **Secondary button:** Pale gray-blue background, navy text, and a light border. Use for actions such as cancelling a form.
- **Inputs and selects:** Full-width white controls with a light border, rounded corners, and visible labels. The purpose field is a multi-line text area.
- **Cards and panels:** White surface, light border, rounded corners, and a subtle shadow.
- **Appointment status:** A compact pill with a status-specific background and text color. The app displays pending, confirmed, serving, completed, and cancelled statuses.
- **Error message:** Pale red background, red left border, and red text; show it near the top of the relevant form or page.
- **Success message:** Pale green background, green left border, and green text.
- **Keyboard focus:** A visible yellow outline is shown around focused controls.
- **Login role tabs:** Student and Staff tabs use a blue underline and navy text for the selected role.

## Responsive layout

- At widths of `760px` and below, the header and form controls wrap into a single-column layout, and buttons become full width where appropriate.
- At widths of `460px` and below, the body text and login card padding are reduced for small screens.
- The appointment table can scroll horizontally on narrow screens so its columns remain readable.

## CSS custom properties

These are the main design tokens from [`client/src/index.css`](../client/src/index.css):

```css
:root {
  --color-primary: #102a43;
  --color-action: #1976b9;
  --color-bg: #f4f7fa;
  --color-surface: #ffffff;
  --color-text: #223548;
  --color-success: #247a55;
  --color-error: #a93434;
  --color-border: #d9e3ec;
  --color-muted: #617487;
  --color-warning: #a85b00;
  --color-blue-soft: #e8f3fb;
  --color-green-soft: #e9f6ef;
  --color-red-soft: #fff0f0;
  --radius: 8px;
  --shadow: 0 10px 28px rgba(16, 42, 67, 0.08);
  --font-heading: Arial, Helvetica, sans-serif;
  --font-body: Arial, Helvetica, sans-serif;
}
```
