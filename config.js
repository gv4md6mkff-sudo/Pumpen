/* RINGFORM – Konfiguration
   images/videos schalten eigene Bilder bzw. Animationen ein.
   Lege pro Übung Dateien in den Ordner "media/":
     media/<dateiname>.mp4  -> Video in Detailansicht und im Training
     media/<dateiname>.jpg  -> Vorschaubild in Listen
   Den Dateinamen jeder Übung findest du in der Übungsliste (Spalte "Dateiname").
   Die App lädt nur Dateien, die in media/index.json stehen. Nach manuell abgelegten Bildern
   „python tools/generate_images.py --index-only“ ausführen (oder index.json von Hand ergänzen).
   Fehlt eine Datei, zeigt die App automatisch die Platzhalter-Grafik. */
window.RF_CONFIG = {
  images: true,   // Fotos media/<dateiname>.jpg (fehlende werden automatisch durch die Grafik ersetzt)
  videos: false,  // auf true setzen, sobald MP4-Animationen im Ordner liegen
  mediaDir: 'media/',
  videoExt: 'mp4',
  imageExt: 'jpg',
  mediaV: 14,       // bei ausgetauschten Bildern erhöhen, damit Geräte nicht das alte Bild aus dem Cache zeigen
  anim3d: true,   // 3D-Animationen in Detailansicht und Training (Engine: rf3d.js, Modell: media3d/)
  model3d: 'media3d/',
  thumbs3d: true,  // Vorschaubilder ohne Foto: Standbild der 3D-Animation (media3d/thumbs/)
};
