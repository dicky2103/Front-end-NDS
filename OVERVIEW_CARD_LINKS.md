# Overview All Application - Clickable Cards Feature

## Overview
Setiap card pada halaman Overview All Application sekarang dapat diklik dan akan mengarahkan pengguna ke dashboard detail aplikasi yang sesuai dengan membawa timestamp dari alert terbaru.

## Fitur yang Ditambahkan

### 1. Clickable Cards
- Setiap card aplikasi (BRIMO, BRISPOT, NDS) sekarang dapat diklik
- Cursor akan berubah menjadi pointer ketika hover di atas card yang dapat diklik
- Visual feedback dengan hover effects (elevation, border color change)

### 2. Dashboard Links
- **BRIMO**: `/dashboard` (internal link)
- **BRISPOT**: `https://thor.bri.co.id/d/beb9e92b-16fc-438e-b8fb-8c78d9a04929/overview-brispot?orgId=1` (external link)
- **NDS**: `https://thor.bri.co.id/d/a3c4c89e-573d-4391-9721-bde6bb3956a0/overview-nds?orgId=1` (external link)

### 3. Timestamp Integration & Grafana Time Range
- **Internal Links**: Menggunakan parameter `timestamp` dengan format ISO 8601 string
- **Grafana Links**: Menggunakan variabel `$__from` dan `$__to` untuk time range yang optimal
- **Time Range Calculation**: 
  - `from`: Waktu alert - buffer (50% dari waktu alert, minimum 5 menit)
  - `to`: Waktu saat ini + buffer (25% dari waktu alert, minimum 2 menit)
- **Parameter Tracking**: `source=overview-dashboard` untuk analytics

### 4. Visual Indicators
- Link hint di bagian bawah setiap card yang dapat diklik
- Icon 🔗 untuk menunjukkan bahwa card dapat diklik
- Hover effects dengan perubahan warna dan elevation

## Implementasi Teknis

### Komponen yang Dimodifikasi
- `main-page.tsx`: Menambahkan click handler dan link logic
- `main-page.css`: Menambahkan hover effects dan styling untuk link hint

### Grafana Time Range Parameters
Untuk dashboard Grafana, sistem menggunakan parameter berikut:

#### Time Range Variables
- **`from`**: Unix timestamp (milliseconds) untuk waktu mulai
- **`to`**: Unix timestamp (milliseconds) untuk waktu akhir
- **`refresh`**: Auto-refresh interval (30 detik)

#### Context Parameters
- **`source`**: `overview-dashboard` untuk tracking sumber navigasi
- **`app`**: Nama aplikasi (lowercase, dengan dash)
- **`alertTime`**: Waktu asli alert (Unix timestamp)
- **`currentTime`**: Waktu saat ini (Unix timestamp)

#### Time Range Calculation Logic
```typescript
// Buffer time calculation
const bufferBefore = Math.max(minutes * 0.5, 5);  // 50% atau minimum 5 menit
const bufferAfter = Math.max(minutes * 0.25, 2);  // 25% atau minimum 2 menit

// Adjusted time range
const adjustedFromTime = alertTime - bufferBefore;
const adjustedToTime = currentTime + bufferAfter;
```

### Data Structure
```typescript
const dashboardLinks = {
  "BRIMO": "/dashboard",
  "BRISPOT": "https://thor.bri.co.id/d/beb9e92b-16fc-438e-b8fb-8c78d9a04929/overview-brispot?orgId=1",
  "NDS - New Delivery System": "https://thor.bri.co.id/d/a3c4c89e-573d-4391-9721-bde6bb3956a0/overview-nds?orgId=1"
};
```

### Contoh URL yang Dihasilkan

#### Internal Link (BRIMO)
```
/dashboard?timestamp=2024-01-15T10:30:00.000Z&from=overview-dashboard
```

#### Grafana Link (BRISPOT) - Alert 15 menit yang lalu
```
https://thor.bri.co.id/d/beb9e92b-16fc-438e-b8fb-8c78d9a04929/overview-brispot?orgId=1&from=1705312500000&to=1705313400000&source=overview-dashboard&app=brispot&alertTime=1705312800000&currentTime=1705313100000&refresh=30s
```

**Parameter Breakdown:**
- `from=1705312500000`: 22.5 menit yang lalu (15 menit + 7.5 buffer)
- `to=1705313400000`: 5 menit dari sekarang (current + 2.5 buffer)
- `alertTime=1705312800000`: Waktu asli alert (15 menit yang lalu)
- `currentTime=1705313100000`: Waktu saat ini

### Timestamp Calculation
- Mengkonversi relative time (e.g., "15 minutes ago") menjadi ISO timestamp
- Menggunakan waktu saat ini dikurangi dengan jumlah menit yang disebutkan dalam alert

### Error Handling
- Fallback navigation jika terjadi error dalam parsing timestamp
- Console logging untuk debugging
- Graceful degradation jika link tidak tersedia

## Keuntungan Menggunakan Grafana Time Range Variables

### 1. **Time Range yang Optimal**
- **Buffer Time**: Memberikan konteks sebelum dan sesudah alert untuk analisis yang lebih baik
- **Flexible Range**: Time range menyesuaikan dengan durasi alert (semakin lama alert, semakin lebar range)
- **Real-time Context**: Selalu menggunakan waktu terbaru untuk analisis

### 2. **Parameter Tracking & Analytics**
- **Source Tracking**: Dapat melacak dari mana user datang (`source=overview-dashboard`)
- **App Context**: Mengetahui aplikasi mana yang sedang dimonitor
- **Alert Correlation**: Link langsung ke waktu alert yang spesifik

### 3. **User Experience**
- **Auto-refresh**: Dashboard otomatis refresh setiap 30 detik
- **Consistent Navigation**: Semua link Grafana menggunakan format yang sama
- **Context Preservation**: Time range yang relevan dengan alert yang sedang terjadi

### 4. **Monitoring Best Practices**
- **Proactive Analysis**: Buffer time memungkinkan analisis trend sebelum alert
- **Post-incident Review**: Buffer time setelah alert untuk melihat recovery
- **Standardized Approach**: Format URL yang konsisten untuk semua dashboard

## Cara Penggunaan

1. **Hover pada Card**: Card akan menunjukkan visual feedback bahwa dapat diklik
2. **Klik Card**: Akan membuka dashboard detail aplikasi dengan timestamp yang sesuai
3. **External Links**: Dibuka di tab baru dengan parameter timestamp
4. **Internal Links**: Navigasi dalam aplikasi yang sama dengan parameter timestamp

## Styling

### CSS Classes
- `.dashboard-app-card.clickable`: Untuk card yang dapat diklik
- `.dashboard-app-link-hint`: Untuk hint text di bagian bawah card
- Hover effects dengan transform dan shadow changes

### Color Scheme
- Primary: `#4A90E2` (blue)
- Hover: `#5BA0F2` (lighter blue)
- Background: `rgba(74, 144, 226, 0.1)` (transparent blue)

## Browser Compatibility
- Modern browsers dengan ES6+ support
- Fallback untuk browser yang tidak mendukung URL API
- Responsive design untuk berbagai ukuran layar

## Future Enhancements
- Analytics tracking untuk click events
- Customizable dashboard links per environment
- A/B testing untuk different link behaviors
- Integration dengan notification system 