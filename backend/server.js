const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    credentials: true
  }
});

const PORT = 5000;

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Enable CORS for frontend
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow common document types
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, images, and Word documents are allowed.'));
    }
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'Backend is running', timestamp: new Date().toISOString() });
});

// File upload endpoint
app.post('/upload', upload.single('document'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Read the uploaded file
    const filePath = req.file.path;
    const fileBuffer = fs.readFileSync(filePath);
    
    // Generate SHA-256 hash
    const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    
    console.log(`File uploaded: ${req.file.originalname}`);
    console.log(`File hash: ${hash}`);
    
    res.json({
      success: true,
      filename: req.file.filename,
      originalName: req.file.originalname,
      hash: hash,
      size: req.file.size,
      uploadTime: new Date().toISOString()
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'File upload failed' });
  }
});

// Image upload endpoint (for land images)
app.post('/upload-image', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }

    console.log(`Image uploaded: ${req.file.originalname}`);
    
    res.json({
      success: true,
      filename: req.file.filename,
      originalName: req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      uploadTime: new Date().toISOString()
    });

  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({ error: 'Image upload failed' });
  }
});

// Get filename by hash endpoint
app.get('/file/:hash', (req, res) => {
  try {
    const targetHash = req.params.hash;
    console.log('Looking for file with hash:', targetHash);
    
    // Check if uploads directory exists
    if (!fs.existsSync(uploadsDir)) {
      console.log('Uploads directory does not exist');
      return res.status(404).json({ error: 'Uploads directory not found' });
    }
    
    // Read all files in uploads directory
    const files = fs.readdirSync(uploadsDir);
    console.log('Files in uploads directory:', files);
    
    if (files.length === 0) {
      console.log('No files found in uploads directory');
      return res.status(404).json({ error: 'No files available for download. The original document may have been lost when the system was restarted.' });
    }
    
    for (const filename of files) {
      const filePath = path.join(uploadsDir, filename);
      const fileBuffer = fs.readFileSync(filePath);
      const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      console.log(`File: ${filename}, Hash: ${fileHash}`);
      
      if (fileHash === targetHash) {
        console.log('Match found!');
        return res.json({ 
          success: true, 
          filename: filename,
          originalName: filename.split('-').slice(2).join('-') // Remove timestamp prefix
        });
      }
    }
    
    console.log('No matching file found for hash:', targetHash);
    res.status(404).json({ 
      error: 'Document not found. The original file may have been lost when the system was restarted. Only the document hash is permanently stored on the blockchain.' 
    });
  } catch (error) {
    console.error('File lookup error:', error);
    res.status(500).json({ error: 'File lookup failed' });
  }
});

// Download file endpoint (for document verification)
app.get('/download/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(uploadsDir, filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    res.download(filePath);
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'File download failed' });
  }
});

// Save land image endpoint
app.post('/save-land-image', express.json(), (req, res) => {
  try {
    const { landId, imageFilename, imageUrl } = req.body;
    
    if (!landId || !imageFilename || !imageUrl) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { saveLandImage } = require('./database/queries');
    saveLandImage.run(landId, imageFilename, imageUrl);
    
    res.json({ success: true, message: 'Land image saved' });
  } catch (error) {
    console.error('Save land image error:', error);
    res.status(500).json({ error: 'Failed to save land image' });
  }
});

// Get land images endpoint
app.get('/land-images/:landId', (req, res) => {
  try {
    const { landId } = req.params;
    const { getLandImages } = require('./database/queries');
    const images = getLandImages.all(landId);
    
    res.json({ success: true, images });
  } catch (error) {
    console.error('Get land images error:', error);
    res.status(500).json({ error: 'Failed to get land images' });
  }
});

// Verify document hash endpoint
app.post('/verify-hash', upload.single('document'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded for verification' });
    }

    const { expectedHash } = req.body;
    if (!expectedHash) {
      return res.status(400).json({ error: 'Expected hash not provided' });
    }

    // Read the uploaded file
    const fileBuffer = fs.readFileSync(req.file.path);
    
    // Generate SHA-256 hash
    const actualHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    
    // Clean up temporary file
    fs.unlinkSync(req.file.path);
    
    const isValid = actualHash === expectedHash;
    
    res.json({
      success: true,
      isValid: isValid,
      expectedHash: expectedHash,
      actualHash: actualHash,
      message: isValid ? 'Document is authentic' : 'Document has been tampered with or is not the original'
    });

  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ error: 'Document verification failed' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
  }
  
  res.status(500).json({ error: error.message || 'Internal server error' });
});

// Initialize Socket.io for negotiations
require('./socket/negotiation')(io);

server.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(`Uploads directory: ${uploadsDir}`);
  console.log('Socket.io enabled for real-time negotiations');
});