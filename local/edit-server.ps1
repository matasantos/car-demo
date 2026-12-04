# Local car editor. Uses the GitHub credential that Git has already saved on this PC.
# The credential stays in this script: it is never sent to the browser or put in a link.
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$root = Split-Path -Parent $PSScriptRoot
$branch = 'main'
$origin = git -C $root remote get-url origin
if ($origin -notmatch 'github\.com[:/]([^/]+)/([^/]+?)(\.git)?/?$') { throw "The origin remote is not a GitHub repository: $origin" }
$api = "https://api.github.com/repos/$($Matches[1])/$($Matches[2])/contents/cars.json"

# https://git-scm.com/docs/git-credential
$cred = "protocol=https`nhost=github.com`n`n" | git -C $root credential fill
$line = $cred | Where-Object { $_ -like 'password=*' } | Select-Object -First 1
if (-not $line) { throw 'Git has no saved GitHub sign-in. Run "git push" once in the repository, sign in, then try again.' }
$token = $line.Substring(9)

# https://docs.github.com/en/rest/repos/contents
function Invoke-GitHub([string]$Method, [string]$Body) {
    $call = @{
        Method          = $Method
        Uri             = $api
        UseBasicParsing = $true
        UserAgent       = 'car-demo-local-editor'
        Headers         = @{ Accept = 'application/vnd.github+json'; Authorization = "Bearer $token"; 'X-GitHub-Api-Version' = '2026-03-10' }
    }
    if ($Method -eq 'GET') { $call.Uri = "${api}?ref=$branch" }
    else { $call.Body = $Body; $call.ContentType = 'application/json' }
    Invoke-RestMethod @call
}

function Send-Bytes($Response, [int]$Status, [string]$Type, [byte[]]$Bytes) {
    $Response.StatusCode = $Status
    $Response.ContentType = $Type
    $Response.Headers['Cache-Control'] = 'no-store'
    $Response.ContentLength64 = $Bytes.Length
    $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Response.Close()
}
function Send-Json($Response, [int]$Status, $Value) {
    Send-Bytes $Response $Status 'application/json; charset=utf-8' ([Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $Value -Compress)))
}

# One-time key for this run, so other web pages cannot use the editor.
$random = New-Object byte[] 24
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($random)
$key = -join ($random | ForEach-Object { $_.ToString('x2') })

$listener = $null
foreach ($attempt in 1..10) {
    $port = Get-Random -Minimum 49200 -Maximum 65000
    try {
        $listener = New-Object System.Net.HttpListener
        $listener.Prefixes.Add("http://localhost:$port/")
        $listener.Start()
        break
    } catch { $listener = $null }
}
if (-not $listener) { throw 'Could not open a local port.' }

Write-Host "Car editor is running for $origin"
Write-Host 'Keep this window open while editing. Close it to stop.'
Start-Process "http://localhost:$port/#k=$key"

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        try {
            $path = $request.Url.AbsolutePath
            $method = $request.HttpMethod
            if ($method -eq 'GET' -and $path -eq '/') {
                Send-Bytes $response 200 'text/html; charset=utf-8' ([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'edit.html')))
            } elseif ($method -eq 'GET' -and $path -eq '/style.css') {
                Send-Bytes $response 200 'text/css; charset=utf-8' ([IO.File]::ReadAllBytes((Join-Path $root 'style.css')))
            } elseif ($path -ne '/api/cars') {
                Send-Json $response 404 @{ message = 'Not found' }
            } elseif ($request.Headers['X-Edit-Key'] -cne $key) {
                Send-Json $response 403 @{ message = 'Wrong or missing key. Start the editor again.' }
            } elseif ($method -eq 'GET') {
                $file = Invoke-GitHub 'GET'
                Send-Json $response 200 @{ sha = $file.sha; content = $file.content }
            } elseif ($method -eq 'PUT') {
                $text = (New-Object IO.StreamReader($request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
                $change = $text | ConvertFrom-Json
                $data = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($change.content)) | ConvertFrom-Json
                if (-not $change.sha -or -not $data.cars -or -not $data.colours) {
                    Send-Json $response 400 @{ message = 'Invalid car data.' }
                } else {
                    $body = ConvertTo-Json @{ message = 'Update car data from local editor'; content = $change.content; sha = $change.sha; branch = $branch }
                    $result = Invoke-GitHub 'PUT' $body
                    Send-Json $response 200 @{ sha = $result.content.sha }
                }
            } else {
                Send-Json $response 405 @{ message = 'Method not allowed' }
            }
        } catch {
            $status = 500
            if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
            $message = $_.Exception.Message
            Write-Host "Error ${status}: $message"
            try { Send-Json $response $status @{ message = $message } } catch {}
        }
    }
} finally {
    $listener.Stop()
}
