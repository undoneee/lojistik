#!/usr/bin/env python3
"""
Martı Lojistik PWA Server
Cache-busting server with proper headers
"""

import http.server
import socketserver
import os
import time
from urllib.parse import urlparse, parse_qs

class CacheBustingHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    
    def end_headers(self):
        # Add cache control headers
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('X-XSS-Protection', '1; mode=block')
        super().end_headers()
    
    def do_GET(self):
        # Parse URL and query parameters
        parsed_url = urlparse(self.path)
        path = parsed_url.path
        query_params = parse_qs(parsed_url.query)
        
        # Check if this is a versioned request
        is_versioned = 'v=' in parsed_url.query if parsed_url.query else False
        
        # Set appropriate headers based on file type
        if path.endswith('.html'):
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        elif path.endswith('.css'):
            self.send_header('Content-Type', 'text/css; charset=utf-8')
            if is_versioned:
                self.send_header('Cache-Control', 'public, max-age=31536000')  # 1 year for versioned
            else:
                self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        elif path.endswith('.js'):
            self.send_header('Content-Type', 'application/javascript; charset=utf-8')
            if is_versioned:
                self.send_header('Cache-Control', 'public, max-age=31536000')  # 1 year for versioned
            else:
                self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        elif path.endswith('.json'):
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            if is_versioned:
                self.send_header('Cache-Control', 'public, max-age=31536000')
            else:
                self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        elif path.endswith(('.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico')):
            self.send_header('Content-Type', self.get_image_content_type(path))
            if is_versioned:
                self.send_header('Cache-Control', 'public, max-age=31536000')
            else:
                self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        
        # Add CORS headers for API requests
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        
        # Call parent method to serve the file
        super().do_GET()
    
    def get_image_content_type(self, path):
        """Determine content type for image files"""
        ext = path.lower().split('.')[-1]
        content_types = {
            'png': 'image/png',
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'gif': 'image/gif',
            'svg': 'image/svg+xml',
            'ico': 'image/x-icon'
        }
        return content_types.get(ext, 'application/octet-stream')
    
    def log_message(self, format, *args):
        """Custom logging with timestamp"""
        timestamp = time.strftime('%Y-%m-%d %H:%M:%S')
        print(f"[{timestamp}] {format % args}")

def main():
    PORT = 8000
    
    # Change to the directory containing the files
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    # Create server
    with socketserver.TCPServer(("", PORT), CacheBustingHTTPRequestHandler) as httpd:
        print(f"🚀 Martı Lojistik PWA Server başlatıldı!")
        print(f"📱 Uygulama: http://localhost:{PORT}")
        print(f"📱 PWA: http://localhost:{PORT}/index.html")
        print(f"🔧 Cache-busting aktif - F5 ile her zaman güncel içerik")
        print(f"⏹️  Durdurmak için Ctrl+C")
        print("-" * 50)
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n🛑 Server durduruldu.")
            httpd.shutdown()

if __name__ == "__main__":
    main() 