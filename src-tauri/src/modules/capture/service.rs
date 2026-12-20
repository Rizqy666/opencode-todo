use std::time::Duration;

use base64::Engine as _;
use tokio::process::Command;

use crate::core::error::AppError;

async fn run_powershell(
    script: &str,
    timeout_secs: u64,
) -> Result<(bool, String, String), AppError> {
    let mut command = Command::new("powershell.exe");
    command.args([
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-Command",
        script,
    ]);
    let output = tokio::time::timeout(Duration::from_secs(timeout_secs), command.output())
        .await
        .map_err(|_| AppError::Io("perintah Windows timeout".to_string()))?
        .map_err(|e| AppError::Io(format!("gagal menjalankan PowerShell: {e}")))?;
    Ok((
        output.status.success(),
        String::from_utf8_lossy(&output.stdout).to_string(),
        String::from_utf8_lossy(&output.stderr).to_string(),
    ))
}

pub async fn capture_screen() -> Result<String, AppError> {
    let stamp = std::process::id();
    let path = std::env::temp_dir().join(format!("opencode-todo-shot-{stamp}.png"));
    let path_text = path.to_string_lossy().replace('\'', "''");
    let script = format!(
        "Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; \
         $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; \
         $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height; \
         $g = [System.Drawing.Graphics]::FromImage($bmp); \
         $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size); \
         $bmp.Save('{path_text}', [System.Drawing.Imaging.ImageFormat]::Png); \
         $g.Dispose(); $bmp.Dispose(); Write-Output 'ok'"
    );
    let (ok, stdout, stderr) = run_powershell(&script, 20).await?;
    if !ok || !path.is_file() {
        let detail = if stderr.trim().is_empty() {
            stdout
        } else {
            stderr
        };
        return Err(AppError::Io(format!(
            "gagal menangkap layar: {}",
            detail.trim()
        )));
    }
    let bytes = std::fs::read(&path).map_err(|e| AppError::Io(e.to_string()))?;
    let _ = std::fs::remove_file(&path);
    if bytes.len() > 12 * 1024 * 1024 {
        return Err(AppError::Invalid(
            "hasil tangkapan layar terlalu besar".to_string(),
        ));
    }
    let encoded = base64::engine::general_purpose::STANDARD.encode(bytes);
    Ok(format!("data:image/png;base64,{encoded}"))
}

pub async fn ocr_data_uri(data_uri: &str) -> Result<String, AppError> {
    let prefix = "data:image/png;base64,";
    let encoded = data_uri
        .strip_prefix(prefix)
        .ok_or_else(|| AppError::Invalid("format gambar harus PNG data URL".to_string()))?;
    if encoded.len() > 16 * 1024 * 1024 {
        return Err(AppError::Invalid(
            "gambar terlalu besar untuk OCR".to_string(),
        ));
    }
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(encoded)
        .map_err(|_| AppError::Invalid("data gambar tidak valid".to_string()))?;
    let stamp = std::process::id();
    let path = std::env::temp_dir().join(format!("opencode-todo-ocr-{stamp}.png"));
    std::fs::write(&path, bytes)?;
    let path_text = path.to_string_lossy().replace('\'', "''");
    let template = r#"$ErrorActionPreference='Stop';
Add-Type -AssemblyName System.Runtime.WindowsRuntime;
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0];
function Await($WinRtTask, $ResultType) {
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType);
  $netTask = $asTask.Invoke($null, @($WinRtTask));
  $netTask.Wait(-1) | Out-Null;
  $netTask.Result
};
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8;
[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null;
[Windows.Graphics.Imaging.BitmapDecoder,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null;
[Windows.Storage.StorageFile,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null;
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync('__PATH__')) ([Windows.Storage.StorageFile]);
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream]);
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder]);
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap]);
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages();
if (-not $engine) { [Console]::Error.WriteLine('OCR engine tidak tersedia'); exit 2 };
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult]);
Write-Output $result.Text"#;
    let script = template.replace("__PATH__", &path_text);
    let result = run_powershell(&script, 30).await;
    let _ = std::fs::remove_file(&path);
    let (ok, stdout, stderr) = result?;
    if !ok {
        return Err(AppError::Io(format!("OCR gagal: {}", stderr.trim())));
    }
    Ok(stdout.trim().to_string())
}

pub async fn capture_voice() -> Result<String, AppError> {
    let script = "Add-Type -AssemblyName System.Speech; \
        [Console]::OutputEncoding = [System.Text.Encoding]::UTF8; \
        try { \
          $r = New-Object System.Speech.Recognition.SpeechRecognitionEngine; \
          $r.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar)); \
          $r.SetInputToDefaultAudioDevice(); \
          $result = $r.Recognize([TimeSpan]::FromSeconds(7)); \
          if ($result) { Write-Output $result.Text } else { [Console]::Error.WriteLine('tidak ada suara dikenali'); exit 2 } \
        } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }";
    let (ok, stdout, stderr) = run_powershell(script, 18).await?;
    if !ok {
        let detail = if stderr.trim().is_empty() {
            "tidak ada suara dikenali"
        } else {
            stderr.trim()
        };
        return Err(AppError::Io(format!("input suara gagal: {detail}")));
    }
    let text = stdout.trim().to_string();
    if text.is_empty() {
        return Err(AppError::Invalid("tidak ada suara dikenali".to_string()));
    }
    Ok(text)
}
