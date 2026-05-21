# Azure App Insights Demo

Simple Node.js 22 + Express app showcasing Azure Application Insights monitoring.

## Features demonstrated

| Route | Insight shown |
|-------|--------------|
| `GET /api/data` | Request tracking |
| `GET /api/slow?ms=3000` | Performance / latency |
| `GET /api/error` | Exception tracking |
| `GET /api/external` | Dependency tracking (outbound HTTP) |
| `POST /api/event` | Custom events & metrics |

## Run locally

```bash
npm install
APPLICATIONINSIGHTS_CONNECTION_STRING="<your-connection-string>" npm start
# or without App Insights (telemetry disabled):
npm start
```

Open http://localhost:3000

## Deploy to Azure

### 1. Create resources

```bash
# Create resource group
az group create --name rg-appinsights-demo --location westeurope

# Create App Insights
az monitor app-insights component create \
  --app appinsights-demo \
  --location westeurope \
  --resource-group rg-appinsights-demo \
  --kind web

# Get connection string
az monitor app-insights component show \
  --app appinsights-demo \
  --resource-group rg-appinsights-demo \
  --query connectionString -o tsv

# Create App Service plan (free tier)
az appservice plan create \
  --name plan-appinsights-demo \
  --resource-group rg-appinsights-demo \
  --sku F1 \
  --is-linux

# Create Web App (Node 22)
az webapp create \
  --name <your-unique-app-name> \
  --resource-group rg-appinsights-demo \
  --plan plan-appinsights-demo \
  --runtime "NODE:22-lts"

# Set connection string env var
az webapp config appsettings set \
  --name <your-unique-app-name> \
  --resource-group rg-appinsights-demo \
  --settings APPLICATIONINSIGHTS_CONNECTION_STRING="<your-connection-string>"
```

### 2. Connect GitHub for auto-deploy

1. Go to Azure Portal → your Web App → **Deployment Center**
2. Source: **GitHub**
3. Authorize, pick repo + branch (`main`)
4. Save — Azure creates `.github/workflows/azure-webapps-node.yml`
5. Every push to `main` deploys automatically

### 3. View telemetry in Azure Portal

- **Performance** blade → request durations, slow endpoints
- **Failures** blade → exceptions from `/api/error`
- **Live Metrics** → real-time stream while you click buttons
- **Logs** → run KQL queries on `customEvents`, `requests`, `dependencies` tables
