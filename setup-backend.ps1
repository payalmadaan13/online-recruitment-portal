$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendPath = Join-Path $projectRoot 'backend'
$envExamplePath = Join-Path $backendPath '.env.example'
$envPath = Join-Path $backendPath '.env'

if (-not (Test-Path $backendPath)) {
    throw "Backend folder not found: $backendPath"
}

Push-Location $backendPath

try {
    if (-not (Test-Path $envPath)) {
        if (-not (Test-Path $envExamplePath)) {
            throw ".env.example not found in $backendPath"
        }

        Copy-Item $envExamplePath $envPath
        Write-Host 'Created backend/.env from .env.example'
        Write-Host 'Review JWT_SECRET in backend/.env before using this outside local development.' -ForegroundColor Yellow
    }

    Write-Host 'Installing backend dependencies...'
    npm install

    Write-Host 'Generating Prisma client...'
    npm run prisma:generate

    Write-Host 'Applying Prisma migrations...'
    npm run prisma:migrate

    Write-Host 'Seeding database...'
    npm run seed

    Write-Host 'Starting backend server on http://localhost:4000 ...'
    npm run dev
}
finally {
    Pop-Location
}