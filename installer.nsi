Unicode true
!include MUI2.nsh
!include FileFunc.nsh
!ifndef VERSION
  !define VERSION "0.0.0"
!endif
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
; Pede para o app fechar sozinho (assim ele devolve a barra e os ícones) e só depois força.
!macro FecharMoldura
  IfFileExists "$INSTDIR\Moldura.exe" 0 +3
  Exec '"$INSTDIR\Moldura.exe" --sair'
  Sleep 2500
  nsExec::Exec 'taskkill /IM Moldura.exe /F'
  Sleep 800
!macroend
Section
  !insertmacro FecharMoldura
  RMDir /r "$INSTDIR\resources\app"
  SetOutPath "$INSTDIR"
  File /r "dist\Moldura\*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$SMPROGRAMS\Moldura.lnk" "$INSTDIR\Moldura.exe"
  CreateShortcut "$DESKTOP\Moldura.lnk" "$INSTDIR\Moldura.exe"
  WriteRegStr HKCU "${UN}" "DisplayName" "Moldura"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\Moldura.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
  WriteRegDWORD HKCU "${UN}" "NoRepair" 1
SectionEnd
; Atualização automática: instala sem janelas (/S) e reabre o app.
Function .onInstSuccess
  IfSilent 0 fim
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/ABRIR" $1
  IfErrors +3
  Exec '"$INSTDIR\Moldura.exe"'
  Goto fim
  ClearErrors
  ${GetOptions} $0 "/OCULTO" $1
  IfErrors fim
  Exec '"$INSTDIR\Moldura.exe" --oculto'
  fim:
FunctionEnd
Section Uninstall
  !insertmacro FecharMoldura
  Delete "$SMPROGRAMS\Moldura.lnk"
  Delete "$DESKTOP\Moldura.lnk"
  DeleteRegKey HKCU "${UN}"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "app.moldura.desktop"
  RMDir /r "$INSTDIR"
SectionEnd
