# NDS Health Integration - Frontend

## Overview
Frontend telah diintegrasikan dengan backend untuk mengambil data health score NDS secara real-time dari ClickHouse database.

## Fitur yang Diimplementasikan

### 1. Auto Refresh
- **Interval**: 1 menit (60 detik)
- **Real-time**: Data health NDS diperbarui otomatis
- **Fallback**: Menampilkan loading state dan error handling

### 2. Hook: `useNdsHealth`
```typescript
const { healthScore, loading, error, refetch } = useNdsHealth(autoRefresh, refreshInterval)
```

**Parameters:**
- `autoRefresh` (boolean): Enable/disable auto refresh (default: true)
- `refreshInterval` (number): Interval dalam milidetik (default: 60000ms = 1 menit)

**Returns:**
- `healthScore` (number): Health score dalam bentuk angka (0-100)
- `loading` (boolean): Status loading
- `error` (string | null): Error message jika ada
- `refetch` (function): Function untuk manual refresh

### 3. Service: `getNdsHealth`
```typescript
const result = await getNdsHealth()
// Returns: { data: { health_score: "91.90%" }, message: "..." }
```

## Implementasi di Komponen

### Dashboard Overview All Application
File: `src/components/dashboard/overview-all-aplication/main-page.tsx`

```typescript
export default function DashboardOverviewAllApplication() {
  // Fetch NDS health data with auto refresh every 1 minute
  const { healthScore: ndsHealth, loading: ndsLoading, error: ndsError } = useNdsHealth(true, 60000);

  // NDS application data with real-time health
  const ndsApp = {
    name: "NDS - New Delivery System",
    health: ndsLoading ? 0 : ndsError ? 0 : ndsHealth,
    // ... other properties
  };
}
```

## Status Indicators

### Loading State
- Health score: 0
- Alert type: "info"
- Alert title: "NDS System Monitoring Active"
- Alert time: "Loading..."

### Error State
- Health score: 0
- Alert type: "critical"
- Alert title: "NDS Health Data Unavailable"
- Alert desc: "Unable to fetch NDS health data from monitoring system. Please check backend connectivity."

### Success State
- Health score: Real value from backend (e.g., 91.90)
- Alert type: "info"
- Alert title: "NDS System Monitoring Active"
- Alert desc: "NDS monitoring service is active and providing real-time health metrics from ClickHouse database."
- Alert time: "Real-time"

## Visual Indicators

### Progress Circle
- **Green**: Health score tinggi (normal)
- **Orange**: Warning state
- **Red**: Critical state atau error

### Status Text
- **Loading**: "Loading NDS health data..." (orange)
- **Error**: "NDS health data unavailable" (red)
- **Success**: Real-time health score ditampilkan

## API Endpoint

**Backend**: `GET /api/v1/overview/nds-health`

**Response Format:**
```json
{
  "data": {
    "health_score": "91.90%"
  },
  "message": "NDS health score retrieved successfully"
}
```

## Error Handling

1. **Network Error**: Menampilkan error state dengan pesan yang informatif
2. **Authentication Error**: Otomatis redirect ke login page
3. **Backend Error**: Menampilkan fallback dengan health score 0

## Performance Considerations

1. **Auto Refresh**: Setiap 1 menit untuk balance antara real-time dan performance
2. **Loading State**: Mencegah UI flicker saat refresh
3. **Error Recovery**: Otomatis retry pada refresh berikutnya
4. **Memory Management**: Cleanup interval saat komponen unmount

## Testing

### Manual Testing
```bash
# Test API endpoint
curl -X GET "http://localhost:8080/api/v1/overview/nds-health" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Frontend Testing
1. Buka dashboard overview
2. Perhatikan NDS health score
3. Tunggu 1 menit untuk melihat auto refresh
4. Test error state dengan mematikan backend

## Troubleshooting

### Health Score Tidak Update
1. Periksa network connectivity
2. Verifikasi JWT token
3. Cek backend logs
4. Periksa ClickHouse connection

### Auto Refresh Tidak Berfungsi
1. Periksa browser console untuk error
2. Verifikasi interval setting
3. Cek memory usage

### Error State Terus Muncul
1. Periksa backend status
2. Verifikasi API endpoint
3. Cek authentication
4. Periksa ClickHouse query 