param(
  [string]$Address = '192.168.1.202'
)

$parsedAddress = $null
if (-not [System.Net.IPAddress]::TryParse($Address, [ref]$parsedAddress) -or $parsedAddress.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) {
  throw 'Indica un indirizzo IPv4 valido, ad esempio 192.168.1.202.'
}

$certDirectory = Join-Path $PSScriptRoot 'data\https'
New-Item -ItemType Directory -Path $certDirectory -Force | Out-Null
$pfxPath = Join-Path $certDirectory 'lume-server.pfx'
$cerPath = Join-Path $certDirectory 'lume-server.cer'

$certificate = New-SelfSignedCertificate `
  -Type SSLServerAuthentication `
  -Subject "CN=$Address" `
  -CertStoreLocation 'Cert:\CurrentUser\My' `
  -KeyAlgorithm RSA `
  -KeyLength 2048 `
  -KeyExportPolicy Exportable `
  -KeyUsage DigitalSignature, KeyEncipherment `
  -NotAfter (Get-Date).AddYears(2) `
  -TextExtension @("2.5.29.17={text}IPAddress=$Address")

$passwordBytes = New-Object byte[] 32
$random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try { $random.GetBytes($passwordBytes) } finally { $random.Dispose() }
$pfxPassphrase = [Convert]::ToBase64String($passwordBytes)
$securePassphrase = ConvertTo-SecureString -String $pfxPassphrase -AsPlainText -Force
Export-PfxCertificate -Cert $certificate -FilePath $pfxPath -Password $securePassphrase | Out-Null
Export-Certificate -Cert $certificate -FilePath $cerPath | Out-Null

$envPath = Join-Path $PSScriptRoot '.env'
$envLines = @()
if (Test-Path -LiteralPath $envPath) { $envLines = @(Get-Content -LiteralPath $envPath) }
$envLines = @($envLines | Where-Object { $_ -notmatch '^\s*TLS_PFX(_PASSPHRASE)?\s*=' })
$envLines += "TLS_PFX=`"$pfxPath`""
$envLines += "TLS_PFX_PASSPHRASE=`"$pfxPassphrase`""
[System.IO.File]::WriteAllText($envPath, (($envLines -join "`r`n") + "`r`n"), [System.Text.UTF8Encoding]::new($false))

Write-Host 'Certificato HTTPS creato e configurazione .env aggiornata.' -ForegroundColor Green
Write-Host "Certificato da importare sul PC client: $cerPath"
Write-Host "Riavvia Lume sul server e poi apri https://$Address`:3000"
