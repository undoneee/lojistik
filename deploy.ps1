# Firebase Hosting Deploy Script
Write-Host "Starting Firebase Hosting Deploy..." -ForegroundColor Green

# Clean old build folders
Write-Host "Cleaning old build folders..." -ForegroundColor Yellow
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
    Write-Host "dist folder deleted" -ForegroundColor Green
}
if (Test-Path ".firebase") {
    Remove-Item -Recurse -Force ".firebase"
    Write-Host ".firebase folder deleted" -ForegroundColor Green
}

# Install dependencies
Write-Host "Installing dependencies..." -ForegroundColor Yellow
npm install
Write-Host "Dependencies installed" -ForegroundColor Green

# Create production build
Write-Host "Creating production build..." -ForegroundColor Yellow
npm run build
Write-Host "Build completed" -ForegroundColor Green

# Copy JavaScript files to dist (they're not bundled by Vite)
Write-Host "Copying JavaScript files..." -ForegroundColor Yellow
Copy-Item "auth.js" "dist/" -Force
Copy-Item "script.js" "dist/" -Force
Copy-Item "pwa.js" "dist/" -Force
Copy-Item "api.js" "dist/" -Force
Write-Host "JavaScript files copied" -ForegroundColor Green

# Firebase deploy
Write-Host "Deploying to Firebase..." -ForegroundColor Yellow
firebase deploy --only hosting
Write-Host "Deploy completed!" -ForegroundColor Green
Write-Host "Your app is live on Firebase Hosting!" -ForegroundColor Cyan
