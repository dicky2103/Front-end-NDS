# Health Trend System Debugging Guide

## Masalah yang Ditemukan

System Health tidak menampilkan trend naik/turun karena beberapa kemungkinan:

### 1. **Dependency Loop di Hook**
- Hook `useHealthHistory` memiliki dependency `healthHistory` yang menyebabkan infinite re-render
- **Solusi**: Hapus dependency `healthHistory` dari `updateHealthHistory`

### 2. **Interval Update Terlalu Lama**
- Default interval: 5 menit (300,000 ms)
- Untuk testing, gunakan interval 30 detik (0.5 menit)

### 3. **Data Health Score Statis**
- Jika health score tidak berubah, trend akan selalu `stable`
- Perlu data yang berubah untuk melihat trend

## Debugging Steps

### 1. **Check Console Logs**
```javascript
// Health History Updates
console.log('Health History Updated:', healthHistory);
console.log('Last Update:', new Date(lastUpdate).toLocaleTimeString());

// Per-app Health Trend
console.log(`App: ${app.name}`, {
  currentHealth: app.health,
  healthTrend,
  healthChange,
  appHistory
});
```

### 2. **Verify Hook Functionality**
- Hook akan update setiap 30 detik (testing mode)
- Setelah 2 update, trend seharusnya muncul
- Format: `System Health ↑`, `System Health ↓`, atau `System Health →`

### 3. **Test Data Changes**
Untuk testing, ubah health score secara manual:
```javascript
// Di localStorage untuk BRIMO
localStorage.setItem('totalBrimoHealth', '95.00'); // Turun dari 97.00
// Tunggu 30 detik, kemudian
localStorage.setItem('totalBrimoHealth', '99.00'); // Naik dari 95.00
```

## Konfigurasi

### Testing Mode (30 detik)
```typescript
const { healthHistory, getHealthTrend, getHealthChange } = useHealthHistory(
  displayApps.map(app => ({ name: app.name, health: app.health })),
  0.5 // Update every 30 seconds
);
```

### Production Mode (5 menit)
```typescript
const { healthHistory, getHealthTrend, getHealthChange } = useHealthHistory(
  displayApps.map(app => ({ name: app.name, health: app.health })),
  5 // Update every 5 minutes
);
```

## Expected Behavior

### First Load
- **System Health**: "System Health" (tanpa trend)
- **Reason**: Belum ada data previous untuk comparison

### After First Update (30 detik)
- **System Health**: "System Health →" (stable)
- **Reason**: Current = Previous (tidak ada perubahan)

### After Health Score Changes
- **System Health ↑**: Ketika health naik
- **System Health ↓**: Ketika health turun  
- **System Health →**: Ketika health stabil

## Troubleshooting

### Trend Tidak Muncul
1. Check console logs untuk debugging info
2. Verify hook update interval berfungsi
3. Pastikan ada perubahan health score
4. Check apakah `getHealthTrend` return `null`

### Infinite Re-render
1. Pastikan dependency array di hook tidak include `healthHistory`
2. Check `useCallback` dependencies
3. Verify `useEffect` cleanup

### Performance Issues
1. Interval terlalu pendek (gunakan 5 menit untuk production)
2. Debug logs terlalu banyak (hapus untuk production)
3. Hook re-create terlalu sering 