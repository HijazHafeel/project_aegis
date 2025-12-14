#!/bin/bash

# Incident Reporter - Quick Deployment Script
# This script helps you deploy your app quickly

echo "🚀 Incident Reporter Deployment Script"
echo "========================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if required files exist
echo "📁 Checking required files..."
required_files=("index.html" "styles.css" "app.js" "manifest.json" "service-worker.js")
missing_files=()

for file in "${required_files[@]}"; do
    if [ ! -f "$file" ]; then
        missing_files+=("$file")
    fi
done

if [ ${#missing_files[@]} -ne 0 ]; then
    echo -e "${RED}❌ Missing required files:${NC}"
    printf '%s\n' "${missing_files[@]}"
    exit 1
fi

echo -e "${GREEN}✅ All required files found${NC}"
echo ""

# Check for icons
echo "🖼️  Checking icons..."
if [ ! -d "icons" ]; then
    echo -e "${YELLOW}⚠️  Warning: /icons directory not found${NC}"
    echo "   Creating icons directory..."
    mkdir -p icons
    echo -e "${YELLOW}   Please add icon-192.png and icon-512.png to the icons/ folder${NC}"
fi

if [ -f "icons/icon-192.png" ] && [ -f "icons/icon-512.png" ]; then
    echo -e "${GREEN}✅ Icons found${NC}"
else
    echo -e "${YELLOW}⚠️  Warning: Icons missing. Please add:${NC}"
    echo "   - icons/icon-192.png (192x192 px)"
    echo "   - icons/icon-512.png (512x512 px)"
fi
echo ""

# Deployment options
echo "📦 Choose deployment option:"
echo "1) Firebase Hosting (Recommended)"
echo "2) Test locally (http-server)"
echo "3) Create deployment package (ZIP)"
echo "4) Exit"
echo ""
read -p "Enter option (1-4): " choice

case $choice in
    1)
        echo ""
        echo "🔥 Firebase Hosting Deployment"
        echo "==============================="
        
        # Check if Firebase CLI is installed
        if ! command -v firebase &> /dev/null; then
            echo -e "${RED}❌ Firebase CLI not installed${NC}"
            echo ""
            echo "Install it with:"
            echo "npm install -g firebase-tools"
            echo ""
            echo "Then run this script again."
            exit 1
        fi
        
        echo -e "${GREEN}✅ Firebase CLI found${NC}"
        
        # Check if already initialized
        if [ ! -f "firebase.json" ]; then
            echo ""
            echo "Initializing Firebase project..."
            firebase init hosting
        fi
        
        # Deploy
        echo ""
        echo "Deploying to Firebase..."
        firebase deploy --only hosting
        
        if [ $? -eq 0 ]; then
            echo ""
            echo -e "${GREEN}🎉 Deployment successful!${NC}"
            echo ""
            echo "Your app is now live!"
            echo "Check the URL above to access it."
        else
            echo -e "${RED}❌ Deployment failed${NC}"
            exit 1
        fi
        ;;
        
    2)
        echo ""
        echo "🌐 Starting local server..."
        echo "==========================="
        
        # Check for http-server
        if command -v http-server &> /dev/null; then
            echo -e "${GREEN}Starting server on http://localhost:8080${NC}"
            echo ""
            echo "Press Ctrl+C to stop the server"
            echo ""
            http-server -p 8080 -c-1
        # Check for Python
        elif command -v python3 &> /dev/null; then
            echo -e "${GREEN}Starting server on http://localhost:8080${NC}"
            echo ""
            echo "Press Ctrl+C to stop the server"
            echo ""
            python3 -m http.server 8080
        elif command -v python &> /dev/null; then
            echo -e "${GREEN}Starting server on http://localhost:8080${NC}"
            echo ""
            echo "Press Ctrl+C to stop the server"
            echo ""
            python -m SimpleHTTPServer 8080
        else
            echo -e "${RED}❌ No local server found${NC}"
            echo ""
            echo "Install one of the following:"
            echo "  npm install -g http-server"
            echo "  or use Python (usually pre-installed)"
            exit 1
        fi
        ;;
        
    3)
        echo ""
        echo "📦 Creating deployment package..."
        echo "================================"
        
        timestamp=$(date +"%Y%m%d_%H%M%S")
        zip_name="incident-reporter-${timestamp}.zip"
        
        # Create zip excluding unnecessary files
        zip -r "$zip_name" . \
            -x "*.git*" \
            -x "node_modules/*" \
            -x "*.sh" \
            -x ".DS_Store" \
            -x "*.zip"
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ Package created: ${zip_name}${NC}"
            echo ""
            echo "You can now upload this to:"
            echo "  - Netlify (drag & drop)"
            echo "  - Vercel"
            echo "  - Any web hosting service"
        else
            echo -e "${RED}❌ Failed to create package${NC}"
            exit 1
        fi
        ;;
        
    4)
        echo "Exiting..."
        exit 0
        ;;
        
    *)
        echo -e "${RED}Invalid option${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${BLUE}=====================================${NC}"
echo -e "${GREEN}✨ Deployment complete! ✨${NC}"
echo -e "${BLUE}=====================================${NC}"
echo ""
echo "📱 Next steps:"
echo "1. Open your app URL on a mobile device"
echo "2. Test the 'Add to Home Screen' feature"
echo "3. Grant location permissions"
echo "4. Test offline functionality"
echo ""
echo "Need help? Check the README.md file"
echo ""