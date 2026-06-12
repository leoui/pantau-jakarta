/* =========================================================================
   PANTAU JAKARTA — camera registry
   ------------------------------------------------------------------------
   Source pattern: Jakarta Smart City public CCTV served by Bali Tower.
   Stream embed:   https://cctv.balitower.co.id/{id}/embed.html
   HLS (direct):   https://cctv.balitower.co.id/{id}/tracks-v1/mono.m3u8

   NOTES (read before trusting this file):
   - IDs marked verified:true were taken verbatim from the source ArcGIS
     dashboard's camera list. Others follow the same public naming scheme
     but should be checked against the live source.
   - lat/lng are approximate (kelurahan-level), good enough for situational
     placement on the map — NOT survey-grade camera positions.
   - To load the full official dataset, export GeoJSON from the ArcGIS Hub
     item and map fields onto this shape. See README.md.
   ========================================================================= */

const STREAM_BASE = "https://cctv.balitower.co.id";

const streamUrl = (id) => `${STREAM_BASE}/${id}/embed.html`;
const hlsUrl = (id) => `${STREAM_BASE}/${id}/tracks-v1/mono.m3u8`;

/** @type {Array<{id:string,kelurahan:string,kecamatan:string,wilayah:string,lat:number,lng:number,verified?:boolean}>} */
const CAMERAS = [
  // ---- Verified IDs (taken from the source dashboard) -------------------
  { id: "Bambu-Apus-001-MP-601170_2", kelurahan: "Bambu Apus", kecamatan: "Cipayung", wilayah: "Jakarta Timur", lat: -6.3076, lng: 106.9034, verified: true },
  { id: "Bambu-Apus-001-MP-601170_3", kelurahan: "Bambu Apus", kecamatan: "Cipayung", wilayah: "Jakarta Timur", lat: -6.3081, lng: 106.9041, verified: true },
  { id: "Bangka-001-MP-601138_2", kelurahan: "Bangka", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2554, lng: 106.8198, verified: true },
  { id: "Bangka-001-MP-601138_3", kelurahan: "Bangka", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2559, lng: 106.8204, verified: true },
  { id: "Bangka-004-705098_2", kelurahan: "Bangka", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2581, lng: 106.8167, verified: true },
  { id: "Bangka-004-705098_3", kelurahan: "Bangka", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2585, lng: 106.8172, verified: true },
  { id: "Bangka-012-705106_2", kelurahan: "Bangka", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2602, lng: 106.8231, verified: true },
  { id: "Bangka-012-705106_3", kelurahan: "Bangka", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2606, lng: 106.8236, verified: true },
  { id: "Bintaro-permai-RPTRA-RPTRA_1", kelurahan: "Bintaro", kecamatan: "Pesanggrahan", wilayah: "Jakarta Selatan", lat: -6.2728, lng: 106.7639, verified: true },
  { id: "Bintaro-permai-RPTRA-RPTRA_2", kelurahan: "Bintaro", kecamatan: "Pesanggrahan", wilayah: "Jakarta Selatan", lat: -6.2732, lng: 106.7645, verified: true },

  // ---- Same public naming scheme — verify against live source -----------
  { id: "Bendungan-Hilir-003-700014_9", kelurahan: "Bendungan Hilir", kecamatan: "Tanah Abang", wilayah: "Jakarta Pusat", lat: -6.2147, lng: 106.8113 },
  { id: "Bendungan-Hilir-005-700016_2", kelurahan: "Bendungan Hilir", kecamatan: "Tanah Abang", wilayah: "Jakarta Pusat", lat: -6.2169, lng: 106.8089 },
  { id: "Gelora-002-700123_2", kelurahan: "Gelora", kecamatan: "Tanah Abang", wilayah: "Jakarta Pusat", lat: -6.2186, lng: 106.8023 },
  { id: "Karet-Tengsin-001-700200_2", kelurahan: "Karet Tengsin", kecamatan: "Tanah Abang", wilayah: "Jakarta Pusat", lat: -6.2099, lng: 106.8141 },
  { id: "Kebon-Melati-001-700220_2", kelurahan: "Kebon Melati", kecamatan: "Tanah Abang", wilayah: "Jakarta Pusat", lat: -6.1962, lng: 106.8147 },
  { id: "Kampung-Bali-001-700180_2", kelurahan: "Kampung Bali", kecamatan: "Tanah Abang", wilayah: "Jakarta Pusat", lat: -6.1894, lng: 106.8162 },
  { id: "Cikini-001-700060_2", kelurahan: "Cikini", kecamatan: "Menteng", wilayah: "Jakarta Pusat", lat: -6.1936, lng: 106.8398 },
  { id: "Menteng-001-700280_2", kelurahan: "Menteng", kecamatan: "Menteng", wilayah: "Jakarta Pusat", lat: -6.1957, lng: 106.8323 },
  { id: "Gondangdia-001-700130_2", kelurahan: "Gondangdia", kecamatan: "Menteng", wilayah: "Jakarta Pusat", lat: -6.1893, lng: 106.8307 },
  { id: "Kebon-Sirih-001-700230_2", kelurahan: "Kebon Sirih", kecamatan: "Menteng", wilayah: "Jakarta Pusat", lat: -6.1845, lng: 106.8295 },
  { id: "Senen-001-700400_2", kelurahan: "Senen", kecamatan: "Senen", wilayah: "Jakarta Pusat", lat: -6.1772, lng: 106.8421 },
  { id: "Kwitang-001-700260_2", kelurahan: "Kwitang", kecamatan: "Senen", wilayah: "Jakarta Pusat", lat: -6.1808, lng: 106.8388 },

  { id: "Kuningan-Timur-001-705010_2", kelurahan: "Kuningan Timur", kecamatan: "Setiabudi", wilayah: "Jakarta Selatan", lat: -6.2329, lng: 106.8277 },
  { id: "Karet-Kuningan-001-705020_2", kelurahan: "Karet Kuningan", kecamatan: "Setiabudi", wilayah: "Jakarta Selatan", lat: -6.2218, lng: 106.8259 },
  { id: "Senayan-001-705030_2", kelurahan: "Senayan", kecamatan: "Kebayoran Baru", wilayah: "Jakarta Selatan", lat: -6.2277, lng: 106.7997 },
  { id: "Gunung-001-705040_2", kelurahan: "Gunung", kecamatan: "Kebayoran Baru", wilayah: "Jakarta Selatan", lat: -6.2422, lng: 106.7891 },
  { id: "Melawai-001-705050_2", kelurahan: "Melawai", kecamatan: "Kebayoran Baru", wilayah: "Jakarta Selatan", lat: -6.2444, lng: 106.8009 },
  { id: "Pela-Mampang-001-705060_2", kelurahan: "Pela Mampang", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2493, lng: 106.8141 },
  { id: "Tegal-Parang-001-705070_2", kelurahan: "Tegal Parang", kecamatan: "Mampang Prapatan", wilayah: "Jakarta Selatan", lat: -6.2516, lng: 106.8269 },
  { id: "Pancoran-001-705080_2", kelurahan: "Pancoran", kecamatan: "Pancoran", wilayah: "Jakarta Selatan", lat: -6.2438, lng: 106.8419 },
  { id: "Tebet-Barat-001-705090_2", kelurahan: "Tebet Barat", kecamatan: "Tebet", wilayah: "Jakarta Selatan", lat: -6.2335, lng: 106.8482 },

  { id: "Kebon-Jeruk-001-703010_2", kelurahan: "Kebon Jeruk", kecamatan: "Kebon Jeruk", wilayah: "Jakarta Barat", lat: -6.1908, lng: 106.7706 },
  { id: "Palmerah-001-703020_2", kelurahan: "Palmerah", kecamatan: "Palmerah", wilayah: "Jakarta Barat", lat: -6.1936, lng: 106.7944 },
  { id: "Tanjung-Duren-001-703030_2", kelurahan: "Tanjung Duren Utara", kecamatan: "Grogol Petamburan", wilayah: "Jakarta Barat", lat: -6.1719, lng: 106.7853 },
  { id: "Tomang-001-703040_2", kelurahan: "Tomang", kecamatan: "Grogol Petamburan", wilayah: "Jakarta Barat", lat: -6.1763, lng: 106.7945 },
  { id: "Taman-Sari-001-703050_2", kelurahan: "Taman Sari", kecamatan: "Taman Sari", wilayah: "Jakarta Barat", lat: -6.1471, lng: 106.8166 },
  { id: "Glodok-001-703060_2", kelurahan: "Glodok", kecamatan: "Taman Sari", wilayah: "Jakarta Barat", lat: -6.1448, lng: 106.8133 },

  { id: "Penjaringan-001-702010_2", kelurahan: "Penjaringan", kecamatan: "Penjaringan", wilayah: "Jakarta Utara", lat: -6.1278, lng: 106.7916 },
  { id: "Pluit-001-702020_2", kelurahan: "Pluit", kecamatan: "Penjaringan", wilayah: "Jakarta Utara", lat: -6.1167, lng: 106.7892 },
  { id: "Ancol-001-702030_2", kelurahan: "Ancol", kecamatan: "Pademangan", wilayah: "Jakarta Utara", lat: -6.1264, lng: 106.8307 },
  { id: "Kelapa-Gading-001-702040_2", kelurahan: "Kelapa Gading Barat", kecamatan: "Kelapa Gading", wilayah: "Jakarta Utara", lat: -6.1572, lng: 106.8964 },
  { id: "Sunter-Agung-001-702050_2", kelurahan: "Sunter Agung", kecamatan: "Tanjung Priok", wilayah: "Jakarta Utara", lat: -6.1411, lng: 106.8651 },

  { id: "Jatinegara-001-701010_2", kelurahan: "Bali Mester", kecamatan: "Jatinegara", wilayah: "Jakarta Timur", lat: -6.2249, lng: 106.8682 },
  { id: "Cawang-001-701020_2", kelurahan: "Cawang", kecamatan: "Kramat Jati", wilayah: "Jakarta Timur", lat: -6.2503, lng: 106.8716 },
  { id: "Duren-Sawit-001-701030_2", kelurahan: "Duren Sawit", kecamatan: "Duren Sawit", wilayah: "Jakarta Timur", lat: -6.2326, lng: 106.9094 },
  { id: "Rawamangun-001-701040_2", kelurahan: "Rawamangun", kecamatan: "Pulo Gadung", wilayah: "Jakarta Timur", lat: -6.1948, lng: 106.8826 },
  { id: "Cipinang-001-701050_2", kelurahan: "Cipinang", kecamatan: "Pulo Gadung", wilayah: "Jakarta Timur", lat: -6.2126, lng: 106.8819 },
];

const WILAYAH_ORDER = [
  "Jakarta Pusat",
  "Jakarta Utara",
  "Jakarta Barat",
  "Jakarta Selatan",
  "Jakarta Timur",
];

window.PANTAU_DATA = { CAMERAS, WILAYAH_ORDER, streamUrl, hlsUrl };
