# Anomaly Insights Panel - Feature Documentation

## Overview
Panel Anomaly Insights telah ditambahkan ke halaman Overview All Application untuk memberikan visibilitas real-time terhadap anomaly yang terjadi pada sistem. Panel ini menampilkan kartu-kartu anomaly dengan informasi detail dan status yang dapat di-navigate.

## Fitur yang Ditambahkan

### 1. **Anomaly Cards Display**
- **4 Kartu per View**: Menampilkan maksimal 4 kartu anomaly sekaligus
- **Navigation Arrows**: Tombol navigasi untuk melihat anomaly lainnya
- **Responsive Layout**: Kartu menyesuaikan dengan ukuran layar

### 2. **Anomaly Status Types**
- **Critical (🔴)**: Anomaly yang memerlukan perhatian segera
- **Investigating (🟠)**: Anomaly yang sedang dalam investigasi
- **Resolved (🟢)**: Anomaly yang telah diselesaikan

### 3. **Application Integration**
- **BRIMO**: Anomaly terkait aplikasi BRIMO
- **NDS**: Anomaly terkait aplikasi NDS
- **BRISPOT**: Anomaly terkait aplikasi BRISPOT

### 4. **Real-time Information**
- **Duration**: Berapa lama anomaly telah terjadi
- **Action**: Tindakan yang sedang dilakukan atau telah selesai
- **Severity Badge**: Indikator tingkat keparahan anomaly

## Struktur Komponen

### AnomalyCard Interface
```typescript
interface AnomalyCard {
  id: string;
  status: "critical" | "investigating" | "resolved" | "active";
  statusText: string;
  application: "BRIMO" | "NDS" | "BRISPOT";
  title: string;
  description: string;
  duration: string;
  action: string;
  severity: "ACTIVE" | "INVESTIGATING" | "RESOLVED";
  severityColor: string;
}
```

### Sample Data
```typescript
{
  id: "1",
  status: "critical",
  statusText: "▲ Detected critical anomaly",
  application: "BRIMO",
  title: "Detected Critical Anomaly - Service Latency Spike",
  description: "The Pochinki Saldo service is experiencing a severe 50% spike in response time...",
  duration: "28 min duration",
  action: "Auto-resolving",
  severity: "ACTIVE",
  severityColor: "#d23636"
}
```

## Implementasi Teknis

### Komponen yang Dibuat
- `anomaly-insights.tsx`: Komponen utama Anomaly Insights
- `anomaly-insights.css`: Styling untuk komponen

### Fitur Navigasi
- **Pagination**: Navigasi antar set kartu anomaly
- **Auto-loop**: Kembali ke awal setelah mencapai akhir
- **Disabled States**: Tombol navigasi disabled saat tidak tersedia

### Styling Features
- **Dark Theme**: Konsisten dengan design system dashboard
- **Hover Effects**: Visual feedback saat hover pada kartu
- **Status Colors**: Warna yang berbeda untuk setiap status
- **Responsive Design**: Menyesuaikan dengan berbagai ukuran layar

## Visual Design

### Color Scheme
- **Critical**: `#d23636` (Red)
- **Investigating**: `#ff802d` (Orange)
- **Resolved**: `#1ED760` (Green)
- **BRIMO**: `#4A90E2` (Blue)
- **NDS**: `#1ED760` (Green)
- **BRISPOT**: `#ff802d` (Orange)

### Layout Structure
```
┌─────────────────────────────────────────────────────────────┐
│ Anomaly Insights                    [‹] [›]                │
│ 2 Critical • 2 Investigating • 2 Resolved                  │
├─────────────────────────────────────────────────────────────┤
│ [Card 1] [Card 2] [Card 3] [Card 4]                       │
│                                                             │
│ Showing 1-4 of 6 anomalies                                 │
└─────────────────────────────────────────────────────────────┘
```

## Responsive Behavior

### Desktop (1200px+)
- 4 kartu dalam satu baris
- Gap antar kartu: 20px
- Min-width kartu: 280px

### Tablet (768px - 1199px)
- 4 kartu dalam satu baris
- Gap antar kartu: 16px
- Min-width kartu: 260px

### Mobile (< 768px)
- 1 kartu per baris
- Header menjadi vertikal
- Navigation arrows di sebelah kanan

## Future Enhancements

### 1. **Real-time Updates**
- WebSocket integration untuk update anomaly real-time
- Auto-refresh setiap interval tertentu
- Push notifications untuk anomaly baru

### 2. **Interactive Features**
- Click pada kartu untuk detail lengkap
- Filter berdasarkan status, aplikasi, atau severity
- Search functionality untuk anomaly tertentu

### 3. **Integration dengan Dashboard**
- Link langsung ke dashboard monitoring aplikasi
- Time range integration dengan Grafana
- Correlation dengan metrics lain

### 4. **Analytics & Reporting**
- Trend analysis untuk anomaly patterns
- Performance metrics improvement tracking
- Automated anomaly resolution suggestions

## Cara Penggunaan

1. **View Anomalies**: Lihat 4 anomaly terbaru dalam satu view
2. **Navigate**: Gunakan tombol ‹ dan › untuk melihat anomaly lainnya
3. **Status Overview**: Lihat summary status di header panel
4. **Monitor Progress**: Track durasi dan tindakan untuk setiap anomaly

## Maintenance

### Data Updates
- Update `anomalyData` array untuk menambah/mengubah anomaly
- Pastikan status dan severity sesuai dengan business logic
- Update duration dan action sesuai dengan real-time data

### Styling Updates
- Modifikasi CSS variables untuk perubahan warna
- Update responsive breakpoints sesuai kebutuhan
- Tambahkan animation atau transition baru

Panel Anomaly Insights memberikan visibilitas yang lebih baik terhadap health status sistem dan membantu tim operations untuk merespon anomaly dengan lebih cepat dan efektif. 