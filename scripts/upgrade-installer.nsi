; One file that moves an existing YuE2 Studio (any earlier version, original or
; Italian) to this Italian build without touching the user's data: it runs the
; real installer in update mode, which overwrites the program in the folder it
; is already installed in and never runs the old uninstaller.
;
; Built by scripts/build-upgrade-installer.ps1:
;   makensis /DVERSION=<ver> /DSETUP=<setup.exe> /DOUTFILE=<out.exe> /DICON=<icon.ico> upgrade-installer.nsi

Unicode true
!include "LogicLib.nsh"
SetCompress off ; the setup inside is already compressed
RequestExecutionLevel user
SilentInstall silent
Name "YuE2 Studio ${VERSION} (italiano)"
Caption "Aggiornamento di YuE2 Studio ${VERSION}"
OutFile "${OUTFILE}"
Icon "${ICON}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "YuE2 Studio"
VIAddVersionKey "FileDescription" "Aggiornamento di YuE2 Studio ${VERSION} (italiano)"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "YuE2 Studio"

!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\YuE2 Studio"

Section
  ReadRegStr $1 HKCU "${UNINSTKEY}" "DisplayVersion"
  ReadRegStr $2 HKCU "${UNINSTKEY}" "InstallLocation"
  ${If} $1 == ""
    ReadRegStr $1 HKLM "${UNINSTKEY}" "DisplayVersion"
    ReadRegStr $2 HKLM "${UNINSTKEY}" "InstallLocation"
  ${EndIf}

  ${If} $1 == ""
    MessageBox MB_YESNO|MB_ICONQUESTION|MB_TOPMOST|MB_SETFOREGROUND "Non ho trovato YuE2 Studio installato su questo PC.$\n$\nSe usi la versione portatile (cartella estratta da uno zip), non proseguire: ti serve lo zip portatile, in cui spostare le cartelle data e webview-data della vecchia.$\n$\nVuoi installare YuE2 Studio ${VERSION} come nuova installazione?" IDYES fresh
    Quit
    fresh:
    InitPluginsDir
    SetOutPath $PLUGINSDIR
    File "/oname=setup.exe" "${SETUP}"
    ExecWait '"$PLUGINSDIR\setup.exe"' $0
    SetOutPath $TEMP
    Quit
  ${EndIf}

  MessageBox MB_OKCANCEL|MB_ICONINFORMATION|MB_TOPMOST|MB_SETFOREGROUND "YuE2 Studio $1 è installato in $2.$\n$\nVerrà aggiornato alla versione ${VERSION} in italiano. Brani, libreria, modelli e impostazioni restano dove sono.$\n$\nSe lo studio è aperto verrà chiuso e poi riaperto." IDOK upgrade
  Quit
  upgrade:

  InitPluginsDir
  SetOutPath $PLUGINSDIR
  File "/oname=setup.exe" "${SETUP}"
  ; /P: no questions, only progress. /UPDATE: keep the install folder, never
  ; uninstall the old version first. /R: start the studio again at the end.
  ExecWait '"$PLUGINSDIR\setup.exe" /P /UPDATE /R' $0
  SetOutPath $TEMP

  ${If} $0 <> 0
    MessageBox MB_ICONSTOP|MB_TOPMOST|MB_SETFOREGROUND "L'aggiornamento non è riuscito (codice $0). I tuoi dati non sono stati toccati: riprova dopo aver chiuso YuE2 Studio."
    Quit
  ${EndIf}
  MessageBox MB_ICONINFORMATION|MB_TOPMOST|MB_SETFOREGROUND "YuE2 Studio è aggiornato alla versione ${VERSION}.$\n$\nSe l'interfaccia è in inglese: Settings → Language → Italiano.$\nI prossimi aggiornamenti in italiano arriveranno da soli dentro lo studio."
SectionEnd
