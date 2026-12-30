; The Windows installer. build.sh passes FILES (the folder to install), OUT and VERSION.
Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"
!define NAME "Jacket or Run"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\JacketOrRun"
Name "فرار از پزشکیان"
OutFile "${OUT}"
; For this user alone, so Windows asks for no administrator.
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\${NAME}"
BrandingText " "
InstallDirRegKey HKCU "${KEY}" "InstallLocation"
!ifndef QUICK
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!else
SetCompress off
!endif
ManifestDPIAware true
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "FileDescription" "${NAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "See the licenses folder"
; The Persian lines stand between two invisible marks that keep their order right to left.
!define MUI_ICON "${FILES}\resources\app\icon.ico"
!define MUI_UNICON "${FILES}\resources\app\icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "${SIDE}"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "${SIDE}"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_BITMAP "${HEAD}"
!define MUI_HEADERIMAGE_BITMAP_RTL "${HEAD}"
!define MUI_HEADERIMAGE_UNBITMAP "${HEAD}"
!define MUI_HEADERIMAGE_UNBITMAP_RTL "${HEAD}"
!define MUI_ABORTWARNING
!define MUI_ABORTWARNING_TEXT "‫از نصب بازی منصرف شدی؟‬"
!define MUI_WELCOMEPAGE_TITLE "‫نصب «فرار از پزشکیان»‬"
!define MUI_WELCOMEPAGE_TEXT "‫یک شب یخ‌زده، یک بخاری گازی،‬$\r$\n‫و بازرسی که پشت در ایستاده.‬$\r$\n$\r$\n‫بازی کامل داخل همین فایل است‬$\r$\n‫و بعد از نصب، اینترنت نمی‌خواهد.‬$\r$\n$\r$\n‫با ماوس و صفحه‌کلید بازی می‌شود،‬$\r$\n‫با دستهٔ PS4 و PS5 هم.‬"
!define MUI_PAGE_HEADER_TEXT "‫بازی کجا نصب شود؟‬"
!define MUI_PAGE_HEADER_SUBTEXT "‫اگر نمی‌دانی، همین پوشه خوب است.‬"
!define MUI_DIRECTORYPAGE_TEXT_TOP "‫بازی در پوشهٔ زیر نصب می‌شود. برای جای دیگر، «مرور» را بزن.‬"
!define MUI_DIRECTORYPAGE_TEXT_DESTINATION "‫پوشهٔ نصب‬"
!define MUI_INSTFILESPAGE_FINISHHEADER_TEXT "‫بازی نصب شد‬"
!define MUI_INSTFILESPAGE_FINISHHEADER_SUBTEXT "‫همه چیز سر جایش است.‬"
!define MUI_FINISHPAGE_TITLE "‫کافشنت را بپوش!‬"
!define MUI_FINISHPAGE_TEXT "‫بازی نصب شد و میان‌برش روی دسکتاپ است.‬$\r$\n$\r$\n‫کلید F11 بازی را از تمام‌صفحه بیرون می‌آورد.‬"
!define MUI_FINISHPAGE_RUN_TEXT "‫بازی همین حالا اجرا شود‬"
!define MUI_FINISHPAGE_BUTTON "پایان"
!define MUI_UNCONFIRMPAGE_TEXT_TOP "‫بازی از این کامپیوتر پاک می‌شود. ذخیره‌هایت می‌ماند.‬"
!define MUI_FINISHPAGE_RUN "$INSTDIR\JacketOrRun.exe"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Farsi"
LangString ^SetupCaption ${LANG_FARSI} "نصب فرار از پزشکیان"
LangString ^UninstallCaption ${LANG_FARSI} "حذف فرار از پزشکیان"
LangString ^NextBtn ${LANG_FARSI} "بعدی"
LangString ^BackBtn ${LANG_FARSI} "قبلی"
LangString ^CancelBtn ${LANG_FARSI} "انصراف"
LangString ^InstallBtn ${LANG_FARSI} "نصب"
LangString ^UninstallBtn ${LANG_FARSI} "حذف"
LangString ^BrowseBtn ${LANG_FARSI} "مرور"
LangString ^CloseBtn ${LANG_FARSI} "بستن"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "این بازی ویندوز ۶۴ بیتی می‌خواهد."
    Abort
  ${EndIf}
FunctionEnd

Section
  ; Nothing of an older edition of the game stays behind.
  RMDir /r "$INSTDIR\resources\app\game"
  SetOutPath "$INSTDIR"
  File /r "${FILES}\*.*"
  CreateShortCut "$SMPROGRAMS\فرار از پزشکیان.lnk" "$INSTDIR\JacketOrRun.exe" "" "$INSTDIR\resources\app\icon.ico"
  CreateShortCut "$DESKTOP\فرار از پزشکیان.lnk" "$INSTDIR\JacketOrRun.exe" "" "$INSTDIR\resources\app\icon.ico"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "فرار از پزشکیان (${NAME})"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\resources\app\icon.ico"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

; Saves live in %APPDATA%\Jacket or Run and stay, in case the player comes back.
; The list names what was installed, so nothing else in a chosen folder is touched.
Section "Uninstall"
  Delete "$SMPROGRAMS\فرار از پزشکیان.lnk"
  Delete "$DESKTOP\فرار از پزشکیان.lnk"
  !include "${LIST}"
  Delete "$INSTDIR\uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
