export const config = {
  version: '3.0.0',
  server: {
    port: process.env.PORT || 3000,
    host: '0.0.0.0',
  },
  
  // Batasan dan keamanan
  limits: {
    maxUrlLength: 2000,
    maxMetadataAge: 3600, // 1 jam
    maxJobRetention: 86400, // 24 jam
    maxConcurrentDownloads: 3,
    maxVideoLengthSeconds: 3600, // 1 jam
    maxFileSizeGB: 5,
    requestTimeoutMs: 30000,
  },

  // Allowlist platform
  allowedDomains: {
    youtube: ['youtube.com', 'youtu.be', 'www.youtube.com'],
    tiktok: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'],
    instagram: ['instagram.com', 'www.instagram.com'],
    facebook: ['facebook.com', 'www.facebook.com', 'fb.watch'],
    x: ['x.com', 'twitter.com', 'www.twitter.com'],
  },

  // Path
  paths: {
    temp: './tmp/downloads',
    bin: './bin',
    ytDlp: 'python3', // Will use python3 -m yt_dlp
    ytDlpArgs: ['-m', 'yt_dlp'],
  },

  // Metadata
  metadata: {
    requestHeaders: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    },
  },
};

export default config;
