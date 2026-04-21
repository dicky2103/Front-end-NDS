# Health Trend System Documentation

## Overview
Sistem Health Trend adalah fitur yang menampilkan status "System Health" secara dinamis berdasarkan perbandingan health score aplikasi dengan 5 menit sebelumnya.

## Fitur Utama

### 1. Dynamic Health Status Display
- **System Health ↑** - Ketika health score naik dibanding 5 menit sebelumnya
- **System Health ↓** - Ketika health score turun dibanding 5 menit sebelumnya  
- **System Health →** - Ketika health score stabil (tidak ada perubahan signifikan)

### 2. Health Change Percentage
- Menampilkan persentase perubahan health score
- Format: `+X.XX%` untuk kenaikan, `-X.XX%` untuk penurunan, `±0.00%` untuk stabil

### 3. Auto-Update System
- Update otomatis setiap 5 menit
- Menggunakan custom hook `useHealthHistory`
- Tracking history health score untuk setiap aplikasi

## Implementasi Teknis

### Custom Hook: `useHealthHistory`
```typescript
const { healthHistory, getHealthTrend, getHealthChange } = useHealthHistory(
  displayApps.map(app => ({ name: app.name, health: app.health })),
  5 // Update every 5 minutes
);
```

### Component Props
```typescript
interface ApplicationCardProps {
  app: ApplicationOverview;
  healthHistory: HealthHistory;
  getHealthTrend: (appName: string) => 'up' | 'down' | 'stable' | null;
  getHealthChange: (appName: string) => number | null;
}
```

### CSS Classes
- `.dashboard-app-health-up` - Styling untuk status naik (hijau)
- `.dashboard-app-health-down` - Styling untuk status turun (merah)
- `.dashboard-app-health-stable` - Styling untuk status stabil (abu-abu)
- `.health-change-up` - Styling untuk persentase kenaikan
- `.health-change-down` - Styling untuk persentase penurunan
- `.health-change-stable` - Styling untuk persentase stabil

## Cara Kerja

1. **Initial State**: Saat pertama kali load, semua aplikasi akan menampilkan "System Health" tanpa trend
2. **First Update**: Setelah 5 menit, sistem akan menyimpan health score saat ini sebagai "previous"
3. **Trend Calculation**: Setiap update berikutnya akan membandingkan current vs previous health score
4. **Visual Feedback**: Status dan persentase perubahan ditampilkan dengan warna dan icon yang sesuai

## Konfigurasi

### Update Interval
- Default: 5 menit (300,000 ms)
- Dapat diubah melalui parameter `intervalMinutes` pada hook

### Health Score Sources
- BRIMO: Menggunakan localStorage override jika tersedia
- BRISPOT & NDS: Menggunakan data dari backend API
- Fallback: Menggunakan data statis jika API tidak tersedia

## Monitoring & Debugging

### Console Logs
- Error handling untuk parsing relative time
- Warning untuk error Grafana time range
- Error logging untuk dashboard navigation

### Performance Considerations
- Hook menggunakan `useCallback` untuk optimasi
- Cleanup interval pada component unmount
- State management yang efisien

## Future Enhancements

1. **Configurable Thresholds**: Menambahkan threshold untuk menentukan kapan perubahan dianggap signifikan
2. **Historical Charts**: Menampilkan grafik trend health score dalam 24 jam terakhir
3. **Alert System**: Notifikasi otomatis ketika health score turun drastis
4. **Custom Intervals**: Opsi untuk mengubah interval update per aplikasi

## Troubleshooting

### Common Issues
1. **Health trend tidak muncul**: Pastikan aplikasi sudah berjalan lebih dari 5 menit
2. **Persentase tidak akurat**: Check apakah health score dari API valid
3. **Update tidak konsisten**: Verify interval timer berfungsi dengan benar

### Debug Steps
1. Check console untuk error messages
2. Verify `useHealthHistory` hook berfungsi
3. Check network requests untuk data health score
4. Verify CSS classes ter-apply dengan benar 