# =====================================================================
#  Petit serveur local (aucune installation nécessaire, Windows).
#  Lancer :  powershell -ExecutionPolicy Bypass -File serve.ps1
#  Puis ouvrir http://localhost:5173  —  Ctrl+C pour arrêter.
#  (Ou double-cliquer sur LANCER-LE-SITE.cmd.)
#  Une ancienne version :  ... -File serve.ps1 -Dossier "..\ANCIENNES-VERSIONS\2-livre-premiere-version"
# =====================================================================
param([int]$Port = 5173, [string]$Dossier = "")

$root = if ($Dossier) { (Resolve-Path $Dossier).Path.TrimEnd("\") } else { $PSScriptRoot }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Calage tourne sur http://localhost:$Port  (Ctrl+C pour arreter)"

$types = @{
  ".html" = "text/html; charset=utf-8"; ".css" = "text/css; charset=utf-8"; ".js" = "text/javascript; charset=utf-8"
  ".json" = "application/json"; ".svg" = "image/svg+xml"; ".png" = "image/png"; ".jpg" = "image/jpeg"; ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"; ".avif" = "image/avif"; ".gif" = "image/gif"; ".mp4" = "video/mp4"; ".webm" = "video/webm"
  ".woff2" = "font/woff2"; ".ico" = "image/x-icon"; ".pdf" = "application/pdf"; ".txt" = "text/plain; charset=utf-8"
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $res = $ctx.Response
    try {
      $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
      if ($path.EndsWith("/")) { $path += "index.html" }
      $file = [System.IO.Path]::GetFullPath((Join-Path $root $path.TrimStart("/")))
      if (-not $file.StartsWith($root) -or -not (Test-Path -LiteralPath $file -PathType Leaf)) {
        $res.StatusCode = 404
        $file = Join-Path $root "404.html"
      }
      $ext = [System.IO.Path]::GetExtension($file).ToLower()
      $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { "application/octet-stream" }
      $res.Headers.Add("Cache-Control", "no-cache")
      [byte[]]$bytes = [System.IO.File]::ReadAllBytes($file)
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
      Write-Host "Erreur : $($_.Exception.Message)"
    } finally {
      $res.Close()
    }
  }
} finally { $listener.Stop() }
