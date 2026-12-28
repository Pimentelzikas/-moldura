Unicode true
!include MUI2.nsh
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\Moldura"
Name "Moldura"
OutFile "dist\Moldura-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Moldura"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Moldura.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir a Moldura"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
Section
  nsExec::Exec 'taskkill /IM Moldura.exe /F'
  Sleep 600
  RMDir /r "$INSTDIR\resources\app"
  SetOutPath "$INSTDIR"
  File /r "dist\Moldura\*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$SMPROGRAMS\Moldura.lnk" "$INSTDIR\Moldura.exe"
  CreateShortcut "$DESKTOP\Moldura.lnk" "$INSTDIR\Moldura.exe"
  WriteRegStr HKCU "${UN}" "DisplayName" "Moldura"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "0.2.0"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\Moldura.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
  WriteRegDWORD HKCU "${UN}" "NoRepair" 1
SectionEnd
Section Uninstall
  nsExec::Exec 'taskkill /IM Moldura.exe /F'
  Sleep 600
  Delete "$SMPROGRAMS\Moldura.lnk"
  Delete "$DESKTOP\Moldura.lnk"
  DeleteRegKey HKCU "${UN}"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "app.moldura.desktop"
  RMDir /r "$INSTDIR"
SectionEnd
