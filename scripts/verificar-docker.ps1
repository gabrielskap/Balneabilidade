#Requires -Version 7.0

param(
    [ValidateRange(1025, 65535)]
    [int]$Porta = 18080
)

$ErrorActionPreference = 'Stop'
$project = "balneabilidade-teste-$([Guid]::NewGuid().ToString('N').Substring(0, 10))"
$root = Split-Path $PSScriptRoot
$compose = @('compose', '--project-name', $project, '--project-directory', $root, '-f', (Join-Path $root 'compose.yaml'))
$baseUrl = "http://127.0.0.1:$Porta"
$apiUrl = "$baseUrl/api/v1/balneabilidade"
$variables = @('BAL_PORT', 'BAL_TECNICO_PASSWORD', 'BAL_LABORATORIO_PASSWORD', 'BAL_OPERADORA_PASSWORD',
    'BalDemoTecnico', 'BalDemoLaboratorio', 'BalDemoOperadora', 'BAL_API_URL')
$original = @{}
foreach ($name in $variables) { $original[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }

function Invoke-Compose {
    & docker @compose @args
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose falhou na operação $($args[0])." }
}

function Wait-Api {
    $deadline = [DateTimeOffset]::UtcNow.AddSeconds(45)
    do {
        try {
            if ((Invoke-RestMethod "$apiUrl/saude" -TimeoutSec 2).status -eq 'ok') { return }
        } catch {
            # O servidor pode ainda estar subindo.
        }
        Start-Sleep -Milliseconds 500
    } while ([DateTimeOffset]::UtcNow -lt $deadline)
    throw 'A API não ficou disponível pelo proxy do frontend.'
}

$started = $false
try {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker CLI e Engine Linux são necessários para este teste.' }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js é necessário para os testes de integração.' }
    $engine = & docker info --format '{{.OSType}}'
    if ($LASTEXITCODE -ne 0 -or $engine -ne 'linux') { throw 'O teste requer um Docker Engine Linux acessível.' }

    $env:BAL_PORT = "$Porta"
    $env:BAL_TECNICO_PASSWORD = $env:BalDemoTecnico = [Guid]::NewGuid().ToString('N')
    $env:BAL_LABORATORIO_PASSWORD = $env:BalDemoLaboratorio = [Guid]::NewGuid().ToString('N')
    $env:BAL_OPERADORA_PASSWORD = $env:BalDemoOperadora = [Guid]::NewGuid().ToString('N')
    $env:BAL_API_URL = $apiUrl

    Invoke-Compose config --quiet
    $started = $true
    Invoke-Compose up -d --build
    Wait-Api
    $homePage = Invoke-WebRequest "$baseUrl/"
    $restrictedPage = Invoke-WebRequest "$baseUrl/area-restrita"
    if ($homePage.StatusCode -ne 200 -or $restrictedPage.Content -notmatch 'id="root"') {
        throw 'O Nginx não serviu a aplicação ou a rota restrita.'
    }
    & node (Join-Path $PSScriptRoot 'verificar-fluxo.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'O teste de integração por meio do proxy falhou.' }

    $before = (Invoke-RestMethod "$apiUrl/publico/boletim").bulletin
    Invoke-Compose restart api
    Wait-Api
    $after = (Invoke-RestMethod "$apiUrl/publico/boletim").bulletin
    if (-not $before.id -or $before.id -ne $after.id -or $before.revision -ne $after.revision) {
        throw 'O boletim mudou após reiniciar a API com o volume de teste.'
    }
    Write-Output 'Docker validado com frontend, OpenAPI, integração e reinício com os dados de teste.'
} catch {
    if ($started) { & docker @compose logs --tail 40 }
    throw
} finally {
    try {
        if ($started) { Invoke-Compose down --volumes --remove-orphans }
    } finally {
        foreach ($name in $variables) { [Environment]::SetEnvironmentVariable($name, $original[$name], 'Process') }
    }
}
