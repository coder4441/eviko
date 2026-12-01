!macro customInit
  ; O'rnatishdan oldin ishlab turgan eski EVIKO POS jarayonini to'xtatish
  nsExec::Exec 'taskkill /F /IM "EVIKO POS.exe"'
  nsExec::Exec 'taskkill /F /IM "SMART POS.exe"'
  Sleep 1000
!macroend

!macro customInstall
  ; Asosiy "EVIKO POS" desktop yorlig'ini electron-builder o'zi yaratadi (createDesktopShortcut).
  ; Bu yerda faqat eski (rebrand'gacha) "SMART POS" yorlig'ini tozalaymiz — ekranda
  ; ikkita yorliq qolmasligi uchun (eski buzuq yorliq SMART POS V2.exe ga ishora qilardi).
  Delete "$DESKTOP\SMART POS.lnk"
  ; Sof Online rejim uchun alohida yorliq yaratish
  CreateShortCut "$DESKTOP\EVIKO POS Online.lnk" "$INSTDIR\EVIKO POS.exe" "--online" "$INSTDIR\resources\assets\icon.ico"
  CreateShortCut "$SMPROGRAMS\EVIKO POS Online.lnk" "$INSTDIR\EVIKO POS.exe" "--online" "$INSTDIR\resources\assets\icon.ico"
!macroend

!macro customUnInstall
  ; O'chirishda eski yorliq qoldig'ini ham tozalaymiz
  Delete "$DESKTOP\SMART POS.lnk"
  Delete "$DESKTOP\EVIKO POS Online.lnk"
  Delete "$SMPROGRAMS\EVIKO POS Online.lnk"
!macroend
