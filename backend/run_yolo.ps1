# Starts the PlateWise API with the REAL trained model (not the mock detector).
# Run from the backend folder:   .\run_yolo.ps1            (port 8000)
#                                .\run_yolo.ps1 -Port 8001
param([int]$Port = 8000, [string]$Weights = "weights\best.pt")

if (-not (Test-Path $Weights)) {
  Write-Host "Model file not found: $Weights" -ForegroundColor Red
  Write-Host "Download platewise_best.pt from the 'Platewise' Google Drive folder and save it as backend\weights\best.pt"
  exit 1
}

$env:DETECTOR = "yolo"
$env:WEIGHTS_PATH = $Weights
$env:MODEL_VERSION = "platewise-yolov8s-v1"
$env:FOODS_SOURCE = "local"      # foods_seed.json in backend\data (the real SG FoodID values)

python scripts\check_weights.py $Weights
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "Starting on http://0.0.0.0:$Port  (use your laptop's IPv4 address from ipconfig in the app's .env)" -ForegroundColor Green
python -m uvicorn app.main:app --host 0.0.0.0 --port $Port
