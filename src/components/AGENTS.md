# App Store shell structure

- App Store shell layout is CSS on shared markup, never a second copy: form dialogs use `FormDialogContent` (full-screen view under `html.app-native`), header back target comes from `app-back.ts`, sign-out lives on Mitt konto, and file downloads go through `deliverFile` (phone share sheet in the shell) — so a field added on the web appears in the app automatically; web and home-screen web app stay unchanged.
