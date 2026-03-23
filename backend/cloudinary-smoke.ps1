$ErrorActionPreference = 'Stop'

$envFile = Join-Path $PSScriptRoot '.env'
$kv = @{}
Get-Content $envFile | ForEach-Object {
    if ($_ -match '^(?!\s*#)\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$') {
        $kv[$matches[1]] = $matches[2]
    }
}

$cloud = $kv['CLOUDINARY_CLOUD_NAME']
$key = $kv['CLOUDINARY_API_KEY']
$secret = $kv['CLOUDINARY_API_SECRET']

if ([string]::IsNullOrWhiteSpace($cloud) -or [string]::IsNullOrWhiteSpace($key) -or [string]::IsNullOrWhiteSpace($secret)) {
    throw 'Missing Cloudinary settings in backend/.env'
}

$tmp = Join-Path $PSScriptRoot 'cloudinary-smoke.png'
$tinyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Yp6cAAAAASUVORK5CYII='
[System.IO.File]::WriteAllBytes($tmp, [System.Convert]::FromBase64String($tinyPngBase64))

$sha1 = [System.Security.Cryptography.SHA1]::Create()

$ts = [int][double]::Parse((Get-Date -UFormat %s))
$toSign = "timestamp=$ts"
$sigBytes = $sha1.ComputeHash([Text.Encoding]::UTF8.GetBytes($toSign + $secret))
$sig = ([BitConverter]::ToString($sigBytes)).Replace('-', '').ToLower()

$uploadResp = curl.exe -s -X POST "https://api.cloudinary.com/v1_1/$cloud/image/upload" `
    -F "file=@$tmp" `
    -F "timestamp=$ts" `
    -F "api_key=$key" `
    -F "signature=$sig"

$uploadObj = $uploadResp | ConvertFrom-Json
if (-not $uploadObj.public_id) {
    throw "Upload failed: $uploadResp"
}

$publicId = $uploadObj.public_id

$ts2 = [int][double]::Parse((Get-Date -UFormat %s))
$toSign2 = "public_id=$publicId&timestamp=$ts2"
$sig2Bytes = $sha1.ComputeHash([Text.Encoding]::UTF8.GetBytes($toSign2 + $secret))
$sig2 = ([BitConverter]::ToString($sig2Bytes)).Replace('-', '').ToLower()

$destroyResp = curl.exe -s -X POST "https://api.cloudinary.com/v1_1/$cloud/image/destroy" `
    -F "public_id=$publicId" `
    -F "timestamp=$ts2" `
    -F "api_key=$key" `
    -F "signature=$sig2"

$destroyObj = $destroyResp | ConvertFrom-Json

Remove-Item $tmp -ErrorAction SilentlyContinue
Write-Output ("UPLOAD_OK public_id=" + $publicId)
Write-Output ("DELETE_RESULT=" + $destroyObj.result)
